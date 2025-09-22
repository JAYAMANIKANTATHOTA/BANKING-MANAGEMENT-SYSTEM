/*
  # Banking Management System Database Schema

  1. New Tables
    - `accounts`
      - `id` (uuid, primary key)
      - `account_number` (text, unique)
      - `account_type` (text)
      - `balance` (decimal)
      - `user_id` (uuid, foreign key)
      - `created_at` (timestamp)
      - `updated_at` (timestamp)
      - `is_active` (boolean)

    - `transactions`
      - `id` (uuid, primary key)
      - `amount` (decimal)
      - `transaction_type` (text)
      - `from_account_id` (uuid, foreign key)
      - `to_account_id` (uuid, foreign key)
      - `description` (text)
      - `reference_number` (text, unique)
      - `status` (text)
      - `created_at` (timestamp)

    - `transaction_categories`
      - `id` (uuid, primary key)
      - `name` (text)
      - `icon` (text)
      - `color` (text)

  2. Security
    - Enable RLS on all tables
    - Add policies for authenticated users to manage their own accounts
    - Add policies for secure transaction processing
*/

-- Create accounts table
CREATE TABLE IF NOT EXISTS accounts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  account_number text UNIQUE NOT NULL,
  account_type text NOT NULL DEFAULT 'checking',
  balance decimal(15,2) NOT NULL DEFAULT 0.00,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  is_active boolean DEFAULT true,
  
  CONSTRAINT positive_balance CHECK (balance >= 0),
  CONSTRAINT valid_account_type CHECK (account_type IN ('checking', 'savings', 'business'))
);

-- Create transaction categories table
CREATE TABLE IF NOT EXISTS transaction_categories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  icon text NOT NULL DEFAULT 'DollarSign',
  color text NOT NULL DEFAULT '#10b981'
);

-- Create transactions table
CREATE TABLE IF NOT EXISTS transactions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  amount decimal(15,2) NOT NULL,
  transaction_type text NOT NULL,
  from_account_id uuid REFERENCES accounts(id),
  to_account_id uuid REFERENCES accounts(id),
  description text NOT NULL DEFAULT '',
  reference_number text UNIQUE NOT NULL,
  status text NOT NULL DEFAULT 'completed',
  category_id uuid REFERENCES transaction_categories(id),
  created_at timestamptz DEFAULT now(),
  
  CONSTRAINT positive_amount CHECK (amount > 0),
  CONSTRAINT valid_transaction_type CHECK (transaction_type IN ('deposit', 'withdrawal', 'transfer')),
  CONSTRAINT valid_status CHECK (status IN ('pending', 'completed', 'failed')),
  CONSTRAINT valid_accounts CHECK (
    (transaction_type = 'deposit' AND from_account_id IS NULL AND to_account_id IS NOT NULL) OR
    (transaction_type = 'withdrawal' AND from_account_id IS NOT NULL AND to_account_id IS NULL) OR
    (transaction_type = 'transfer' AND from_account_id IS NOT NULL AND to_account_id IS NOT NULL)
  )
);

-- Insert default transaction categories
INSERT INTO transaction_categories (name, icon, color) VALUES
  ('Food & Dining', 'Utensils', '#f97316'),
  ('Shopping', 'ShoppingBag', '#8b5cf6'),
  ('Transportation', 'Car', '#06b6d4'),
  ('Bills & Utilities', 'Zap', '#ef4444'),
  ('Entertainment', 'Film', '#f59e0b'),
  ('Healthcare', 'Heart', '#ec4899'),
  ('Transfer', 'ArrowLeftRight', '#10b981'),
  ('Deposit', 'TrendingUp', '#22c55e'),
  ('Other', 'DollarSign', '#6b7280')
