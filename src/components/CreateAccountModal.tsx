import React, { useState } from 'react';
import { X, CreditCard, Banknote, Building } from 'lucide-react';
import { useAccounts } from '../hooks/useAccounts';

interface CreateAccountModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const CreateAccountModal: React.FC<CreateAccountModalProps> = ({
  isOpen,
  onClose,
}) => {
  const { createAccount } = useAccounts();
  const [accountType, setAccountType] = useState<'checking' | 'savings' | 'business'>('checking');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const accountTypes = [
    {
      type: 'checking' as const,
      icon: CreditCard,
      title: 'Checking Account',
      description: 'Everyday banking with easy access to your money',
      features: ['Debit card access', 'Online banking', 'Mobile deposits', 'No minimum balance'],
      color: 'from-blue-500 to-blue-600',
    },
    {
      type: 'savings' as const,
      icon: Banknote,
      title: 'Savings Account',
      description: 'Earn interest while keeping your money secure',
      features: ['Competitive interest rates', 'FDIC insured', 'Online transfers', 'Automated savings'],
      color: 'from-emerald-500 to-emerald-600',
    },
    {
      type: 'business' as const,
      icon: Building,
      title: 'Business Account',
      description: 'Designed for business banking needs',
      features: ['Business debit cards', 'Payroll services', 'Merchant services', 'Higher limits'],
      color: 'from-purple-500 to-purple-600',
    },
  ];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setLoading(true);

    try {
      const { error } = await createAccount(accountType);
      
      if (error) {
        setError(error);
      } else {
        setSuccess('Account created successfully!');
        setTimeout(() => {
          onClose();
          setSuccess('');
        }, 2000);
      }
    } catch (err: any) {
      setError(err.message || 'Failed to create account');
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl max-w-4xl w-full max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-200">
          <h2 className="text-2xl font-bold text-gray-900">Create New Account</h2>
          <button
            onClick={onClose}
            className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6">
          {/* Account Type Selection */}
          <div className="mb-8">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Choose Account Type</h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {accountTypes.map(({ type, icon: Icon, title, description, features, color }) => (
                <div
                  key={type}
                  className={`relative rounded-xl p-6 border-2 cursor-pointer transition-all ${
                    accountType === type
                      ? 'border-blue-500 bg-blue-50'
                      : 'border-gray-200 hover:border-gray-300'
                  }`}
                  onClick={() => setAccountType(type)}
                >
                  <div className="flex items-center space-x-3 mb-4">
                    <div className={`p-3 rounded-lg bg-gradient-to-r ${color} text-white`}>
                      <Icon className="h-6 w-6" />
                    </div>
                    <div>
                      <h4 className="font-semibold text-gray-900">{title}</h4>
                      {accountType === type && (
                        <div className="absolute top-4 right-4">
                          <div className="w-4 h-4 bg-blue-500 rounded-full flex items-center justify-center">
                            <div className="w-2 h-2 bg-white rounded-full"></div>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                  
                  <p className="text-gray-600 text-sm mb-4">{description}</p>
                  
                  <ul className="space-y-2">
                    {features.map((feature, index) => (
                      <li key={index} className="flex items-center space-x-2 text-sm text-gray-600">
                        <div className="w-1.5 h-1.5 bg-green-500 rounded-full"></div>
                        <span>{feature}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>

          {/* Account Details Preview */}
          <div className="bg-gray-50 rounded-lg p-6 mb-6">
            <h4 className="font-semibold text-gray-900 mb-3">Account Summary</h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
              <div>
                <span className="text-gray-600">Account Type:</span>
                <span className="ml-2 font-medium text-gray-900 capitalize">{accountType}</span>
              </div>
              <div>
                <span className="text-gray-600">Initial Balance:</span>
                <span className="ml-2 font-medium text-gray-900">$0.00</span>
              </div>
              <div>
                <span className="text-gray-600">Monthly Fee:</span>
                <span className="ml-2 font-medium text-gray-900">$0.00</span>
              </div>
              <div>
                <span className="text-gray-600">FDIC Insured:</span>
                <span className="ml-2 font-medium text-green-600">Yes</span>
              </div>
            </div>
          </div>

          {/* Error/Success Messages */}
          {error && (
            <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg">
              <p className="text-sm text-red-600">{error}</p>
            </div>
          )}

          {success && (
            <div className="mb-6 p-4 bg-green-50 border border-green-200 rounded-lg">
              <p className="text-sm text-green-600">{success}</p>
            </div>
          )}

          {/* Submit Button */}
          <div className="flex space-x-4">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 px-4 py-3 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="flex-1 bg-blue-600 text-white py-3 px-4 rounded-lg font-medium hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              {loading ? 'Creating Account...' : 'Create Account'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};