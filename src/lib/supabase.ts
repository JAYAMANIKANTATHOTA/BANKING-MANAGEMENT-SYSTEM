import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error('Missing Supabase environment variables');
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

export interface Account {
  id: string;
  account_number: string;
  account_type: 'checking' | 'savings' | 'business';
  balance: number;
  user_id: string;
  created_at: string;
  updated_at: string;
  is_active: boolean;
}

export interface Transaction {
  id: string;
  amount: number;
  transaction_type: 'deposit' | 'withdrawal' | 'transfer';
  from_account_id?: string;
  to_account_id?: string;
  description: string;
  reference_number: string;
  status: 'pending' | 'completed' | 'failed';
  category_id?: string;
  created_at: string;
}

export interface TransactionWithDetails {
  transaction_id: string;
  amount: number;
  transaction_type: 'deposit' | 'withdrawal' | 'transfer';
  description: string;
  reference_number: string;
  status: string;
  from_account_number?: string;
  to_account_number?: string;
  category_name?: string;
  category_icon?: string;
  category_color?: string;
  created_at: string;
}

export interface TransactionCategory {
  id: string;
  name: string;
  icon: string;
  color: string;
}