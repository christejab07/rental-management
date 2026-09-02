'use server';

import clientPromise from '@/lib/mongodb';
import { hashPassword, verifyPassword, generateToken } from '@/lib/auth';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { ObjectId, Document, WithId } from 'mongodb';
import { SafeUser } from '@/types';

// Helper to convert MongoDB document to a plain serializable shape for client props.
function documentToSafeUser(doc: WithId<Document>): SafeUser {
  return {
    _id: doc._id.toString(),
    name: doc.name,
    email: doc.email,
    role: doc.role,
    createdBy: doc.createdBy ? doc.createdBy.toString() : null,
    createdAt: doc.createdAt instanceof Date ? doc.createdAt.toISOString() : new Date(doc.createdAt).toISOString(),
    updatedAt: doc.updatedAt instanceof Date ? doc.updatedAt.toISOString() : new Date(doc.updatedAt).toISOString(),
  };
}

// Register a new user (super_admin only - used from dashboard UI)
export async function createUser(formData: FormData) {
  const name = formData.get('name') as string;
  const email = formData.get('email') as string;
  const password = formData.get('password') as string;
  const role = (formData.get('role') as 'admin' ) || 'admin';
  
  if (!name || !email || !password) {
    return { error: 'All fields are required' };
  }
  
  // Get current user - MUST be super_admin
  const currentUser = await getCurrentUser();
  
  if (!currentUser) {
    return { error: 'You must be logged in' };
  }
  
  if (currentUser.role !== 'super_admin') {
    return { error: 'Only super admin can create users' };
  }
  
  const client = await clientPromise;
  const db = client.db('rental_system');
  
  // Check if user already exists
  const existingUser = await db.collection('users').findOne({ email });
  if (existingUser) {
    return { error: 'User already exists' };
  }
  
  // Hash password and create user
  const hashedPassword = await hashPassword(password);
  
  await db.collection('users').insertOne({
    name,
    email,
    password: hashedPassword,
    role,
    createdBy: new ObjectId(currentUser._id),
    createdAt: new Date(),
    updatedAt: new Date(),
  });
  
  return { success: true };
}

// Login user
export async function loginUser(formData: FormData) {
  const email = formData.get('email') as string;
  const password = formData.get('password') as string;
  
  if (!email || !password) {
    return { error: 'Email and password are required' };
  }
  
  const client = await clientPromise;
  const db = client.db('rental_system');
  
  const user = await db.collection('users').findOne({ email });
  if (!user) {
    return { error: 'Invalid email or password' };
  }
  
  const isValid = await verifyPassword(password, user.password);
  if (!isValid) {
    return { error: 'Invalid email or password' };
  }
  
  const token = generateToken(user._id, user.email);
  
  const cookieStore = await cookies();
  cookieStore.set('auth-token', token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    maxAge: 60 * 60 * 24 * 7,
    path: '/',
  });
  
  return { success: true };
}

export async function logoutUser() {
  const cookieStore = await cookies();
  cookieStore.delete('auth-token');
  redirect('/login');
}

export async function getCurrentUser(): Promise<SafeUser | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get('auth-token')?.value;
  
  if (!token) {
    return null;
  }
  
  const { verifyToken } = await import('@/lib/auth');
  const decoded = verifyToken(token);
  
  if (!decoded) {
    return null;
  }
  
  const client = await clientPromise;
  const db = client.db('rental_system');
  
  const user = await db.collection('users').findOne(
    { _id: new ObjectId(decoded.userId) },
    { projection: { password: 0 } }
  );
  
  if (!user) {
    return null;
  }
  
  return documentToSafeUser(user);
}

// Get all users (super_admin only)
export async function getAllUsers(): Promise<{ users: SafeUser[] } | { error: string }> {
  const currentUser = await getCurrentUser();
  
  if (!currentUser || currentUser.role !== 'super_admin') {
    return { error: 'Unauthorized' };
  }
  
  const client = await clientPromise;
  const db = client.db('rental_system');
  
  const users = await db.collection('users')
    .find({}, { projection: { password: 0 } })
    .sort({ createdAt: -1 })
    .toArray();
  
  const safeUsers: SafeUser[] = users.map(doc => documentToSafeUser(doc));
  
  return { users: safeUsers };
}

// Delete user (super_admin only)
export async function deleteUser(userId: string) {
  const currentUser = await getCurrentUser();
  
  if (!currentUser || currentUser.role !== 'super_admin') {
    return { error: 'Unauthorized' };
  }
  
  if (currentUser._id === userId) {
    return { error: 'Cannot delete your own account' };
  }
  
  const client = await clientPromise;
  const db = client.db('rental_system');
  
  await db.collection('users').deleteOne({ _id: new ObjectId(userId) });
  
  return { success: true };
}

// Check if any user exists (for first-time setup)
export async function hasAnyUser(): Promise<boolean> {
  const client = await clientPromise;
  const db = client.db('rental_system');
  const count = await db.collection('users').countDocuments();
  return count > 0;
}