import { ObjectId } from 'mongodb';

export interface PaymentData {
  _id: ObjectId | string;
  houseId: ObjectId | string;
  houseNumber: string;
  amountPaid: number;
  paymentDate: Date | string;
  paymentMethod: 'MomoPay' | 'Cash';
  monthPaidFor: string;
  isFullPayment: boolean;
  balanceAfterPayment: number;
  promiseDate?: Date | string;
  notes?: string;
  recordedBy: ObjectId | string;
  recordedByName: string;
  createdAt: Date | string;
}