import clientPromise from '@/lib/mongodb';
import { sendEmail } from '@/lib/email';
import {
  renderRentNotificationEmail,
  getSubject,
  NotificationType,
} from '@/lib/email-templates';
import { ObjectId } from 'mongodb';


interface NotificationResult {
  type: NotificationType;
  houseNumber: string;
  email: string;
  success: boolean;
  error?: string;
}

// Helper to get first day of current month
function getCurrentMonth(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-01`;
}

// Helper: has this type of notification been sent for this house + month?
async function wasNotificationSent(
  db: any,
  houseId: ObjectId,
  type: NotificationType,
  monthConcerned: string
): Promise<boolean> {
  const existing = await db.collection('notifications').findOne({
    houseId,
    type,
    monthConcerned,
  });
  return !!existing;
}

// Helper: send + log
async function sendAndLog(
  db: any,
  house: any,
  type: NotificationType,
  monthConcerned: string,
  promiseDate?: string
): Promise<NotificationResult> {
  const balance = house.currentStatus?.balanceRemaining ?? house.monthlyRent;
  
  const result: NotificationResult = {
    type,
    houseNumber: house.houseNumber,
    email: house.notificationEmail,
    success: false,
  };

  try {
    const sendResult = await sendEmail({
      to: house.notificationEmail,
      subject: getSubject(type, house.houseNumber),
      html: renderRentNotificationEmail({
        type,
        houseNumber: house.houseNumber,
        monthlyRent: house.monthlyRent,
        balanceRemaining: balance,
        deadlineDay: house.paymentDeadlineDay,
        numberOfTenants: house.numberOfTenants,
        tenantNotes: house.tenantNotes,
        promiseDate,
        appUrl: process.env.NEXT_PUBLIC_APP_URL,
      }),
    });

    if (!sendResult.success) {
      result.error = sendResult.error;
      return result;
    }

    // Log it
    await db.collection('notifications').insertOne({
      houseId: house._id,
      houseNumber: house.houseNumber,
      type,
      sentTo: house.notificationEmail,
      sentDate: new Date(),
      monthConcerned,
      details: `Balance: RWF ${balance.toLocaleString()}`,
    });

    result.success = true;
  } catch (err: any) {
    result.error = err.message || 'Unknown error';
  }

  return result;
}

// Main entry point
export async function sendNotificationsForToday(): Promise<{
  total: number;
  results: NotificationResult[];
}> {
  const client = await clientPromise;
  const db = client.db('rental_system');

  const today = new Date();
  const todayDay = today.getDate();
  const currentMonth = getCurrentMonth();
  
  const results: NotificationResult[] = [];

  // ===== Rule 1: Deadline reminder (today == paymentDeadlineDay) =====
  const dueToday = await db.collection('houses').find({
    paymentDeadlineDay: todayDay,
    'currentStatus.isPaidInFull': false,
  }).toArray();

  for (const house of dueToday) {
    if (await wasNotificationSent(db, house._id, 'REMINDER', currentMonth)) continue;
    results.push(await sendAndLog(db, house, 'REMINDER', currentMonth));
  }

  // ===== Rule 2: Overdue (today == deadline + 1) =====
  const oneDayAgo = new Date(today);
  oneDayAgo.setDate(oneDayAgo.getDate() - 1);
  const overdueDay = oneDayAgo.getDate();

  const overdueHouses = await db.collection('houses').find({
    paymentDeadlineDay: overdueDay,
    'currentStatus.isPaidInFull': false,
  }).toArray();

  for (const house of overdueHouses) {
    if (await wasNotificationSent(db, house._id, 'OVERDUE', currentMonth)) continue;
    results.push(await sendAndLog(db, house, 'OVERDUE', currentMonth));
  }

  // ===== Rule 3: Final overdue (today == deadline + 3) =====
  const threeDaysAgo = new Date(today);
  threeDaysAgo.setDate(threeDaysAgo.getDate() - 3);
  const finalDay = threeDaysAgo.getDate();

  const finalHouses = await db.collection('houses').find({
    paymentDeadlineDay: finalDay,
    'currentStatus.isPaidInFull': false,
  }).toArray();

  for (const house of finalHouses) {
    if (await wasNotificationSent(db, house._id, 'FINAL_OVERDUE', currentMonth)) continue;
    results.push(await sendAndLog(db, house, 'FINAL_OVERDUE', currentMonth));
  }

  // ===== Rule 4: Promise broken (today == promiseDate + 1) =====
  const yesterday = new Date(today);
  yesterday.setDate(yesterday.getDate() - 1);
  yesterday.setHours(0, 0, 0, 0);
  
  const tomorrow = new Date(yesterday);
  tomorrow.setDate(tomorrow.getDate() + 1);

  const brokenPromises = await db.collection('payments').aggregate([
    {
      $match: {
        promiseDate: { $gte: yesterday, $lt: tomorrow },
        isFullPayment: false,
      }
    },
    {
      $lookup: {
        from: 'houses',
        localField: 'houseId',
        foreignField: '_id',
        as: 'house',
      }
    },
    { $unwind: '$house' },
    {
      $match: {
        'house.currentStatus.isPaidInFull': false,
      }
    }
  ]).toArray();

  for (const payment of brokenPromises) {
    const house = payment.house;
    if (await wasNotificationSent(db, house._id, 'PROMISE_BROKEN', currentMonth)) continue;
    
    const promiseDateStr = new Date(payment.promiseDate).toLocaleDateString();
    results.push(await sendAndLog(db, house, 'PROMISE_BROKEN', currentMonth, promiseDateStr));
  }

  return {
    total: results.length,
    results,
  };
}