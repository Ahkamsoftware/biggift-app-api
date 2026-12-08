// components/client/VoucherTopUpModal.tsx
import React, { useState } from 'react';
import { X } from 'lucide-react';
import {
  Dialog,
  DialogContent,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';

interface VoucherTopUpModalProps {
  employee: {
    id: string;
    name: string;
    currentBalance: number;
  } | null;
  isOpen: boolean;
  onClose: () => void;
  onAddPoints: (employeeId: string, points: number, reason: string) => void;
}

const VoucherTopUpModal: React.FC<VoucherTopUpModalProps> = ({
  employee,
  isOpen,
  onClose,
  onAddPoints,
}) => {
  const [points, setPoints] = useState<string>('');
  const [reason, setReason] = useState<string>('');

  if (!employee) return null;

  const handleAddPoints = () => {
    const pointsValue = parseInt(points);
    if (pointsValue && pointsValue > 0 && reason.trim()) {
      onAddPoints(employee.id, pointsValue, reason);
      setPoints('');
      setReason('');
      onClose();
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent layout="sections" className="max-w-2xl p-0">
        {/* Header */}
        <div className="px-8 py-6 border-b shrink-0 pr-12">
          <div className="flex items-start justify-between">
            <div>
              <h2 className="text-2xl font-bold text-gray-900 mb-2">
                Top-Up Vouchers
              </h2>
            </div>
            <button
              onClick={onClose}
              className="text-gray-400 hover:text-gray-600 transition-colors"
            >
              <X className="w-6 h-6" />
            </button>
          </div>
        </div><div data-dialog-body="" className="flex-1 min-h-0 overflow-y-auto">

        {/* Content */}
        <div className="px-8 py-6">
          <div className="space-y-6">
            {/* Description */}
            <p className="text-gray-600">
              Add voucher points to this employee's account. Points will be credited immediately.
            </p>

            {/* Employee Name */}
            <div>
              <h3 className="text-xl font-bold text-gray-900">{employee.name}</h3>
            </div>

            {/* Current Balance */}
            <div>
              <p className="text-lg text-gray-700">
                Current Balance: <span className="font-semibold">{employee.currentBalance} Points</span>
              </p>
            </div>

            {/* Top-up Amount Input */}
            <div>
              <label className="block text-base font-semibold text-gray-900 mb-3">
                Top-up Amount (Points)
              </label>
              <Input
                type="number"
                value={points}
                onChange={(e) => setPoints(e.target.value)}
                placeholder="Enter amount"
                className="bg-surface border-gray-200 h-14 text-base"
                min="1"
              />
            </div>

            {/* Reason Input */}
            <div>
              <label className="block text-base font-semibold text-gray-900 mb-3">
                Reason
              </label>
              <Textarea
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="e.g., Performance bonus, Special allocation"
                className="bg-surface border-gray-200 min-h-[100px] text-base resize-none"
              />
            </div>

            {/* Add Points Button */}
            
          </div>
        </div>
      </div>
<div className="shrink-0 flex flex-wrap items-center justify-end gap-3 px-8 py-4 border-t bg-gray-50/70"><Button
              onClick={handleAddPoints}
              disabled={!points || parseInt(points) <= 0 || !reason.trim()}
              className="w-full bg-brand-600 hover:bg-brand-700 h-14 text-lg font-semibold disabled:bg-gray-300 disabled:cursor-not-allowed"
            >
              Add Points
            </Button></div></DialogContent>
    </Dialog>
  );
};

export default VoucherTopUpModal;
