import React from 'react';
import { TrendingUp, TrendingDown, ArrowLeftRight, Calendar, DollarSign } from 'lucide-react';
import { TransactionWithDetails } from '../lib/supabase';

interface TransactionListProps {
  transactions: TransactionWithDetails[];
  showAll?: boolean;
}

export const TransactionList: React.FC<TransactionListProps> = ({ 
  transactions, 
  showAll = true 
}) => {
  const getTransactionIcon = (type: string) => {
    switch (type) {
      case 'deposit':
        return TrendingUp;
      case 'withdrawal':
        return TrendingDown;
      case 'transfer':
        return ArrowLeftRight;
      default:
        return DollarSign;
    }
  };

  const getTransactionColor = (type: string) => {
    switch (type) {
      case 'deposit':
        return 'text-emerald-600 bg-emerald-50';
      case 'withdrawal':
        return 'text-red-600 bg-red-50';
      case 'transfer':
        return 'text-blue-600 bg-blue-50';
      default:
        return 'text-gray-600 bg-gray-50';
    }
  };

  const getAmountDisplay = (transaction: TransactionWithDetails) => {
    const amount = transaction.amount;
    switch (transaction.transaction_type) {
      case 'deposit':
        return `+$${amount.toLocaleString()}`;
      case 'withdrawal':
        return `-$${amount.toLocaleString()}`;
      case 'transfer':
        return `$${amount.toLocaleString()}`;
      default:
        return `$${amount.toLocaleString()}`;
    }
  };

  if (transactions.length === 0) {
    return (
      <div className="p-8 text-center">
        <DollarSign className="h-12 w-12 text-gray-400 mx-auto mb-4" />
        <h3 className="text-lg font-medium text-gray-900 mb-2">No transactions yet</h3>
        <p className="text-gray-600">Your transaction history will appear here</p>
      </div>
    );
  }

  const displayTransactions = showAll ? transactions : transactions.slice(0, 5);

  return (
    <div className="divide-y divide-gray-200">
      {displayTransactions.map((transaction) => {
        const TransactionIcon = getTransactionIcon(transaction.transaction_type);
        const colorClass = getTransactionColor(transaction.transaction_type);

        return (
          <div key={transaction.transaction_id} className="p-6 hover:bg-gray-50 transition-colors">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-4">
                <div className={`p-2 rounded-lg ${colorClass}`}>
                  <TransactionIcon className="h-5 w-5" />
                </div>
                
                <div>
                  <div className="flex items-center space-x-2">
                    <p className="font-medium text-gray-900">
                      {transaction.transaction_type === 'transfer' 
                        ? `Transfer ${transaction.from_account_number ? 'to' : 'from'} ${transaction.to_account_number || transaction.from_account_number}`
                        : `${transaction.transaction_type.charAt(0).toUpperCase()}${transaction.transaction_type.slice(1)}`
                      }
                    </p>
                    {transaction.category_name && (
                      <span className="px-2 py-1 bg-gray-100 text-gray-600 text-xs rounded-full">
                        {transaction.category_name}
                      </span>
                    )}
                  </div>
                  <p className="text-sm text-gray-600">{transaction.description}</p>
                  <div className="flex items-center space-x-4 mt-1">
                    <span className="text-xs text-gray-500 font-mono">
                      {transaction.reference_number}
                    </span>
                    <div className="flex items-center space-x-1 text-xs text-gray-500">
                      <Calendar className="h-3 w-3" />
                      <span>{new Date(transaction.created_at).toLocaleDateString()}</span>
                    </div>
                  </div>
                </div>
              </div>

              <div className="text-right">
                <p className={`font-bold ${
                  transaction.transaction_type === 'deposit' 
                    ? 'text-emerald-600' 
                    : transaction.transaction_type === 'withdrawal'
                    ? 'text-red-600'
                    : 'text-gray-900'
                }`}>
                  {getAmountDisplay(transaction)}
                </p>
                <p className={`text-xs px-2 py-1 rounded-full ${
                  transaction.status === 'completed' 
                    ? 'bg-green-100 text-green-800'
                    : transaction.status === 'pending'
                    ? 'bg-yellow-100 text-yellow-800'
                    : 'bg-red-100 text-red-800'
                }`}>
                  {transaction.status}
                </p>
              </div>
            </div>
          </div>
        );
      })}

      {!showAll && transactions.length > 5 && (
        <div className="p-4 text-center">
          <p className="text-sm text-gray-600">
            Showing {Math.min(5, transactions.length)} of {transactions.length} transactions
          </p>
        </div>
      )}
    </div>
  );
};