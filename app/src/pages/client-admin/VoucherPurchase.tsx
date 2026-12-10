// pages/client-admin/VoucherPurchase.tsx
//
// Client-admin checkout for employee vouchers:
//  - if the organisation wallet covers the total, points are distributed from it;
//  - otherwise the shortfall is paid through Razorpay and the backend credits the
//    wallet and distributes to every selected employee in the same confirm call.
import { Link } from "react-router-dom";
import { EmptyState } from "@/components/feedback/EmptyState";
import { confirmAction, notify } from "@/lib/notify";
import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { AppDispatch, RootState } from '@/lib/store';
import { fetchEmployeesList } from '@/lib/features/userAdminSlice';
import { Trash2, Info, CheckCircle2, Wallet, Loader2, Users } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import walletAdminApi from '@/api/walletAdminApi';
import { openRazorpay } from '@/lib/razorpay';
import { apiErrorMessage } from '@/lib/apiError';
import { cn } from '@/lib/utils';

interface Employee {
  id: string; // user id
  name: string;
  email: string;
  department: string;
}

interface SelectedEmployee extends Employee {
  points: number;
}

type Step = 'idle' | 'paying' | 'confirming' | 'distributing';

const STEP_LABEL: Record<Step, string> = {
  idle: '',
  paying: 'Waiting for payment…',
  confirming: 'Confirming payment…',
  distributing: 'Distributing vouchers…',
};

const MIN_POINTS = 1;
const MAX_POINTS = 1_000_000;

const inr = (n: number) => `₹${n.toLocaleString('en-IN')}`;

/** Whole, positive points; anything else counts as invalid. */
const parsePoints = (raw: string) => {
  const n = Math.floor(Number(raw));
  return Number.isFinite(n) ? n : 0;
};
const isValidPoints = (n: number) => n >= MIN_POINTS && n <= MAX_POINTS;

