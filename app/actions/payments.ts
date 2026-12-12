'use server';

import clientPromise from '@/lib/mongodb';
import { ObjectId, WithId, Document } from 'mongodb';
import { revalidatePath } from 'next/cache';
import { getCurrentUser } from './auth';
import { PaymentData } from '@/types/payment';
import { SafeUser } from '@/types';

// Helper to check if user can modify data
function canModify(user: SafeUser | null): boolean {
  return !!user && (user.role === 'super_admin' || user.role === 'admin');
}

// Helper to get current month string
function getCurrentMonth(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-01`;
}

// Convert MongoDB document to PaymentData
function documentToPaymentData(doc: WithId<Document>): PaymentData {
  return {
    _id: doc._id.toString(),
    houseId: doc.houseId.toString(),
    houseNumber: doc.houseNumber,
    amountPaid: doc.amountPaid,
    paymentDate: doc.paymentDate,
    paymentMethod: doc.paymentMethod,
    monthPaidFor: doc.monthPaidFor,
    isFullPayment: doc.isFullPayment,
    balanceAfterPayment: doc.balanceAfterPayment,
    promiseDate: doc.promiseDate,
    notes: doc.notes,
    recordedBy: doc.recordedBy.toString(),
    recordedByName: doc.recordedByName,
    createdAt: doc.createdAt,
  };
}

// Register a payment
export async function registerPayment(formData: FormData) {
  const currentUser = await getCurrentUser();
  
  if (!currentUser) {
    return { error: 'You must be logged in' };
  }
  if (!canModify(currentUser)) {
    return { error: 'Viewers cannot register payments' };
  }
  
  const houseId = formData.get('houseId') as string;
  const amountPaid = parseFloat(formData.get('amount') as string);
  const method = formData.get('method') as 'MomoPay' | 'Cash';
  const promiseDate = formData.get('promiseDate') as string;
  const notes = formData.get('notes') as string;
  const monthPaidFor = (formData.get('monthPaidFor') as string) || getCurrentMonth();
  
  // Validation
  if (!houseId || !amountPaid || !method) {
    return { error: 'House, amount, and payment method are required' };
  }
  
  if (amountPaid <= 0) {
    return { error: 'Amount must be greater than 0' };
  }

  // Validate amount is reasonable (e.g., not more than 100 million)
  if (amountPaid > 100000000) {
    return { error: 'Amount exceeds maximum allowed' };
  }

  // Validate payment method
  if (method !== 'MomoPay' && method !== 'Cash') {
    return { error: 'Invalid payment method' };
  }

  // Validate monthPaidFor format (YYYY-MM-01)
  const monthRegex = /^\d{4}-\d{2}-01$/;
  if (!monthRegex.test(monthPaidFor)) {
    return { error: 'Invalid month format' };
  }

  // Sanitize notes
  const sanitizedNotes = notes ? notes.trim().slice(0, 500).replace(/[<>]/g, '') : '';
  
  const client = await clientPromise;
  const db = client.db('rental_system');
  
  // Get house details and verify ownership
  const house = await db.collection('houses').findOne({ 
    _id: new ObjectId(houseId),
    ownerId: new ObjectId(currentUser._id)
  });
  
  if (!house) {
    return { error: 'House not found or you do not have permission' };
  }
  
  const currentMonth = getCurrentMonth();
  const isCurrentMonth = monthPaidFor === currentMonth;
  
  // Calculate total payments for the selected month
  const existingPayments = await db.collection('payments').aggregate([
    { 
      $match: { 
        houseId: new ObjectId(houseId),
        monthPaidFor: monthPaidFor 
      } 
    },
    { 
      $group: { 
        _id: null, 
        total: { $sum: '$amountPaid' } 
      } 
    }
  ]).toArray();
  
  const previousTotal = existingPayments[0]?.total || 0;
  const newTotal = previousTotal + amountPaid;
  const balanceRemaining = house.monthlyRent - newTotal;
  
  // Create payment record
  const payment: {
    houseId: ObjectId;
    houseNumber: string;
    amountPaid: number;
    paymentDate: Date;
    paymentMethod: 'MomoPay' | 'Cash';
    monthPaidFor: string;
    isFullPayment: boolean;
    balanceAfterPayment: number;
    notes: string;
    recordedBy: string;
    recordedByName: string;
    createdAt: Date;
    promiseDate?: Date;
  } = {
    houseId: new ObjectId(houseId),
    houseNumber: house.houseNumber,
    amountPaid,
    paymentDate: new Date(),
    paymentMethod: method,
    monthPaidFor: monthPaidFor,
    isFullPayment: balanceRemaining <= 0,
    balanceAfterPayment: balanceRemaining,
    notes: sanitizedNotes,
    recordedBy: currentUser._id,
    recordedByName: currentUser.name,
    createdAt: new Date(),
  };
  
  // Add promise date if partial payment
  if (promiseDate && balanceRemaining > 0) {
    payment.promiseDate = new Date(promiseDate);
  }
  
  // Insert payment
  await db.collection('payments').insertOne(payment);
  
  // Update house status ONLY for current month
  if (isCurrentMonth) {
    await db.collection('houses').updateOne(
      { _id: new ObjectId(houseId) },
      {
        $set: {
          'currentStatus.month': currentMonth,
          'currentStatus.totalPaid': newTotal,
          'currentStatus.balanceRemaining': balanceRemaining,
          'currentStatus.isPaidInFull': balanceRemaining <= 0,
          'currentStatus.lastPaymentDate': new Date(),
          updatedAt: new Date(),
        }
      }
    );
  }
  
  revalidatePath('/dashboard');
  revalidatePath('/houses');
  revalidatePath(`/houses/${houseId}`);
  revalidatePath(`/houses/${houseId}/payments`);
  
  return { 
    success: true, 
    balanceRemaining,
    message: balanceRemaining <= 0 
      ? 'Payment completed in full!' 
      : `Partial payment recorded. Balance remaining: $${balanceRemaining.toFixed(2)}`
  };
}

// Get payments for a house (only if owned by current user)
export async function getHousePayments(houseId: string): Promise<{ payments: PaymentData[] } | { error: string }> {
  const currentUser = await getCurrentUser();
  
  if (!currentUser) {
    return { error: 'You must be logged in' };
  }
  
  const client = await clientPromise;
  const db = client.db('rental_system');
  
  const house = await db.collection('houses').findOne({ 
    _id: new ObjectId(houseId),
    ownerId: new ObjectId(currentUser._id)
  });
  
  if (!house) {
    return { error: 'House not found or you do not have permission' };
  }
  
  const docs = await db.collection('payments')
    .find({ houseId: new ObjectId(houseId) })
    .sort({ paymentDate: -1 })
    .toArray();
  
  const payments: PaymentData[] = docs.map(doc => documentToPaymentData(doc as WithId<Document>));
  
  return { payments };
}

// Get all payments (for history page)
export async function getAllPayments(): Promise<{ payments: PaymentData[] } | { error: string }> {
  const currentUser = await getCurrentUser();
  
  if (!currentUser) {
    return { error: 'You must be logged in' };
  }
  
  const client = await clientPromise;
  const db = client.db('rental_system');
  
    // First get all house IDs owned by current user
  const userHouses = await db.collection('houses')
    .find({ ownerId: new ObjectId(currentUser._id) })
    .project({ _id: 1 })
    .toArray();
  
  const houseIds = userHouses.map(h => h._id);
  
  if (houseIds.length === 0) {
    return { payments: [] };
  }
  
  const docs = await db.collection('payments')
    .find({ houseId: { $in: houseIds } })
    .sort({ paymentDate: -1 })
    .limit(100)
    .toArray();
  
  const payments: PaymentData[] = docs.map(doc => documentToPaymentData(doc as WithId<Document>));
  
  return { payments };
}

// Get available payment months for a house (excludes fully paid months and months before house creation)
export async function getAvailablePaymentMonths(houseId: string): Promise<
  { months: { value: string; label: string }[] } | { error: string }
> {
  const currentUser = await getCurrentUser();
  
  if (!currentUser) {
    return { error: 'You must be logged in' };
  }
  
  const client = await clientPromise;
  const db = client.db('rental_system');
  
  // Verify ownership
  const house = await db.collection('houses').findOne({ 
    _id: new ObjectId(houseId),
    ownerId: new ObjectId(currentUser._id)
  }, { projection: { createdAt: 1 } });
  
  if (!house) {
    return { error: 'House not found or you do not have permission' };
  }
  
  // Get months already paid in full
  const paidInFull = await db.collection('payments')
    .distinct('monthPaidFor', { 
      houseId: new ObjectId(houseId),
      isFullPayment: true 
    });
  
  const paidInFullSet = new Set(paidInFull);
  
  // Calculate min month (house creation month, start of month)
  const createdAt = house.createdAt instanceof Date ? house.createdAt : new Date(house.createdAt);
  const minMonth = `${createdAt.getFullYear()}-${String(createdAt.getMonth() + 1).padStart(2, '0')}-01`;
  
  // Current month
  const currentMonth = getCurrentMonth();
  
  // Build available months list
  const months: { value: string; label: string }[] = [];
  const [minYear, minMonthNum] = minMonth.split('-').map(Number);
  const [curYear, curMonthNum] = currentMonth.split('-').map(Number);
  
  for (let year = minYear; year <= curYear; year++) {
    const startMonth = year === minYear ? minMonthNum : 1;
    const endMonth = year === curYear ? curMonthNum : 12;
    
    for (let month = startMonth; month <= endMonth; month++) {
      const value = `${year}-${String(month).padStart(2, '0')}-01`;
      
      // Skip if already paid in full
      if (paidInFullSet.has(value)) continue;
      
      const date = new Date(year, month - 1, 1);
      const label = date.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
      
      months.push({ value, label });
    }
  }
  
  // Sort descending (most recent first)
  months.sort((a, b) => b.value.localeCompare(a.value));
  
  return { months };
}