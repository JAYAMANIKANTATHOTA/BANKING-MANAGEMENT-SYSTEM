import React from 'react';
import { CreditCard, Banknote, Building, Eye, EyeOff } from 'lucide-react';
import { Account } from '../lib/supabase';

interface AccountCardProps {
  account: Account;
}

export const AccountCard: React.FC<AccountCardProps> = ({ account }) => {
  const [showBalance, setShowBalance] = React.useState(true);

  const getAccountIcon = (type: string) => {
    switch (type) {
      case 'checking':
        return CreditCard;
      case 'savings':
        return Banknote;
      case 'business':
        return Building;
      default:
        return CreditCard;
    }
  };

  const getAccountColor = (type: string) => {
    switch (type) {
      case 'checking':
        return 'from-blue-500 to-blue-600';
      case 'savings':
        return 'from-emerald-500 to-emerald-600';
      case 'business':
        return 'from-purple-500 to-purple-600';
      default:
        return 'from-gray-500 to-gray-600';
    }
  };

  const AccountIcon = getAccountIcon(account.account_type);
  const colorGradient = getAccountColor(account.account_type);

  return (
    <div className={`bg-gradient-to-r ${colorGradient} rounded-xl p-6 text-white relative overflow-hidden`}>
      {/* Background Pattern */}
      <div className="absolute inset-0 opacity-10">
        <div className="absolute -right-4 -top-4 w-24 h-24 rounded-full border-2 border-white"></div>
        <div className="absolute -right-8 -top-8 w-32 h-32 rounded-full border border-white"></div>
      </div>

      <div className="relative">
        {/* Header */}
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center space-x-2">
            <AccountIcon className="h-6 w-6" />
            <span className="font-medium capitalize">{account.account_type}</span>
          </div>
          <button
            onClick={() => setShowBalance(!showBalance)}
            className="p-1 hover:bg-white/10 rounded"
          >
            {showBalance ? (
              <EyeOff className="h-4 w-4" />
            ) : (
              <Eye className="h-4 w-4" />
            )}
          </button>
        </div>

        {/* Account Number */}
        <div className="mb-4">
          <p className="text-white/70 text-xs font-medium">ACCOUNT NUMBER</p>
          <p className="font-mono text-sm">**** **** {account.account_number.slice(-4)}</p>
        </div>

        {/* Balance */}
        <div>
          <p className="text-white/70 text-xs font-medium">AVAILABLE BALANCE</p>
          <p className="text-2xl font-bold">
            {showBalance ? `$${Number(account.balance).toLocaleString()}` : '••••••'}
          </p>
        </div>

        {/* Status */}
        <div className="mt-4 flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <div className="w-2 h-2 bg-green-400 rounded-full"></div>
            <span className="text-xs text-white/80">Active</span>
          </div>
          <span className="text-xs text-white/60">
            {new Date(account.created_at).toLocaleDateString()}
          </span>
        </div>
      </div>
    </div>
  );
};