ON CONFLICT DO NOTHING;

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_accounts_user_id ON accounts(user_id);
CREATE INDEX IF NOT EXISTS idx_accounts_account_number ON accounts(account_number);
CREATE INDEX IF NOT EXISTS idx_transactions_from_account ON transactions(from_account_id);
CREATE INDEX IF NOT EXISTS idx_transactions_to_account ON transactions(to_account_id);
CREATE INDEX IF NOT EXISTS idx_transactions_created_at ON transactions(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_transactions_reference ON transactions(reference_number);

-- Enable Row Level Security
ALTER TABLE accounts ENABLE ROW LEVEL SECURITY;
ALTER TABLE transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE transaction_categories ENABLE ROW LEVEL SECURITY;

-- RLS Policies for accounts
CREATE POLICY "Users can view their own accounts"
  ON accounts
  FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own accounts"
  ON accounts
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own accounts"
  ON accounts
  FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- RLS Policies for transactions
CREATE POLICY "Users can view their own transactions"
  ON transactions
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM accounts 
      WHERE (accounts.id = transactions.from_account_id OR accounts.id = transactions.to_account_id)
      AND accounts.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can create transactions for their accounts"
  ON transactions
  FOR INSERT
  TO authenticated
  WITH CHECK (
    (from_account_id IS NULL OR EXISTS (SELECT 1 FROM accounts WHERE id = from_account_id AND user_id = auth.uid())) AND
    (to_account_id IS NULL OR EXISTS (SELECT 1 FROM accounts WHERE id = to_account_id AND user_id = auth.uid()))
  );

-- RLS Policies for transaction categories
CREATE POLICY "Anyone can view transaction categories"
  ON transaction_categories
  FOR SELECT
  TO authenticated
  USING (true);

-- Function to generate unique account number
CREATE OR REPLACE FUNCTION generate_account_number()
RETURNS text
LANGUAGE plpgsql
AS $$
DECLARE
  new_number text;
  exists_check boolean;
BEGIN
  LOOP
    -- Generate a 10-digit account number
    new_number := LPAD((RANDOM() * 9999999999)::bigint::text, 10, '0');
    
    -- Check if it already exists
    SELECT EXISTS(SELECT 1 FROM accounts WHERE account_number = new_number) INTO exists_check;
    
    -- If it doesn't exist, break the loop
    IF NOT exists_check THEN
      EXIT;
    END IF;
  END LOOP;
  
  RETURN new_number;
END;
$$;

-- Function to generate unique reference number
CREATE OR REPLACE FUNCTION generate_reference_number()
RETURNS text
LANGUAGE plpgsql
AS $$
DECLARE
  new_ref text;
  exists_check boolean;
BEGIN
  LOOP
    -- Generate a reference number with current timestamp and random suffix
    new_ref := 'TXN' || TO_CHAR(NOW(), 'YYYYMMDDHH24MISS') || LPAD((RANDOM() * 999)::int::text, 3, '0');
    
    -- Check if it already exists
    SELECT EXISTS(SELECT 1 FROM transactions WHERE reference_number = new_ref) INTO exists_check;
    
    -- If it doesn't exist, break the loop
    IF NOT exists_check THEN
      EXIT;
    END IF;
  END LOOP;
  
  RETURN new_ref;
END;
$$;

-- Trigger to auto-generate account number
CREATE OR REPLACE FUNCTION set_account_number()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  IF NEW.account_number IS NULL OR NEW.account_number = '' THEN
    NEW.account_number := generate_account_number();
  END IF;
  NEW.updated_at := now();
  RETURN NEW;
END;
$$;

CREATE TRIGGER trigger_set_account_number
  BEFORE INSERT OR UPDATE ON accounts
  FOR EACH ROW
  EXECUTE FUNCTION set_account_number();

-- Trigger to auto-generate reference number
CREATE OR REPLACE FUNCTION set_reference_number()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  IF NEW.reference_number IS NULL OR NEW.reference_number = '' THEN
    NEW.reference_number := generate_reference_number();
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER trigger_set_reference_number
  BEFORE INSERT ON transactions
  FOR EACH ROW
  EXECUTE FUNCTION set_reference_number();