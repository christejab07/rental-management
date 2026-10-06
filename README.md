# Rental Manager

A private property management system for landlords to track houses, tenants, and rent payments.

## Features

- **Authentication** — Login-based access with role-based permissions (Super Admin, Admin)
- **House Management** — Add, edit, delete, and view rental properties
- **Multi-Landlord Support** — Each admin only sees and manages their own houses
- **Payment Tracking** — Register payments with support for:
  - Full and partial payments
  - MomoPay and Cash methods
  - Promise dates for partial payments
  - Automatic balance calculation
- **Dashboard** — Overview of total houses, expected rent, collected amount, and remaining balance
- **Automated Email Notifications** — Sent daily via cron job:
  - Rent due reminders (on deadline day)
  - Overdue notice (3 days after deadline)
  - Final overdue notice (1 week after deadline)
  - Promise-broken alerts (1 day after a promise date)
- **Payment History** — Full audit trail per house, plus a global payments page
- **Notification History** — See every email sent, with date, house, and type

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Framework | Next.js 15 (App Router) |
| Language | TypeScript |
| Database | MongoDB |
| Styling | Tailwind CSS |
| Email | Brevo (REST API) |
| Cron | Vercel Cron Jobs |
| Hosting | Vercel |

## User Roles

| Role | Capabilities |
|------|--------------|
| **Super Admin** | Full access + create/manage admin users |
| **Admin** | Full access to their own houses and payments. Cannot manage users. |

Each admin (including the Super Admin) only sees houses they personally created. There is no cross-admin visibility.

## Getting Started

### Prerequisites

- Node.js 18 or higher
- npm or yarn
- MongoDB (local via Compass, or MongoDB Atlas)
- A Brevo account (free tier is enough) — https://www.brevo.com

### 1. Clone the repository

```bash
git clone https://github.com/christejab07/rental-management.git
cd rental-management
```

### 2. Install dependencies

```bash
npm install
```

### 3. Set up environment variables

Create a `.env.local` file in the project root:

```env
# Database
MONGODB_URI=mongodb://localhost:27017/rental_system

# Auth
JWT_SECRET=your-long-random-jwt-secret

# App
NEXT_PUBLIC_APP_URL=http://localhost:3000

# Cron
CRON_SECRET=your-long-random-cron-secret

# Email (Brevo)
BREVO_API_KEY=xkeysib-your-brevo-api-key
EMAIL_FROM_NAME=Rental Manager
EMAIL_FROM_ADDRESS=your-verified-sender@gmail.com
```

#### Notes

Generate `JWT_SECRET` and `CRON_SECRET` with:

```bash
python3 -c "import secrets; print(secrets.token_urlsafe(32))"
```

`BREVO_API_KEY`: Sign up at [Brevo](https://www.brevo.com), then go to **SMTP & API** > **API Keys** > **Create a new API key**.

`EMAIL_FROM_ADDRESS` must be a verified sender in Brevo. Go to **Senders, Domains & Dedicated IPs** > **Senders**.

### 4. Set up MongoDB indexes

Open VS Code with the MongoDB extension, connect to `mongodb://localhost:27017`, and run the following in a MongoDB playground:

```javascript
use('rental_system');

// Users
db.users.createIndex({ "email": 1 }, { unique: true });
db.users.createIndex({ "role": 1 });

// Houses
db.houses.createIndex({ "ownerId": 1 });
db.houses.createIndex({ "ownerId": 1, "houseNumber": 1 }, { unique: true });
db.houses.createIndex({ "paymentDeadlineDay": 1 });

// Payments
db.payments.createIndex({ "houseId": 1, "monthPaidFor": 1 });
db.payments.createIndex({ "paymentDate": -1 });
db.payments.createIndex({ "promiseDate": 1 });

// Notifications
db.notifications.createIndex({ "houseId": 1, "type": 1, "monthConcerned": 1 });
db.notifications.createIndex({ "sentDate": -1 });
```

### 5. Run the development server

```bash
npm run dev
```

Open [http://localhost:3000/setup](http://localhost:3000/setup) to create the first Super Admin account.

#### First-time setup

1. Go to [`/setup`](http://localhost:3000/setup). This page only works when no users exist.
2. Create the Super Admin account.
3. Log in at [`/login`](http://localhost:3000/login).
4. Start adding houses from the Houses page.

## Testing notifications locally

Run the cron endpoint with:

```bash
curl -H "Authorization: Bearer YOUR_CRON_SECRET" http://localhost:3000/api/cron/check-deadlines
```

To test the same house and month again, clear the notification log first:

```javascript
// In MongoDB Playground
use('rental_system');
db.notifications.deleteMany({});
```

## Security Notes

- Passwords are hashed with bcrypt.
- Sessions use HTTP-only JWT cookies.
- All write actions verify the logged-in user's role.
- Every house query is scoped to the current user's `ownerId`.
- The cron endpoint requires a Bearer secret.
- The `/setup` page only works when the database has zero users.

## Roadmap / Possible Extensions

- Multi-currency support
- SMS notifications via MomoPay/Africa's Talking
- Tenant move-in/move-out history
- Export reports to PDF/Excel
- Two-factor authentication for Super Admin

## License

Private project. All rights reserved.

## Author

Built by [Christelle](https://github.com/christejab07).
