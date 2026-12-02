'use client';

import { useState, useEffect, use } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { registerPayment, getAvailablePaymentMonths } from '@/app/actions/payments';
import { formatCurrency } from '@/lib/utils';

interface Props {
  params: Promise<{ id: string }>;
}

interface MonthOption {
  value: string;
  label: string;
}

export default function PayHousePage({ params }: Props) {
  const { id: houseId } = use(params);
  const router = useRouter();
  
  const [amount, setAmount] = useState('');
  const [method, setMethod] = useState<'MomoPay' | 'Cash'>('Cash');
  const [showPromiseDate, setShowPromiseDate] = useState(false);
  const [promiseDate, setPromiseDate] = useState('');
  const [notes, setNotes] = useState('');
  const [monthPaidFor, setMonthPaidFor] = useState<string>('');
  const [availableMonths, setAvailableMonths] = useState<MonthOption[]>([]);
  const [monthsLoading, setMonthsLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);
  
  const [monthlyRent, setMonthlyRent] = useState(0);
  const [houseNumber, setHouseNumber] = useState('');
  const [currentBalance, setCurrentBalance] = useState(0);
  
  // Fetch available months on mount
  useEffect(() => {
    getAvailablePaymentMonths(houseId)
      .then(result => {
        if ('months' in result) {
          setAvailableMonths(result.months);
          // Default to first available month (most recent)
          if (result.months.length > 0) {
            setMonthPaidFor(result.months[0].value);
          }
        }
      })
      .catch(err => console.error('Failed to fetch available months:', err))
      .finally(() => setMonthsLoading(false));
  }, [houseId]);
  
  useEffect(() => {
    fetch(`/api/houses/${houseId}`)
      .then(res => res.json())
      .then(data => {
        if (data.house) {
          setMonthlyRent(data.house.monthlyRent);
          setHouseNumber(data.house.houseNumber);
          setCurrentBalance(data.house.currentStatus?.balanceRemaining || data.house.monthlyRent);
        }
      })
      .catch(err => console.error('Failed to fetch house:', err));
  }, [houseId]);
  
  const handleAmountChange = (value: string) => {
    setAmount(value);
    const numValue = parseFloat(value) || 0;
    setShowPromiseDate(numValue > 0 && numValue < currentBalance);
  };
  
  const handleFullPayment = () => {
    setAmount(currentBalance.toFixed(2));
    setShowPromiseDate(false);
  };
  
  const handleHalfPayment = () => {
    const half = (currentBalance / 2).toFixed(2);
    setAmount(half);
    setShowPromiseDate(true);
  };
  
  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    setSuccess('');
    setLoading(true);
    
    const formData = new FormData(event.currentTarget);
    formData.append('houseId', houseId);
    
    const result = await registerPayment(formData);
    
    if (result.error) {
      setError(result.error);
      setLoading(false);
    } else {
      setSuccess(result.message || 'Payment registered successfully!');
      setAmount('');
      setNotes('');
      setPromiseDate('');
      setShowPromiseDate(false);
      
      setTimeout(() => {
        router.push(`/houses/${houseId}`);
        router.refresh();
      }, 2000);
    }
  }
  
  return (
    <div>
      <div className="mb-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:justify-between sm:items-center mb-6">
          <div>
            <h2 className="text-2xl font-bold text-gray-900">Register Payment</h2>
            <p className="text-gray-600 mt-1">
              House {houseNumber} - Balance: {formatCurrency(currentBalance)}
            </p>
          </div>
          <Link
            href={`/houses/${houseId}`}
            className="text-primary-600 hover:text-primary-700 text-sm"
          >
            ← Back to House
          </Link>
        </div>
      </div>
      
      <div className="bg-white shadow-sm rounded-lg border p-6 max-w-2xl">
        <form onSubmit={handleSubmit} className="space-y-6">
          {error && (
            <div className="bg-red-50 border border-red-200 text-red-600 px-4 py-3 rounded">
              {error}
            </div>
          )}
          
          {success && (
            <div className="bg-primary-50 border border-primary-200 text-primary-700 px-4 py-3 rounded">
              {success}
            </div>
          )}
          
          {/* Amount Input */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Amount Paid *
            </label>
            <input
              type="number"
              name="amount"
              value={amount}
              onChange={(e) => handleAmountChange(e.target.value)}
              step="0.01"
              min="0.01"
              required
              placeholder="0.00"
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-primary-500 focus:border-primary-500 text-lg"
            />
            <div className="flex gap-2 mt-2">
              <button
                type="button"
                onClick={handleHalfPayment}
                className="px-3 py-1 text-sm bg-surface-100 rounded hover:bg-surface-200 border"
              >
                Pay Half ({formatCurrency(currentBalance / 2)})
              </button>
              <button
                type="button"
                onClick={handleFullPayment}
                className="px-3 py-1 text-sm bg-surface-100 rounded hover:bg-surface-200 border"
              >
                Pay Full Balance ({formatCurrency(currentBalance)})
              </button>
            </div>
            {amount && (
              <p className="text-sm text-gray-500 mt-2">
                {parseFloat(amount) >= currentBalance 
                  ? 'Full payment' 
                  : `Partial payment - Balance remaining: ${formatCurrency(currentBalance - parseFloat(amount || '0'))}`}
              </p>
            )}
          </div>
          
          {/* Month Selection */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Month Paid For *
            </label>
            <select
              name="monthPaidFor"
              value={monthPaidFor}
              onChange={(e) => setMonthPaidFor(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-primary-500 focus:border-primary-500"
            >
              {(() => {
                const options = [];
                const now = new Date();
                for (let i = 0; i < 12; i++) {
                  const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
                  const value = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-01`;
                  const label = d.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
                  options.push(<option key={value} value={value}>{label}</option>);
                }
                return options;
              })()}
            </select>
            <p className="text-xs text-gray-500 mt-1">
              Select which rent month this payment applies to
            </p>
          </div>
          
          {/* Payment Method */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Payment Method *
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label className={`flex items-center p-4 border-2 rounded-lg cursor-pointer transition ${
                method === 'MomoPay' ? 'border-primary-500 bg-primary-50' : 'border-gray-200 hover:border-gray-300'
              }`}>
                <input
                  type="radio"
                  name="method"
                  value="MomoPay"
                  checked={method === 'MomoPay'}
                  onChange={() => setMethod('MomoPay')}
                  className="mr-3"
                />
                <div>
                  <div className="font-medium text-gray-900">MomoPay</div>
                  <div className="text-sm text-gray-500">Mobile Money</div>
                </div>
              </label>
              
              <label className={`flex items-center p-4 border-2 rounded-lg cursor-pointer transition ${
                method === 'Cash' ? 'border-primary-500 bg-primary-50' : 'border-gray-200 hover:border-gray-300'
              }`}>
                <input
                  type="radio"
                  name="method"
                  value="Cash"
                  checked={method === 'Cash'}
                  onChange={() => setMethod('Cash')}
                  className="mr-3"
                />
                <div>
                  <div className="font-medium text-gray-900">Cash</div>
                  <div className="text-sm text-gray-500">Physical Payment</div>
                </div>
              </label>
            </div>
          </div>
          
          {/* Promise Date (Conditional) */}
          {showPromiseDate && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Promise Date (When will remainder be paid?)
              </label>
              <input
                type="date"
                name="promiseDate"
                value={promiseDate}
                onChange={(e) => setPromiseDate(e.target.value)}
                min={new Date().toISOString().split('T')[0]}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-primary-500 focus:border-primary-500"
              />
            </div>
          )}
          
          {/* Notes */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Notes (Optional)
            </label>
            <textarea
              name="notes"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={3}
              placeholder="e.g., Paid via M-Pesa..."
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-primary-500 focus:border-primary-500"
            />
          </div>
          
          {/* Submit */}
          <div className="flex gap-3 pt-4">
            <Link
              href={`/houses/${houseId}`}
              className="px-4 py-2 border border-gray-300 text-gray-700 rounded-md hover:bg-surface-100"
            >
              Cancel
            </Link>
            <button
              type="submit"
              disabled={loading}
              className="flex-1 px-4 py-2 bg-primary-600 text-white rounded-md hover:bg-primary-700 disabled:opacity-50 font-medium"
            >
              {loading ? 'Processing...' : 'Register Payment'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}