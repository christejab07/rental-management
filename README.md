# Rental Manager

A private property management system for landlords to track houses, tenants, and rent payments.

## Features
- User authentication with roles (Super Admin, Admin, Viewer)
- House management with tenant tracking
- Payment registration (MomoPay & Cash)
- Partial payment support with promise dates
- Automated email notifications for due dates
- Dashboard with payment status overview

## Tech Stack
- Next.js 14 (App Router)
- TypeScript
- MongoDB
- Tailwind CSS

## Getting Started

### Prerequisites
- Node.js 18+
- MongoDB (local or Atlas)
- npm

### Installation

1. Clone the repository
```bash
git clone https://github.com/christejab07/rental-management.git
cd rental-management
```
2. Install dependencies

```bash
npm install
```
3. Create .env.local

```env
MONGODB_URI=mongodb://localhost:27017/rental_system
JWT_SECRET=your-secret-key
NEXT_PUBLIC_APP_URL=http://localhost:3000
CRON_SECRET=your-cron-secret
```
4. Run the development server

```bash
npm run dev
```
Open http://localhost:3000/setup to create the super admin account

#### First Time Setup
1. Go to /setup

2. Create your super admin account

3. Login at /login

4. Start managing houses and payments