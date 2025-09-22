import React from 'react';
import { Wallet, TrendingUp, TrendingDown, ArrowLeftRight, Plus, CreditCard, Banknote, Building } from 'lucide-react';
import { useAccounts } from '../hooks/useAccounts';
import { useTransactions } from '../hooks/useTransactions';
import { AccountCard } from './AccountCard';
import { TransactionList } from './TransactionList';
import { TransactionModal } from './TransactionModal';
import { CreateAccountModal } from './CreateAccountModal';

export const Dashboard: React.FC = () => {
  const { accounts, loading: accountsLoading, getTotalBalance } = useAccounts();
  const { transactions, loading: transactionsLoading } = useTransactions();
  const [transactionModalOpen, setTransactionModalOpen] = React.useState(false);
  const [createAccountModalOpen, setCreateAccountModalOpen] = React.useState(false);

  const totalBalance = getTotalBalance();
  const recentTransactions = transactions.slice(0, 5);
  
  // Calculate quick stats
  const thisMonthTransactions = transactions.filter(t => {
    const transactionDate = new Date(t.created_at);
    const now = new Date();
    return transactionDate.getMonth() === now.getMonth() && 
           transactionDate.getFullYear() === now.getFullYear();
  });

  const totalDeposits = thisMonthTransactions
    .filter(t => t.transaction_type === 'deposit')
    .reduce((sum, t) => sum + t.amount, 0);

  const totalWithdrawals = thisMonthTransactions
    .filter(t => t.transaction_type === 'withdrawal')
    .reduce((sum, t) => sum + t.amount, 0);

  const totalTransfers = thisMonthTransactions
    .filter(t => t.transaction_type === 'transfer')
    .length;

  if (accountsLoading || transactionsLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Dashboard</h1>
          <p className="text-gray-600 mt-1">Manage your accounts and transactions</p>
        </div>
        <div className="flex space-x-3">
          <button
            onClick={() => setCreateAccountModalOpen(true)}
            className="flex items-center space-x-2 px-4 py-2 bg-white text-blue-600 border border-blue-600 rounded-lg hover:bg-blue-50 transition-colors"
          >
            <Plus className="h-4 w-4" />
            <span>Add Account</span>
          </button>
          <button
            onClick={() => setTransactionModalOpen(true)}
            className="flex items-center space-x-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
          >
            <ArrowLeftRight className="h-4 w-4" />
            <span>New Transaction</span>
          </button>
        </div>
      </div>

      {/* Quick Stats */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-gradient-to-r from-blue-500 to-blue-600 rounded-xl p-6 text-white">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-blue-100 text-sm font-medium">Total Balance</p>
              <p className="text-2xl font-bold">${totalBalance.toLocaleString()}</p>
            </div>
            <Wallet className="h-8 w-8 text-blue-200" />
          </div>
        </div>

        <div className="bg-gradient-to-r from-emerald-500 to-emerald-600 rounded-xl p-6 text-white">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-emerald-100 text-sm font-medium">This Month Deposits</p>
              <p className="text-2xl font-bold">${totalDeposits.toLocaleString()}</p>
            </div>
            <TrendingUp className="h-8 w-8 text-emerald-200" />
          </div>
        </div>

        <div className="bg-gradient-to-r from-orange-500 to-orange-600 rounded-xl p-6 text-white">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-orange-100 text-sm font-medium">This Month Withdrawals</p>
              <p className="text-2xl font-bold">${totalWithdrawals.toLocaleString()}</p>
            </div>
            <TrendingDown className="h-8 w-8 text-orange-200" />
          </div>
        </div>

        <div className="bg-gradient-to-r from-purple-500 to-purple-600 rounded-xl p-6 text-white">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-purple-100 text-sm font-medium">Total Transfers</p>
              <p className="text-2xl font-bold">{totalTransfers}</p>
            </div>
            <ArrowLeftRight className="h-8 w-8 text-purple-200" />
          </div>
        </div>
      </div>

      {/* Accounts Section */}
      <div>
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-2xl font-bold text-gray-900">Your Accounts</h2>
          <span className="text-sm text-gray-500">{accounts.length} active accounts</span>
        </div>
        
        {accounts.length === 0 ? (
          <div className="bg-white rounded-xl p-8 text-center border border-gray-200">
            <CreditCard className="h-12 w-12 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">No accounts yet</h3>
            <p className="text-gray-600 mb-4">Create your first account to start banking with us</p>
            <button
              onClick={() => setCreateAccountModalOpen(true)}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
            >
              Create Account
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {accounts.map((account) => (
              <AccountCard key={account.id} account={account} />
            ))}
          </div>
        )}
      </div>

      {/* Recent Transactions */}
      <div>
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-2xl font-bold text-gray-900">Recent Transactions</h2>
          <span className="text-sm text-gray-500">{transactions.length} total transactions</span>
        </div>
        
        <div className="bg-white rounded-xl shadow-sm border border-gray-200">
          <TransactionList transactions={recentTransactions} showAll={false} />
        </div>
      </div>

      {/* Modals */}
      <TransactionModal
        isOpen={transactionModalOpen}
        onClose={() => setTransactionModalOpen(false)}
        accounts={accounts}
      />

      <CreateAccountModal
        isOpen={createAccountModalOpen}
        onClose={() => setCreateAccountModalOpen(false)}
      />
    </div>
  );
};