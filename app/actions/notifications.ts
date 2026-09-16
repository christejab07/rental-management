'use server';

import clientPromise from '@/lib/mongodb';
import { ObjectId, WithId, Document } from 'mongodb';
import { getCurrentUser } from './auth';

export interface NotificationData {
  _id: string;
  houseNumber: string;
  type: 'REMINDER' | 'OVERDUE' | 'FINAL_OVERDUE' | 'PROMISE_BROKEN';
  sentTo: string;
  sentDate: string;
  monthConcerned: string;
  details: string;
}

function documentToNotificationData(doc: WithId<Document>): NotificationData {
  return {
    _id: doc._id.toString(),
    houseNumber: doc.houseNumber,
    type: doc.type,
    sentTo: doc.sentTo,
    sentDate: doc.sentDate instanceof Date
      ? doc.sentDate.toISOString()
      : new Date(doc.sentDate).toISOString(),
    monthConcerned: doc.monthConcerned,
    details: doc.details,
  };
}

export async function getNotificationsForUser(): Promise<
  { notifications: NotificationData[] } | { error: string }
> {
  const currentUser = await getCurrentUser();

  if (!currentUser) {
    return { error: 'You must be logged in' };
  }

  const client = await clientPromise;
  const db = client.db('rental_system');

  // Get all houses owned by current user
  const houses = await db
    .collection('houses')
    .find({ ownerId: new ObjectId(currentUser._id) })
    .project({ _id: 1 })
    .toArray();

  const houseIds = houses.map((h) => h._id);

  if (houseIds.length === 0) {
    return { notifications: [] };
  }

  const docs = await db
    .collection('notifications')
    .find({ houseId: { $in: houseIds } })
    .sort({ sentDate: -1 })
    .limit(100)
    .toArray();

  const notifications: NotificationData[] = docs.map((doc) =>
    documentToNotificationData(doc as WithId<Document>)
  );

  return { notifications };
}