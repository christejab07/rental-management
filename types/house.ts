import { ObjectId } from 'mongodb';

export interface HouseData {
  _id: ObjectId | string;
  houseNumber: string;
  monthlyRent: number;
  numberOfTenants: number;
  paymentDeadlineDay: number;
  notificationEmail?: string;
  tenantNotes?: string;
  currentStatus?: {
    totalPaid: number;
    balanceRemaining: number;
    isPaidInFull: boolean;
    lastPaymentDate: Date | null;
    month: string;
  };
  paymentStatus?: 'PAID' | 'PARTIAL' | 'OVERDUE' | 'UNPAID';
  createdAt?: Date;
  updatedAt?: Date;
}