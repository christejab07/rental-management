import { ObjectId } from 'mongodb';

export interface User {
  _id: ObjectId;
  name: string;
  email: string;
  password?: string; // Password is optional when returned from DB (we exclude it)
  role: 'super_admin' | 'admin';
  createdBy?: ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

// Helper type for User without password, converted to a plain serializable shape for client props.
export interface SafeUser {
  _id: string;
  name: string;
  email: string;
  role: 'super_admin' | 'admin';
  createdBy?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface House {
  _id: ObjectId;
  ownerId: ObjectId;
  houseNumber: string;
  monthlyRent: number;
  paymentDeadlineDay: number;
  notificationEmail: string;
  numberOfTenants: number;
  tenantNotes?: string;
  currentStatus: {
    month: string;
    totalPaid: number;
    balanceRemaining: number;
    isPaidInFull: boolean;
    lastPaymentDate: Date | null;
  };
  createdAt: Date;
  updatedAt: Date;
}

export interface Payment {
  _id: ObjectId;
  houseId: ObjectId;
  houseNumber: string;
  amountPaid: number;
  paymentDate: Date;
  paymentMethod: 'MomoPay' | 'Cash';
  monthPaidFor: string;
  isFullPayment: boolean;
  balanceAfterPayment: number;
  promiseDate?: Date;
  notes?: string;
  recordedBy: ObjectId;
  recordedByName: string;
  createdAt: Date;
}

export interface Notification {
  _id: ObjectId;
  houseId: ObjectId;
  houseNumber: string;
  type: 'REMINDER' | 'OVERDUE' | 'PARTIAL_WARNING' | 'PROMISE_BROKEN';
  sentTo: string;
  sentDate: Date;
  monthConcerned: string;
  details: string;
}