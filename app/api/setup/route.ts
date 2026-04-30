import { NextResponse } from 'next/server';
import clientPromise from '@/lib/mongodb';
import { hashPassword } from '@/lib/auth';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { name, email, password } = body;
    
    if (!name || !email || !password) {
      return NextResponse.json(
        { error: 'All fields are required' },
        { status: 400 }
      );
    }
    
    const client = await clientPromise;
    const db = client.db('rental_system');
    
    // Only allow if no users exist
    const userCount = await db.collection('users').countDocuments();
    if (userCount > 0) {
      return NextResponse.json(
        { error: 'Setup already completed. Please login.' },
        { status: 403 }
      );
    }
    
    // Check if user exists
    const existingUser = await db.collection('users').findOne({ email });
    if (existingUser) {
      return NextResponse.json(
        { error: 'Email already registered' },
        { status: 409 }
      );
    }
    
    // Create super admin
    const hashedPassword = await hashPassword(password);
    
    await db.collection('users').insertOne({
      name,
      email,
      password: hashedPassword,
      role: 'super_admin',
      createdAt: new Date(),
      updatedAt: new Date(),
    });
    
    return NextResponse.json({
      success: true,
      message: 'Super admin created successfully. Please login.'
    });
    
  } catch (error) {
    console.error('Setup error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}