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

// Helper: get effective deadline day (caps at last day of month)
function getEffectiveDeadlineDay(year: number, month: number, deadlineDay: number): number {
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  return Math.min(deadlineDay, daysInMonth);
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
// Main entry point
export async function sendNotificationsForToday(): Promise<{
  total: number;
  results: NotificationResult[];
}> {
  const client = await clientPromise;
  const db = client.db('rental_system');

  const today = new Date();
  today.setHours(0, 0, 0, 0); // normalize to midnight

  const currentMonth = getCurrentMonth();
  const todayDay = today.getDate();
  const effectiveTodayDeadline = getEffectiveDeadlineDay(today.getFullYear(), today.getMonth(), todayDay);
  const results: NotificationResult[] = [];

  // Helper: given a day-of-month, build the date for that day in the CURRENT month (capped at month end)
  function dateForDayThisMonth(day: number): Date {
    const effectiveDay = getEffectiveDeadlineDay(today.getFullYear(), today.getMonth(), day);
    const d = new Date(today.getFullYear(), today.getMonth(), effectiveDay);
    d.setHours(0, 0, 0, 0);
    return d;
  }

  // Helper: number of days between two dates (a - b), rounded
  function daysBetween(a: Date, b: Date): number {
    const MS_PER_DAY = 1000 * 60 * 60 * 24;
    return Math.round((a.getTime() - b.getTime()) / MS_PER_DAY);
  }

  // ===== Rule 1: Deadline reminder (today == effective paymentDeadlineDay) =====
  const dueToday = await db
    .collection('houses')
    .find({
      paymentDeadlineDay: { $in: [todayDay, effectiveTodayDeadline] },
      'currentStatus.isPaidInFull': false,
    })
    .toArray();

  for (const house of dueToday) {
    if (await wasNotificationSent(db, house._id, 'REMINDER', currentMonth)) continue;
    results.push(await sendAndLog(db, house, 'REMINDER', currentMonth));
  }

  // ===== Rule 2: Overdue (deadline was 3 days ago) =====
  // For each house, compute the deadline date in the current month,
  // then check if today is exactly 3 days after it.
  const housesForOverdue = await db
    .collection('houses')
    .find({ 'currentStatus.isPaidInFull': false })
    .toArray();

  for (const house of housesForOverdue) {
    const deadline = dateForDayThisMonth(house.paymentDeadlineDay);
    const diff = daysBetween(today, deadline);

    if (diff === 3) {
      if (await wasNotificationSent(db, house._id, 'OVERDUE', currentMonth)) continue;
      results.push(await sendAndLog(db, house, 'OVERDUE', currentMonth));
    }
  }

  // ===== Rule 3: Final overdue (deadline was 7 days ago) =====
  for (const house of housesForOverdue) {
    const deadline = dateForDayThisMonth(house.paymentDeadlineDay);
    const diff = daysBetween(today, deadline);

    if (diff === 7) {
      if (await wasNotificationSent(db, house._id, 'FINAL_OVERDUE', currentMonth)) continue;
      results.push(await sendAndLog(db, house, 'FINAL_OVERDUE', currentMonth));
    }
  }

  // ===== Rule 4: Promise broken (promise date was 1 day ago) =====
  const yesterday = new Date(today);
  yesterday.setDate(yesterday.getDate() - 1);

  const brokenPromises = await db
    .collection('payments')
    .aggregate([
      {
        $match: {
          promiseDate: {
            $gte: yesterday,
            $lt: today,
          },
          isFullPayment: false,
        },
      },
      {
        $lookup: {
          from: 'houses',
          localField: 'houseId',
          foreignField: '_id',
          as: 'house',
        },
      },
      { $unwind: '$house' },
      {
        $match: {
          'house.currentStatus.isPaidInFull': false,
        },
      },
    ])
    .toArray();

  for (const payment of brokenPromises) {
    const house = payment.house;
    if (await wasNotificationSent(db, house._id, 'PROMISE_BROKEN', currentMonth)) continue;

    const promiseDateStr = new Date(payment.promiseDate).toLocaleDateString();
    results.push(
      await sendAndLog(db, house, 'PROMISE_BROKEN', currentMonth, promiseDateStr)
    );
  }

  return {
    total: results.length,
    results,
  };
}