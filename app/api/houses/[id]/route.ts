import { NextRequest, NextResponse } from 'next/server';
import clientPromise from '@/lib/mongodb';
import { ObjectId } from 'mongodb';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const client = await clientPromise;
    const db = client.db('rental_system');
    
    const doc = await db.collection('houses').findOne({
      _id: new ObjectId(id)
    });
    
    if (!doc) {
      return NextResponse.json({ error: 'House not found' }, { status: 404 });
    }
    
    const house = {
      _id: doc._id.toString(),
      houseNumber: doc.houseNumber,
      monthlyRent: doc.monthlyRent,
      paymentDeadlineDay: doc.paymentDeadlineDay,
      notificationEmail: doc.notificationEmail,
      numberOfTenants: doc.numberOfTenants,
      tenantNotes: doc.tenantNotes,
      currentStatus: doc.currentStatus,
    };
    
    return NextResponse.json({ house });
  } catch (error) {
    return NextResponse.json({ error: 'Failed to fetch house' }, { status: 500 });
  }
}