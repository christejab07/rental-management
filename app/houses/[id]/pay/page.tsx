'use client';

import { useState, useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';
import Link from 'next/link';
import { registerPayment } from '@/app/actions/payments';
import { formatCurrency } from '@/lib/utils';

export default function PayHousePage() {
  const router = useRouter();
  const params = useParams();
  const houseId = params.id as string;
  
  const [amount, setAmount] = useState('');
  const [method, setMethod] = useState<'MomoPay' | 'Cash'>('Cash');
  const [showPromiseDate, setShowPromiseDate] = useState(false);
  const [promiseDate, setPromiseDate] = useState('');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);
  
  // This would come from server in a real app
  const [monthlyRent, setMonthlyRent] = useState(0);
  const [houseNumber, setHouseNumber] = useState('');
  
  useEffect(() => {
    // Fetch house details
    fetch(`/api/houses/${houseId}`)
      .then(res => res.json())
      .then(data => {
        if (data.house) {
          setMonthlyRent(data.house.monthlyRent);
          setHouseNumber(data.house.houseNumber);
        }
      })
      .catch(err => console.error('Failed to fetch house:', err));
  }, [houseId]);
  
  const handleAmountChange = (value: string) => {
    setAmount(value);
    const numValue = parseFloat(value) || 0;
    setShowPromiseDate(numValue > 0 && numValue < monthlyRent);
  };
  
  const handleHalfPayment = () => {
    const half = (monthlyRent / 2).toFixed(2);
    setAmount(half);
    setShowPromiseDate(true);
  };
  
  const handleFullPayment = () => {
    setAmount(monthlyRent.toFixed(2));
    setShowPromiseDate(false);
  };
  
  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    setSuccess('');
    setLoading(true);
    
    const formData = new FormData(event.currentTarget);
    formData.append('houseId', houseId);
    if (promiseDate) {
      formData.append('promiseDate', promiseDate);
    }
    
    const result = await registerPayment(formData);
    
    if (result.error) {
      setError(result.error);
    } else {
      setSuccess(result.message || 'Payment registered successfully!');
      // Reset form
      setAmount('');
      setNotes('');
      setPromiseDate('');
      setShowPromiseDate(false);
      
      // Redirect after 2 seconds
      setTimeout(() => {
        router.push(`/houses/${houseId}`);
        router.refresh();
      }, 2000);
    }
    
    setLoading(false);
  }
  
  return (
    <div>
      <div className="mb-6">
        <div className="flex justify-between items-center">
          <div>
            <h2 className="text-2xl font-bold text-gray-900">Register Payment</h2>
            <p className="text-gray-600 mt-1">
              House {houseNumber} - Monthly Rent: {formatCurrency(monthlyRent)}
            </p>
          </div>
          <Link
            href={`/houses/${houseId}`}
            className="text-primary-600 hover:text-primary-800"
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
            <div className="bg-green-50 border border-green-200 text-green-600 px-4 py-3 rounded">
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
                className="px-3 py-1 text-sm bg-gray-100 rounded hover:bg-gray-200 border"
              >
                Pay Half ({formatCurrency(monthlyRent / 2)})
              </button>
              <button
                type="button"
                onClick={handleFullPayment}
                className="px-3 py-1 text-sm bg-gray-100 rounded hover:bg-gray-200 border"
              >
                Pay Full ({formatCurrency(monthlyRent)})
              </button>
            </div>
            {amount && (
              <p className="text-sm text-gray-500 mt-2">
                {parseFloat(amount) >= monthlyRent 
                  ? 'Full payment' 
                  : `Partial payment - Balance remaining: ${formatCurrency(monthlyRent - parseFloat(amount || '0'))}`}
              </p>
            )}
          </div>
          
          {/* Payment Method */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Payment Method *
            </label>
            <div className="flex gap-4">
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
                title='promiseDate'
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
              placeholder="e.g., Paid via John's M-Pesa account..."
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