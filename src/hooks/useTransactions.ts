import { useState, useEffect } from 'react';
import { supabase, TransactionWithDetails, TransactionCategory } from '../lib/supabase';
import { useAuth } from './useAuth';

export const useTransactions = () => {
  const { user } = useAuth();
  const [transactions, setTransactions] = useState<TransactionWithDetails[]>([]);
  const [categories, setCategories] = useState<TransactionCategory[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchTransactions = async () => {
    if (!user) return;
    
    try {
      const { data, error } = await supabase.rpc('get_user_transactions', {
        p_user_id: user.id,
        p_limit: 100,
        p_offset: 0,
      });

      if (error) throw error;
      setTransactions(data || []);
    } catch (error) {
      console.error('Error fetching transactions:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchCategories = async () => {
    try {
      const { data, error } = await supabase
        .from('transaction_categories')
        .select('*')
        .order('name');

      if (error) throw error;
      setCategories(data || []);
    } catch (error) {
      console.error('Error fetching categories:', error);
    }
  };

  useEffect(() => {
    fetchTransactions();
    fetchCategories();
  }, [user]);

  const processTransaction = async (transactionData: {
    amount: number;
    transaction_type: 'deposit' | 'withdrawal' | 'transfer';
    from_account_id?: string;
    to_account_id?: string;
    description?: string;
    category_id?: string;
  }) => {
    if (!user) return { error: 'User not authenticated' };

    try {
      const session = await supabase.auth.getSession();
      const token = session.data.session?.access_token;

      if (!token) throw new Error('No access token');

      const response = await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/process-transaction`,
        {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(transactionData),
        }
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || 'Transaction failed');
      }

      await fetchTransactions(); // Refresh transactions
      return { data: result, error: null };
    } catch (error: any) {
      return { data: null, error: error.message };
    }
  };

  return {
    transactions,
    categories,
    loading,
    processTransaction,
    refetch: fetchTransactions,
  };
};