import { NextResponse } from 'next/server';
import { sendNotificationsForToday } from '@/lib/notifications';

export async function GET(request: Request) {
  // Security check
  const authHeader = request.headers.get('authorization');
  const expectedAuth = `Bearer ${process.env.CRON_SECRET}`;

  if (!process.env.CRON_SECRET) {
    return NextResponse.json(
      { error: 'CRON_SECRET not configured' },
      { status: 500 }
    );
  }

  if (authHeader !== expectedAuth) {
    return NextResponse.json(
      { error: 'Unauthorized' },
      { status: 401 }
    );
  }

  try {
    const summary = await sendNotificationsForToday();
    
    return NextResponse.json({
      success: true,
      timestamp: new Date().toISOString(),
      emailsSent: summary.total,
      results: summary.results,
    });
  } catch (error: any) {
    console.error('Cron error:', error);
    return NextResponse.json(
      { error: error.message || 'Internal server error' },
      { status: 500 }
    );
  }
}