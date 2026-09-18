if (!process.env.BREVO_API_KEY) {
  throw new Error('Missing BREVO_API_KEY environment variable');
}

export const EMAIL_FROM_NAME =
  process.env.EMAIL_FROM_NAME || 'Rental Manager';
export const EMAIL_FROM_ADDRESS =
  process.env.EMAIL_FROM_ADDRESS;

interface SendEmailParams {
  to: string;
  subject: string;
  html: string;
}

interface SendEmailResult {
  success: boolean;
  error?: string;
}

/**
 * Send a transactional email via Brevo REST API (v3).
 * No SDK — plain fetch, works from Vercel Edge/Node runtimes.
 */
export async function sendEmail({
  to,
  subject,
  html,
}: SendEmailParams): Promise<SendEmailResult> {
  try {
    const response = await fetch('https://api.brevo.com/v3/smtp/email', {
      method: 'POST',
      headers: {
        accept: 'application/json',
        'content-type': 'application/json',
        'api-key': process.env.BREVO_API_KEY!,
      },
      body: JSON.stringify({
        sender: {
          name: EMAIL_FROM_NAME,
          email: EMAIL_FROM_ADDRESS,
        },
        to: [{ email: to }],
        subject,
        htmlContent: html,
      }),
    });

    if (!response.ok) {
      const errorBody = await response.text();
      return {
        success: false,
        error: `Brevo API error (${response.status}): ${errorBody}`,
      };
    }

    return { success: true };
  } catch (error: any) {
    return {
      success: false,
      error: error?.message || 'Unknown error sending email',
    };
  }
}