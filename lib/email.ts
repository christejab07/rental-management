import { Resend } from 'resend';

if (!process.env.RESEND_API_KEY) {
  throw new Error('Missing RESEND_API_KEY environment variable');
}

export const resend = new Resend(process.env.RESEND_API_KEY);

// Email "from" address - use your verified domain later on Vercel
// For testing, Resend provides onboarding@resend.dev
export const EMAIL_FROM = process.env.EMAIL_FROM || 'Rental Manager <onboarding@resend.dev>';