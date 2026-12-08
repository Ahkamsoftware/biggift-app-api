// components/client/VoucherHistoryModal.tsx
import React from 'react';
import { X } from 'lucide-react';
import {
  Dialog,
  DialogContent,
} from '@/components/ui/dialog';

interface Transaction {
  id: string;
  type: 'credit' | 'debit';
  description: string;
  amount: number;
  date: string;
  balanceAfter: number;
}

interface VoucherHistoryModalProps {
  employee: {
    id: string;
    name: string;
    currentBalance: number;
    totalReceived: number;
    totalUsed: number;
  } | null;
  isOpen: boolean;
  onClose: () => void;
}

const VoucherHistoryModal: React.FC<VoucherHistoryModalProps> = ({
  employee,
  isOpen,
  onClose,
}) => {
  if (!employee) return null;

  // Sample transaction history
  const transactions: Transaction[] = [
    {
      id: '1',
      type: 'debit',
      description: 'Corporate T-Shirt',
      amount: -500,
      date: '2025-01-20',
      balanceAfter: 2500,
    },
    {
      id: '2',
      type: 'credit',
      description: 'Monthly Voucher Allocation',
      amount: 2000,
      date: '2025-01-15',
      balanceAfter: 2500,
    },
  ];

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[85vh] p-0 flex flex-col w-[95vw] sm:w-auto">
        {/* Header */}
        <div className="px-8 py-6 border-b flex-shrink-0">
          <div className="flex items-start justify-between">
            <div>
              <h2 className="text-2xl font-bold text-gray-900 mb-2">
                Voucher History - {employee.name}
              </h2>
              <p className="text-gray-600">
                View complete voucher transaction history and balance details for this employee.
              </p>
            </div>
            <button
              onClick={onClose}
              className="text-gray-400 hover:text-gray-600 transition-colors"
            >
              <X className="w-6 h-6" />
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="px-8 py-6 space-y-6 overflow-y-auto flex-1">
          {/* Summary Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
            {/* Current Balance */}
            <div className="bg-blue-50 rounded-xl p-6 text-center border border-blue-100">
              <p className="text-sm text-gray-600 mb-2">Current Balance</p>
              <p className="text-4xl font-bold text-blue-600 mb-1">
                {employee.currentBalance}
              </p>
              <p className="text-sm text-gray-600">points</p>
            </div>

            {/* Total Received */}
            <div className="bg-success-50 rounded-xl p-6 text-center border border-success-100">
              <p className="text-sm text-gray-600 mb-2">Total Received</p>
              <p className="text-4xl font-bold text-success-600 mb-1">
                {employee.totalReceived}
              </p>
              <p className="text-sm text-gray-600">points</p>
            </div>

            {/* Total Used */}
            <div className="bg-orange-50 rounded-xl p-6 text-center border border-orange-100">
              <p className="text-sm text-gray-600 mb-2">Total Used</p>
              <p className="text-4xl font-bold text-orange-600 mb-1">
                {employee.totalUsed}
              </p>
              <p className="text-sm text-gray-600">points</p>
            </div>
          </div>

          {/* Transaction History */}
          <div>
            <h3 className="text-xl font-bold text-gray-900 mb-4">Transaction History</h3>
            <div className="space-y-3">
              {transactions.map((transaction) => (
                <div
                  key={transaction.id}
                  className="bg-gray-50 rounded-xl p-5 flex items-center justify-between border border-gray-200"
                >
                  <div className="flex-1">
                    <h4 className="font-semibold text-gray-900 text-base mb-1">
                      {transaction.description}
                    </h4>
                    <p className="text-sm text-gray-600">{transaction.date}</p>
                  </div>
                  <div className="text-right flex flex-col items-end gap-1">
                    <p
                      className={`font-bold text-xl ${
                        transaction.type === 'credit'
                          ? 'text-success-600'
                          : 'text-brand-600'
                      }`}
                    >
                      {transaction.type === 'credit' ? '+' : ''}
                      {transaction.amount}
                    </p>
                    <p className="text-sm text-gray-600">
                      Balance: {transaction.balanceAfter}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default VoucherHistoryModal;
