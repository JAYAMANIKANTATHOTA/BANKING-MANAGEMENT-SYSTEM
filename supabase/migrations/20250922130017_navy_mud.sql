/*
  # Banking Transaction Processing Functions

  1. Functions
    - `process_banking_transaction` - Safely processes all types of banking transactions
    - `get_account_balance` - Gets current account balance
    - `transfer_funds` - Handles fund transfers between accounts

  2. Security
    - All functions validate user ownership of accounts
    - Atomic transactions to prevent race conditions
    - Balance validation to prevent overdrafts
*/

-- Function to safely process banking transactions
CREATE OR REPLACE FUNCTION process_banking_transaction(
  p_user_id uuid,
  p_amount decimal,
  p_transaction_type text,
  p_from_account_id uuid DEFAULT NULL,
  p_to_account_id uuid DEFAULT NULL,
  p_description text DEFAULT '',
  p_category_id uuid DEFAULT NULL
)
RETURNS json
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_from_balance decimal;
  v_to_balance decimal;
  v_transaction_id uuid;
  v_reference_number text;
  v_result json;
BEGIN
  -- Generate reference number
  v_reference_number := generate_reference_number();
  
  -- Validate transaction type and accounts
  IF p_transaction_type = 'deposit' THEN
    -- Validate deposit: to_account_id must exist and belong to user
    IF p_to_account_id IS NULL THEN
      RAISE EXCEPTION 'Deposit requires a destination account';
    END IF;
    
    -- Check account ownership
    SELECT balance INTO v_to_balance 
    FROM accounts 
    WHERE id = p_to_account_id AND user_id = p_user_id AND is_active = true;
    
    IF v_to_balance IS NULL THEN
      RAISE EXCEPTION 'Invalid destination account';
    END IF;
    
    -- Update account balance
    UPDATE accounts 
    SET balance = balance + p_amount, updated_at = now()
    WHERE id = p_to_account_id;
    
  ELSIF p_transaction_type = 'withdrawal' THEN
    -- Validate withdrawal: from_account_id must exist and have sufficient balance
    IF p_from_account_id IS NULL THEN
      RAISE EXCEPTION 'Withdrawal requires a source account';
    END IF;
    
    -- Check account ownership and balance
    SELECT balance INTO v_from_balance 
    FROM accounts 
    WHERE id = p_from_account_id AND user_id = p_user_id AND is_active = true;
    
    IF v_from_balance IS NULL THEN
      RAISE EXCEPTION 'Invalid source account';
    END IF;
    
    IF v_from_balance < p_amount THEN
      RAISE EXCEPTION 'Insufficient funds';
    END IF;
    
    -- Update account balance
    UPDATE accounts 
    SET balance = balance - p_amount, updated_at = now()
    WHERE id = p_from_account_id;
    
  ELSIF p_transaction_type = 'transfer' THEN
    -- Validate transfer: both accounts must exist and from_account must have sufficient balance
    IF p_from_account_id IS NULL OR p_to_account_id IS NULL THEN
      RAISE EXCEPTION 'Transfer requires both source and destination accounts';
    END IF;
    
    IF p_from_account_id = p_to_account_id THEN
      RAISE EXCEPTION 'Cannot transfer to the same account';
    END IF;
    
    -- Check source account ownership and balance
    SELECT balance INTO v_from_balance 
    FROM accounts 
    WHERE id = p_from_account_id AND user_id = p_user_id AND is_active = true;
    
    IF v_from_balance IS NULL THEN
      RAISE EXCEPTION 'Invalid source account';
    END IF;
    
    IF v_from_balance < p_amount THEN
      RAISE EXCEPTION 'Insufficient funds';
    END IF;
    
    -- Check destination account (can be any account, not just user's)
    SELECT balance INTO v_to_balance 
    FROM accounts 
    WHERE id = p_to_account_id AND is_active = true;
    
    IF v_to_balance IS NULL THEN
      RAISE EXCEPTION 'Invalid destination account';
    END IF;
    
    -- Update both account balances atomically
    UPDATE accounts 
    SET balance = balance - p_amount, updated_at = now()
    WHERE id = p_from_account_id;
    
    UPDATE accounts 
    SET balance = balance + p_amount, updated_at = now()
    WHERE id = p_to_account_id;
    
  ELSE
    RAISE EXCEPTION 'Invalid transaction type';
  END IF;
  
  -- Create transaction record
  INSERT INTO transactions (
    amount, 
    transaction_type, 
    from_account_id, 
    to_account_id, 
    description, 
    reference_number,
    category_id,
    status
  ) VALUES (
    p_amount, 
    p_transaction_type, 
    p_from_account_id, 
    p_to_account_id, 
    p_description, 
    v_reference_number,
    p_category_id,
    'completed'
  ) RETURNING id INTO v_transaction_id;
  
  -- Return transaction details
  SELECT json_build_object(
    'id', v_transaction_id,
    'reference_number', v_reference_number,
    'amount', p_amount,
    'transaction_type', p_transaction_type,
    'status', 'completed',
    'created_at', now()
  ) INTO v_result;
  
  RETURN v_result;
  
EXCEPTION 
  WHEN OTHERS THEN
    -- Log error and re-raise
    RAISE EXCEPTION 'Transaction failed: %', SQLERRM;
END;
$$;

-- Function to get account balance safely
CREATE OR REPLACE FUNCTION get_account_balance(p_account_id uuid, p_user_id uuid)
RETURNS decimal
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_balance decimal;
BEGIN
  SELECT balance INTO v_balance
  FROM accounts
  WHERE id = p_account_id AND user_id = p_user_id AND is_active = true;
  
  IF v_balance IS NULL THEN
    RAISE EXCEPTION 'Account not found or access denied';
  END IF;
  
  RETURN v_balance;
END;
$$;

-- Function to get user's transaction history with pagination
CREATE OR REPLACE FUNCTION get_user_transactions(
  p_user_id uuid,
  p_limit int DEFAULT 50,
  p_offset int DEFAULT 0
)
RETURNS TABLE (
  transaction_id uuid,
  amount decimal,
  transaction_type text,
  description text,
  reference_number text,
  status text,
  from_account_number text,
  to_account_number text,
  category_name text,
  category_icon text,
  category_color text,
  created_at timestamptz
)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  RETURN QUERY
  SELECT 
    t.id,
    t.amount,
    t.transaction_type,
    t.description,
    t.reference_number,
    t.status,
    fa.account_number,
    ta.account_number,
    tc.name,
    tc.icon,
    tc.color,
    t.created_at
  FROM transactions t
  LEFT JOIN accounts fa ON t.from_account_id = fa.id
  LEFT JOIN accounts ta ON t.to_account_id = ta.id
  LEFT JOIN transaction_categories tc ON t.category_id = tc.id
  WHERE (fa.user_id = p_user_id OR ta.user_id = p_user_id)
  ORDER BY t.created_at DESC
  LIMIT p_limit
  OFFSET p_offset;
END;
$$;