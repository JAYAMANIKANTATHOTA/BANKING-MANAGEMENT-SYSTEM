import { useState, useEffect } from 'react';
import { supabase, Account } from '../lib/supabase';
import { useAuth } from './useAuth';

export const useAccounts = () => {
  const { user } = useAuth();
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchAccounts = async () => {
    if (!user) return;
    
    try {
      const { data, error } = await supabase
        .from('accounts')
        .select('*')
        .eq('user_id', user.id)
        .eq('is_active', true)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setAccounts(data || []);
    } catch (error) {
      console.error('Error fetching accounts:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAccounts();
  }, [user]);

  const createAccount = async (accountType: 'checking' | 'savings' | 'business') => {
    if (!user) return { error: 'User not authenticated' };

    try {
      const { data, error } = await supabase
        .from('accounts')
        .insert([
          {
            account_type: accountType,
            user_id: user.id,
          },
        ])
        .select()
        .single();

      if (error) throw error;
      
      await fetchAccounts(); // Refresh accounts list
      return { data, error: null };
    } catch (error: any) {
      return { data: null, error: error.message };
    }
  };

  const getTotalBalance = () => {
    return accounts.reduce((total, account) => total + Number(account.balance), 0);
  };

  return {
    accounts,
    loading,
    createAccount,
    getTotalBalance,
    refetch: fetchAccounts,
  };
};