export default function VoucherPurchase() {
  const dispatch = useDispatch<AppDispatch>();
  const { employees: rawEmployees, loading } = useSelector((state: RootState) => state.userAdmin);
  const { user } = useSelector((state: RootState) => state.authentication) as { user?: { email?: string; name?: string } };

  const [defaultVoucherValue, setDefaultVoucherValue] = useState<number>(1000);
  const [selectedEmployees, setSelectedEmployees] = useState<SelectedEmployee[]>([]);
  const [balance, setBalance] = useState<number | null>(null);
  const [balanceError, setBalanceError] = useState(false);
  const [step, setStep] = useState<Step>('idle');
  const busy = step !== 'idle';

  useEffect(() => {
    // The list endpoint pages at 20 by default; load as many as it allows so
    // "Select all" really means all.
    dispatch(fetchEmployeesList({ page_size: 100, status: 'ACTIVE' }));
  }, [dispatch]);

  const loadBalance = useCallback(async () => {
    try {
      const res = await walletAdminApi.getVendorBalance();
      setBalance(res.balance);
      setBalanceError(false);
    } catch {
      setBalanceError(true);
    }
  }, []);

  useEffect(() => {
    void loadBalance();
  }, [loadBalance]);

  const allEmployees: Employee[] = useMemo(
    () =>
      (rawEmployees ?? []).map((emp) => ({
        id: String(emp.id),
        name: emp.employee_profile?.full_name || emp.email,
        email: emp.email,
        department: emp.employee_profile?.department || 'Unassigned',
      })),
    [rawEmployees]
  );

  const departments = useMemo(
    () => Array.from(new Set(allEmployees.map((e) => e.department))).sort(),
    [allEmployees]
  );

  const selectedIds = useMemo(() => new Set(selectedEmployees.map((e) => e.id)), [selectedEmployees]);

  const isAllSelected = allEmployees.length > 0 && allEmployees.every((e) => selectedIds.has(e.id));
  const isDeptSelected = (dept: string) => {
    const inDept = allEmployees.filter((e) => e.department === dept);
    return inDept.length > 0 && inDept.every((e) => selectedIds.has(e.id));
  };

  const withPoints = (emp: Employee): SelectedEmployee => ({ ...emp, points: defaultVoucherValue });

  const handleDefaultVoucherChange = (raw: string) => {
    const value = parsePoints(raw);
    setDefaultVoucherValue(value);
    // Apply the new default to everyone already selected
    setSelectedEmployees((prev) => prev.map((emp) => ({ ...emp, points: value })));
  };

  const handleSelectAll = () => {
    setSelectedEmployees(isAllSelected ? [] : allEmployees.map(withPoints));
  };

  const handleDepartmentSelect = (dept: string) => {
    if (isDeptSelected(dept)) {
      setSelectedEmployees((prev) => prev.filter((e) => e.department !== dept));
    } else {
      const toAdd = allEmployees.filter((e) => e.department === dept && !selectedIds.has(e.id));
      setSelectedEmployees((prev) => [...prev, ...toAdd.map(withPoints)]);
    }
  };

  const handleIndividualSelect = (employeeId: string) => {
    const employee = allEmployees.find((emp) => emp.id === employeeId);
    if (employee && !selectedIds.has(employeeId)) {
      setSelectedEmployees((prev) => [...prev, withPoints(employee)]);
    }
  };

  const handlePointsChange = (employeeId: string, raw: string) => {
    const points = parsePoints(raw);
    setSelectedEmployees((prev) => prev.map((emp) => (emp.id === employeeId ? { ...emp, points } : emp)));
  };

  const handleRemoveEmployee = (employeeId: string) => {
    setSelectedEmployees((prev) => prev.filter((emp) => emp.id !== employeeId));
  };

  // ---- Totals --------------------------------------------------------------
  const totalEmployees = selectedEmployees.length;
  const totalPoints = selectedEmployees.reduce((sum, emp) => sum + emp.points, 0);
  const totalCost = totalPoints; // 1 Biggy Point = ₹1
  const walletBalance = balance ?? 0;
  const fromWallet = Math.min(walletBalance, totalCost);
  const toPay = Math.max(0, Math.ceil(totalCost - walletBalance));
  const invalidCount = selectedEmployees.filter((e) => !isValidPoints(e.points)).length;
  const canCheckout = totalEmployees > 0 && invalidCount === 0 && balance !== null && !busy;

  const resetSelection = () => setSelectedEmployees([]);

  // ---- Checkout --------------------------------------------------------------

  /** Wallet already covers the total: distribute, one request per distinct amount. */
  const distributeFromWallet = async () => {
    const groups = new Map<number, number[]>();
    for (const emp of selectedEmployees) {
      groups.set(emp.points, [...(groups.get(emp.points) ?? []), Number(emp.id)]);
    }
    setStep('distributing');
    let done = 0;
    try {
      for (const [amount, ids] of groups) {
        await walletAdminApi.bulkAllocate({
          employee_user_ids: ids,
          amount_per_employee: amount,
          notes: 'Bulk voucher distribution',
        });
        done += ids.length;
      }
      notify.success(`Vouchers sent to ${done} employee${done === 1 ? '' : 's'}.`);
      resetSelection();
    } catch (err) {
      const msg = apiErrorMessage(err, 'Failed to distribute vouchers');
      notify.error(done > 0 ? `${msg}. ${done} of ${totalEmployees} employees already received theirs.` : msg);
    } finally {
      setStep('idle');
      void loadBalance();
    }
  };

  /** Pay the shortfall via Razorpay; the confirm call credits the wallet and distributes. */
  const payAndDistribute = async () => {
    setStep('paying');
    try {
      const order = await walletAdminApi.initiateTopUp(toPay, { purpose: 'voucher_purchase', employees: totalEmployees });
      if (!order.razorpay_order_id || !order.razorpay_key) {
        throw new Error('Online payment is not available right now. Please try again later.');
      }

      const outcome = await openRazorpay({
        key: order.razorpay_key,
        razorpayOrderId: order.razorpay_order_id,
        orderNumber: order.receipt,
        description: `Vouchers for ${totalEmployees} employee${totalEmployees === 1 ? '' : 's'}`,
        prefill: { email: user?.email, name: user?.name },
      });

      if (outcome.status === 'dismissed') {
        notify.info('Payment cancelled. Nothing was charged.');
        return;
      }
      if (outcome.status === 'failed') {
        notify.error(outcome.message);
        return;
      }

      setStep('confirming');
      const result = await walletAdminApi.confirmTopUp({
        razorpay_order_id: outcome.razorpayOrderId,
        razorpay_payment_id: outcome.paymentId,
        razorpay_signature: outcome.signature,
        employee_splits: selectedEmployees.map((e) => ({ user_id: Number(e.id), amount: e.points })),
      });

      const splits = result.splits ?? [];
      const failedUserIds = new Set(
        splits.filter((s) => s.status !== 'success').map((s) => String(s.user_id))
      );
      if (failedUserIds.size === 0) {
        notify.success(`Payment successful. Vouchers sent to ${totalEmployees} employee${totalEmployees === 1 ? '' : 's'}.`);
        resetSelection();
      } else {
        // Keep only the employees who didn't get their voucher. The payment is
        // already in the wallet, so a retry distributes from it without charging again.
        setSelectedEmployees((prev) => prev.filter((e) => failedUserIds.has(e.id)));
        notify.error(
          `Payment received, but ${failedUserIds.size} of ${totalEmployees} vouchers couldn't be sent. ` +
            `The amount is in your wallet. Those employees are still selected below, so press Distribute to retry.`
        );
      }
    } catch (err) {
      notify.error(apiErrorMessage(err, 'Payment could not be completed'));
    } finally {
      setStep('idle');
      void loadBalance();
    }
  };

  const handleCheckout = async () => {
    if (!canCheckout) return;
    const who = `${totalEmployees} employee${totalEmployees === 1 ? '' : 's'}`;
    const ok = await confirmAction(
      toPay === 0
        ? {
            title: 'Distribute vouchers?',
            description: `${totalPoints.toLocaleString('en-IN')} Biggy Points (${inr(totalCost)}) will be taken from your wallet and sent to ${who}.`,
            confirmLabel: 'Distribute now',
          }
        : {
            title: `Pay ${inr(toPay)} and distribute?`,
            description:
              fromWallet > 0
                ? `${inr(fromWallet)} comes from your wallet and you'll pay the remaining ${inr(toPay)} online. Vouchers are sent to ${who} once payment succeeds.`
                : `You'll pay ${inr(toPay)} online. Vouchers are sent to ${who} once payment succeeds.`,
            confirmLabel: `Pay ${inr(toPay)}`,
          }
    );
    if (!ok) return;
    if (toPay === 0) await distributeFromWallet();
    else await payAndDistribute();
  };

  const ctaLabel = busy
    ? STEP_LABEL[step]
    : totalEmployees === 0
      ? 'Select employees to continue'
      : toPay === 0
        ? `Distribute ${inr(totalCost)} from wallet`
        : `Pay ${inr(toPay)} & distribute`;

  const chip = (active: boolean) =>
    cn(
      'h-10 px-4 rounded-full text-sm font-medium border transition-colors',
      active
        ? 'bg-brand-600 border-brand-600 text-white hover:bg-brand-700'
        : 'bg-white border-gray-300 text-gray-700 hover:bg-gray-50'
    );

  const availableToAdd = allEmployees.filter((e) => !selectedIds.has(e.id));

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 mb-1 sm:mb-2">Bulk Voucher Purchase</h1>
        <p className="text-sm sm:text-base text-gray-600">Distribute vouchers to your employees</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        {/* Left Section - Employee Selection */}
        <div className="lg:col-span-2">
          <Card>
            <CardContent className="p-6">
              <h2 className="text-xl font-bold text-gray-900 mb-4">Select Employees</h2>

              {/* Default Voucher Value */}
              <div className="mb-6">
                <label htmlFor="default-voucher" className="block text-sm font-semibold text-gray-900 mb-2">
                  Default Voucher Value per Employee
                </label>
                <div className="flex items-center gap-3">
                  <Input
                    id="default-voucher"
                    type="number"
                    inputMode="numeric"
                    min={MIN_POINTS}
                    max={MAX_POINTS}
                    step={1}
                    value={defaultVoucherValue || ''}
                    onChange={(e) => handleDefaultVoucherChange(e.target.value)}
                    error={!isValidPoints(defaultVoucherValue)}
                    disabled={busy}
                    className="w-36"
                  />
                  <span className="text-sm text-gray-600">
                    Biggy Points ({inr(defaultVoucherValue)})
                  </span>
                </div>
              </div>

              {/* Quick selection */}
              <div className="mb-6">
                <p className="text-sm font-semibold text-gray-900 mb-2">Quick select</p>
                {loading && allEmployees.length === 0 ? (
                  <div className="flex items-center gap-2 text-sm text-gray-500">
                    <Loader2 className="h-4 w-4 animate-spin" /> Loading employees…
                  </div>
                ) : allEmployees.length === 0 ? (
                  <div className="rounded-lg border border-dashed border-gray-200">
                    <EmptyState
                      size="sm"
                      title="No active employees yet"
                      description="Add your team first, then BIGGY can help you send them vouchers."
                      action={
                        <Link to="/client-admin/employees" className="text-sm font-medium text-brand-600 hover:text-brand-700">
                          Add employees
                        </Link>
                      }
                    />
                  </div>
                ) : (
                  <div className="flex flex-wrap gap-2">
                    <button type="button" disabled={busy} onClick={handleSelectAll} className={chip(isAllSelected)} aria-pressed={isAllSelected}>
                      All employees ({allEmployees.length})
                    </button>
                    {departments.map((dept) => {
                      const active = isDeptSelected(dept);
                      const count = allEmployees.filter((e) => e.department === dept).length;
                      return (
                        <button
                          key={dept}
                          type="button"
                          disabled={busy}
                          onClick={() => handleDepartmentSelect(dept)}
                          className={chip(active)}
                          aria-pressed={active}
                        >
                          {dept} ({count})
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Individual selection */}
              <div className="mb-6">
                <label className="block text-sm font-semibold text-gray-900 mb-2">
                  Or add individual employees
                </label>
                <Select value="" onValueChange={handleIndividualSelect} disabled={busy || availableToAdd.length === 0}>
                  <SelectTrigger className="h-11">
                    <SelectValue
                      placeholder={
                        allEmployees.length > 0 && availableToAdd.length === 0
                          ? 'Everyone is already selected'
                          : 'Choose employee'
                      }
                    />
                  </SelectTrigger>
                  <SelectContent>
                    {availableToAdd.map((emp) => (
                      <SelectItem key={emp.id} value={emp.id}>
                        {emp.name} · {emp.department}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Selected Employees List */}
              <div>
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-lg font-bold text-gray-900">
                    Selected Employees ({totalEmployees})
                  </h3>
                  {totalEmployees > 0 && (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={resetSelection}
                      className="text-sm font-medium text-gray-500 hover:text-brand-600"
                    >
                      Clear all
                    </button>
                  )}
                </div>

                {totalEmployees === 0 ? (
                  <div className="flex flex-col items-center gap-2 text-center py-12 text-gray-500 bg-gray-50 rounded-xl border border-dashed border-gray-200">
                    <Users className="h-6 w-6 text-gray-400" />
                    No employees selected
                  </div>
                ) : (
                  <ul className="space-y-3">
                    {selectedEmployees.map((employee) => {
                      const invalid = !isValidPoints(employee.points);
                      return (
                        <li
                          key={employee.id}
                          className="flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-4 p-3 sm:p-4 bg-gray-50 rounded-xl border border-gray-200"
                        >
                          <div className="flex-1 min-w-0">
                            <h4 className="font-semibold text-gray-900 truncate">{employee.name}</h4>
                            <p className="text-sm text-gray-600 truncate">
                              {employee.email} • {employee.department}
                            </p>
                          </div>

                          <div className="flex items-center gap-2">
                            <Input
                              type="number"
                              inputMode="numeric"
                              min={MIN_POINTS}
                              max={MAX_POINTS}
                              step={1}
                              aria-label={`Points for ${employee.name}`}
                              value={employee.points || ''}
                              onChange={(e) => handlePointsChange(employee.id, e.target.value)}
                              error={invalid}
                              disabled={busy}
                              className="w-28 bg-white"
                            />
                            <span className="text-sm text-gray-600 whitespace-nowrap">Points</span>
                          </div>

                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => handleRemoveEmployee(employee.id)}
                            aria-label={`Remove ${employee.name}`}
                            className="self-end sm:self-auto p-2 hover:bg-brand-50 rounded-lg transition-colors disabled:opacity-50"
                          >
                            <Trash2 className="w-5 h-5 text-destructive" />
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Right Section - Payment Summary */}
        <div className="lg:sticky lg:top-24">
          <Card>
            <CardContent className="p-6">
              <h2 className="text-xl font-bold text-gray-900 mb-6">Payment Summary</h2>

              <div className="space-y-1 mb-6">
                <div className="flex justify-between py-3 border-b border-gray-200">
                  <span className="text-gray-700 font-medium">Employees</span>
                  <span className="font-bold text-gray-900 text-lg">{totalEmployees}</span>
                </div>

                <div className="flex justify-between py-3 border-b border-gray-200">
                  <span className="text-gray-700 font-medium">Total points</span>
                  <span className="font-bold text-gray-900 text-lg">{totalPoints.toLocaleString('en-IN')}</span>
                </div>

                <div className="flex justify-between py-3 border-b border-gray-200">
                  <span className="text-gray-700 font-medium">Total cost</span>
                  <span className="font-bold text-gray-900 text-lg">{inr(totalCost)}</span>
                </div>

                <div className="flex justify-between items-center py-3 border-b border-gray-200">
                  <span className="flex items-center gap-2 text-gray-700 font-medium">
                    <Wallet className="h-4 w-4 text-gray-500" /> Wallet balance
                  </span>
                  {balance === null ? (
                    balanceError ? (
                      <button type="button" onClick={() => void loadBalance()} className="text-sm font-medium text-brand-600 hover:underline">
                        Retry
                      </button>
                    ) : (
                      <Loader2 className="h-4 w-4 animate-spin text-gray-400" />
                    )
                  ) : (
                    <span className="font-semibold text-gray-900">{inr(walletBalance)}</span>
                  )}
                </div>

                {totalEmployees > 0 && balance !== null && (
                  <>
                    {fromWallet > 0 && (
                      <div className="flex justify-between py-2 text-sm">
                        <span className="text-gray-600">Paid from wallet</span>
                        <span className="text-gray-900">− {inr(fromWallet)}</span>
                      </div>
                    )}
                    <div className="flex justify-between items-baseline pt-3">
                      <span className="text-gray-900 font-semibold">To pay now</span>
                      <span className="font-bold text-2xl text-brand-600">{inr(toPay)}</span>
                    </div>
                  </>
                )}

                <p className="text-xs text-gray-500 pt-2">1 Biggy Point = ₹1</p>
              </div>

              {invalidCount > 0 && (
                <p role="alert" className="mb-3 text-sm text-destructive">
                  Enter between {MIN_POINTS} and {MAX_POINTS.toLocaleString('en-IN')} points for {invalidCount} employee
                  {invalidCount === 1 ? '' : 's'}.
                </p>
              )}

              <Button
                onClick={handleCheckout}
                disabled={!canCheckout}
                className="w-full h-12 font-semibold text-base mb-6"
              >
                {busy && <Loader2 className="h-4 w-4 animate-spin" />}
                {ctaLabel}
              </Button>

              <div className="space-y-3">
                <div className="flex gap-3 items-start">
                  <Info className="w-5 h-5 text-info-600 flex-shrink-0 mt-0.5" strokeWidth={2.5} />
                  <p className="text-sm text-gray-700 leading-relaxed">
                    Vouchers are added to employee accounts as soon as payment succeeds. If anything fails after
                    payment, the amount stays in your wallet.
                  </p>
                </div>
                <div className="flex gap-3 items-start">
                  <CheckCircle2 className="w-5 h-5 text-success-600 mt-0.5 flex-shrink-0" strokeWidth={2} />
                  <p className="text-sm text-gray-700 leading-relaxed">
                    Employees will receive email notifications with login instructions.
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
