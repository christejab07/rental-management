export type NotificationType =
  | 'REMINDER'
  | 'OVERDUE'
  | 'FINAL_OVERDUE'
  | 'PROMISE_BROKEN';

interface RentNotificationProps {
  type: NotificationType;
  houseNumber: string;
  monthlyRent: number;
  balanceRemaining: number;
  deadlineDay: number;
  numberOfTenants: number;
  tenantNotes?: string;
  promiseDate?: string;
  appUrl?: string;
}

export function getSubject(type: NotificationType, houseNumber: string): string {
  switch (type) {
    case 'REMINDER':
      return `📅 Rent Due Today - House ${houseNumber}`;
    case 'OVERDUE':
      return `⚠️ Payment Overdue - House ${houseNumber}`;
    case 'FINAL_OVERDUE':
      return `🚨 Final Notice - House ${houseNumber}`;
    case 'PROMISE_BROKEN':
      return `❗ Payment Promise Not Kept - House ${houseNumber}`;
  }
}

export function renderRentNotificationEmail(props: RentNotificationProps): string {
  const {
    type,
    houseNumber,
    monthlyRent,
    balanceRemaining,
    deadlineDay,
    numberOfTenants,
    tenantNotes,
    promiseDate,
    appUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000',
  } = props;

  const config = getNotificationConfig(type, {
    houseNumber,
    balanceRemaining,
    deadlineDay,
    promiseDate,
  });

  const tenantNotesHtml = tenantNotes
    ? `
      <hr style="border:none;border-top:1px solid #e5e7eb;margin:12px 0;" />
      <p style="color:#6b7280;font-size:13px;margin:0 0 4px;font-weight:bold;">Tenant Notes:</p>
      <p style="color:#374151;font-size:13px;margin:0;font-style:italic;">${escapeHtml(tenantNotes)}</p>
    `
    : '';

  const promiseDateHtml = promiseDate
    ? `<p style="color:#374151;font-size:14px;line-height:22px;margin:6px 0;"><strong>Promised Payment Date:</strong> ${escapeHtml(promiseDate)}</p>`
    : '';

  return `<!DOCTYPE html>
<html>
  <head>
    <meta charset="utf-8" />
    <title>${escapeHtml(config.title)}</title>
  </head>
  <body style="background-color:#f9fafb;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;padding:20px 0;margin:0;">
    <div style="background-color:#ffffff;margin:0 auto;padding:32px;max-width:560px;border-radius:8px;border:1px solid #e5e7eb;">
      <h1 style="color:#111827;font-size:22px;font-weight:bold;margin:0 0 16px;">${escapeHtml(config.title)}</h1>
      
      <p style="color:#374151;font-size:15px;line-height:24px;margin:0 0 20px;">${escapeHtml(config.message)}</p>

      <div style="background-color:#f3f4f6;border-radius:6px;padding:16px;margin:20px 0;">
        <p style="color:#374151;font-size:14px;line-height:22px;margin:6px 0;"><strong>House:</strong> ${escapeHtml(houseNumber)}</p>
        <p style="color:#374151;font-size:14px;line-height:22px;margin:6px 0;"><strong>Monthly Rent:</strong> RWF ${monthlyRent.toLocaleString()}</p>
        <p style="color:#374151;font-size:14px;line-height:22px;margin:6px 0;"><strong>Balance Remaining:</strong> RWF ${balanceRemaining.toLocaleString()}</p>
        <p style="color:#374151;font-size:14px;line-height:22px;margin:6px 0;"><strong>Deadline:</strong> Day ${deadlineDay} of each month</p>
        <p style="color:#374151;font-size:14px;line-height:22px;margin:6px 0;"><strong>Number of Tenants:</strong> ${numberOfTenants}</p>
        ${promiseDateHtml}
        ${tenantNotesHtml}
      </div>

      <div style="text-align:center;margin:24px 0;">
        <a href="${appUrl}/houses" style="background-color:#16a34a;color:#ffffff;padding:12px 24px;border-radius:6px;text-decoration:none;font-weight:600;font-size:14px;display:inline-block;">
          View in Dashboard
        </a>
      </div>

      <p style="color:#9ca3af;font-size:12px;line-height:18px;margin-top:24px;text-align:center;">
        This is an automated message from your Rental Management System.
      </p>
    </div>
  </body>
</html>`;
}

function getNotificationConfig(
  type: NotificationType,
  data: {
    houseNumber: string;
    balanceRemaining: number;
    deadlineDay: number;
    promiseDate?: string;
  }
) {
  const balance = data.balanceRemaining.toLocaleString();

  switch (type) {
    case 'REMINDER':
      return {
        title: '📅 Rent Due Today',
        message: `This is a friendly reminder that rent for House ${data.houseNumber} is due today (Day ${data.deadlineDay}). The remaining balance is RWF ${balance}.`,
      };
    case 'OVERDUE':
      return {
        title: '⚠️ Payment Overdue',
        message: `Rent for House ${data.houseNumber} was due on Day ${data.deadlineDay} and has not been paid in full yet. The remaining balance is RWF ${balance}.`,
      };
    case 'FINAL_OVERDUE':
      return {
        title: '🚨 Final Overdue Notice',
        message: `This is a final notice. Rent for House ${data.houseNumber} is significantly overdue. Please settle the remaining balance of RWF ${balance} as soon as possible.`,
      };
    case 'PROMISE_BROKEN':
      return {
        title: '❗ Payment Promise Not Kept',
        message: `The tenant of House ${data.houseNumber} promised to pay the remaining balance by ${data.promiseDate}, but the payment has not been received. Remaining balance: RWF ${balance}.`,
      };
  }
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}