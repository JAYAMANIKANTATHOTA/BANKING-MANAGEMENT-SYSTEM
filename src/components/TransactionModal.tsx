import React, { useState } from 'react';
import { X, DollarSign, ArrowLeftRight, TrendingUp, TrendingDown } from 'lucide-react';
import { Account } from '../lib/supabase';
import { useTransactions } from '../hooks/useTransactions';
import { useAccounts } from '../hooks/useAccounts';

interface TransactionModalProps {
  isOpen: boolean;
  onClose: () => void;
  accounts: Account[];
}

export const TransactionModal: React.FC<TransactionModalProps> = ({
  isOpen,
  onClose,
  accounts,
}) => {
  const { processTransaction, categories, loading } = useTransactions();
  const { refetch: refetchAccounts } = useAccounts();
  const [transactionType, setTransactionType] = useState<'deposit' | 'withdrawal' | 'transfer'>('deposit');
  const [amount, setAmount] = useState('');
  const [fromAccountId, setFromAccountId] = useState('');
  const [toAccountId, setToAccountId] = useState('');
  const [description, setDescription] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const resetForm = () => {
    setAmount('');
    setFromAccountId('');
    setToAccountId('');
    setDescription('');
    setCategoryId('');
    setError('');
    setSuccess('');
  };

  const handleClose = () => {
    resetForm();
    onClose();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setProcessing(true);

    const transactionAmount = parseFloat(amount);
    if (isNaN(transactionAmount) || transactionAmount <= 0) {
      setError('Please enter a valid amount');
      setProcessing(false);
      return;
    }

    if (transactionType === 'withdrawal' && !fromAccountId) {
      setError('Please select an account to withdraw from');
      setProcessing(false);
      return;
    }

    if (transactionType === 'deposit' && !toAccountId) {
      setError('Please select an account to deposit to');
      setProcessing(false);
      return;
    }

    if (transactionType === 'transfer' && (!fromAccountId || !toAccountId)) {
      setError('Please select both source and destination accounts');
      setProcessing(false);
      return;
    }

    if (transactionType === 'transfer' && fromAccountId === toAccountId) {
      setError('Cannot transfer to the same account');
      setProcessing(false);
      return;
    }

    try {
      const { error } = await processTransaction({
        amount: transactionAmount,
        transaction_type: transactionType,
        from_account_id: transactionType === 'deposit' ? undefined : fromAccountId,
        to_account_id: transactionType === 'withdrawal' ? undefined : toAccountId,
        description: description || `${transactionType.charAt(0).toUpperCase()}${transactionType.slice(1)}`,
        category_id: categoryId || undefined,
      });

      if (error) {
        setError(error);
      } else {
        setSuccess('Transaction completed successfully!');
        await refetchAccounts();
        setTimeout(() => {
          handleClose();
        }, 2000);
      }
    } catch (err: any) {
      setError(err.message || 'Transaction failed');
    } finally {
      setProcessing(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl max-w-md w-full max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-200">
          <h2 className="text-xl font-bold text-gray-900">New Transaction</h2>
          <button
            onClick={handleClose}
            className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          {/* Transaction Type */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-3">
              Transaction Type
            </label>
            <div className="grid grid-cols-3 gap-2">
              {[
                { type: 'deposit', icon: TrendingUp, label: 'Deposit', color: 'text-emerald-600' },
                { type: 'withdrawal', icon: TrendingDown, label: 'Withdraw', color: 'text-red-600' },
                { type: 'transfer', icon: ArrowLeftRight, label: 'Transfer', color: 'text-blue-600' },
              ].map(({ type, icon: Icon, label, color }) => (
                <button
                  key={type}
                  type="button"
                  onClick={() => setTransactionType(type as any)}
                  className={`p-3 rounded-lg border-2 transition-all ${
                    transactionType === type
                      ? 'border-blue-500 bg-blue-50'
                      : 'border-gray-200 hover:border-gray-300'
                  }`}
                >
                  <Icon className={`h-5 w-5 mx-auto mb-1 ${transactionType === type ? 'text-blue-600' : color}`} />
                  <span className={`text-xs font-medium ${
                    transactionType === type ? 'text-blue-900' : 'text-gray-700'
                  }`}>
                    {label}
                  </span>
                </button>
              ))}
            </div>
          </div>

          {/* Amount */}
          <div>
            <label htmlFor="amount" className="block text-sm font-medium text-gray-700 mb-1">
              Amount
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <DollarSign className="h-5 w-5 text-gray-400" />
              </div>
              <input
                id="amount"
                type="number"
                step="0.01"
                min="0.01"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="block w-full pl-10 pr-3 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                placeholder="0.00"
                required
              />
            </div>
          </div>

          {/* From Account (for withdrawals and transfers) */}
          {(transactionType === 'withdrawal' || transactionType === 'transfer') && (
            <div>
              <label htmlFor="fromAccount" className="block text-sm font-medium text-gray-700 mb-1">
                From Account
              </label>
              <select
                id="fromAccount"
                value={fromAccountId}
                onChange={(e) => setFromAccountId(e.target.value)}
                className="block w-full px-3 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                required
              >
                <option value="">Select account</option>
                {accounts.map((account) => (
                  <option key={account.id} value={account.id}>
                    {account.account_type.charAt(0).toUpperCase() + account.account_type.slice(1)} 
                    (*{account.account_number.slice(-4)}) - ${Number(account.balance).toLocaleString()}
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* To Account (for deposits and transfers) */}
          {(transactionType === 'deposit' || transactionType === 'transfer') && (
            <div>
              <label htmlFor="toAccount" className="block text-sm font-medium text-gray-700 mb-1">
                To Account
              </label>
              <select
                id="toAccount"
                value={toAccountId}
                onChange={(e) => setToAccountId(e.target.value)}
                className="block w-full px-3 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                required
              >
                <option value="">Select account</option>
                {accounts.map((account) => (
                  <option key={account.id} value={account.id}>
                    {account.account_type.charAt(0).toUpperCase() + account.account_type.slice(1)} 
                    (*{account.account_number.slice(-4)}) - ${Number(account.balance).toLocaleString()}
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Category */}
          <div>
            <label htmlFor="category" className="block text-sm font-medium text-gray-700 mb-1">
              Category (Optional)
            </label>
            <select
              id="category"
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
              className="block w-full px-3 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="">Select category</option>
              {categories.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
            </select>
          </div>

          {/* Description */}
          <div>
            <label htmlFor="description" className="block text-sm font-medium text-gray-700 mb-1">
              Description (Optional)
            </label>
            <input
              id="description"
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="block w-full px-3 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              placeholder="Enter transaction description"
            />
          </div>

          {/* Error/Success Messages */}
          {error && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-lg">
              <p className="text-sm text-red-600">{error}</p>
            </div>
          )}

          {success && (
            <div className="p-3 bg-green-50 border border-green-200 rounded-lg">
              <p className="text-sm text-green-600">{success}</p>
            </div>
          )}

          {/* Submit Button */}
          <button
            type="submit"
            disabled={processing}
            className="w-full bg-blue-600 text-white py-3 px-4 rounded-lg font-medium hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            {processing ? 'Processing...' : `Process ${transactionType.charAt(0).toUpperCase()}${transactionType.slice(1)}`}
          </button>
        </form>
      </div>
    </div>
  );
};