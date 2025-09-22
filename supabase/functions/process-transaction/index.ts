import { createClient } from 'npm:@supabase/supabase-js@2';

interface TransactionRequest {
  amount: number;
  transaction_type: 'deposit' | 'withdrawal' | 'transfer';
  from_account_id?: string;
  to_account_id?: string;
  description?: string;
  category_id?: string;
}

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    // Get the authorization header
    const authHeader = req.headers.get('Authorization')!;
    
    // Verify the user
    const { data: { user }, error: authError } = await supabase.auth.getUser(
      authHeader.replace('Bearer ', '')
    );

    if (authError || !user) {
      return new Response(
        JSON.stringify({ error: 'Unauthorized' }),
        { 
          status: 401, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      );
    }

    const requestData: TransactionRequest = await req.json();
    const { amount, transaction_type, from_account_id, to_account_id, description, category_id } = requestData;

    // Validate request
    if (!amount || amount <= 0) {
      return new Response(
        JSON.stringify({ error: 'Invalid amount' }),
        { 
          status: 400, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      );
    }

    // Start transaction processing
    const { data: transaction, error: transactionError } = await supabase.rpc('process_banking_transaction', {
      p_user_id: user.id,
      p_amount: amount,
      p_transaction_type: transaction_type,
      p_from_account_id: from_account_id || null,
      p_to_account_id: to_account_id || null,
      p_description: description || '',
      p_category_id: category_id || null
    });

    if (transactionError) {
      return new Response(
        JSON.stringify({ error: transactionError.message }),
        { 
          status: 400, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      );
    }

    return new Response(
      JSON.stringify({ 
        success: true, 
        transaction: transaction,
        message: 'Transaction processed successfully' 
      }),
      { 
        status: 200, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    );

  } catch (error) {
    return new Response(
      JSON.stringify({ error: 'Internal server error' }),
      { 
        status: 500, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    );
  }
});