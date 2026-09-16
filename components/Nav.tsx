"use client";

import { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { logoutUser } from '@/app/actions/auth';

export default function Nav({ user }: { user: any }) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();

  const isActive = (path: string) => {
    if (path === '/dashboard') return pathname === '/dashboard';
    return pathname === path || pathname.startsWith(path + '/');
  };

  const desktopLink = (path: string) =>
    `px-3 py-2 rounded-md text-sm font-medium ${
      isActive(path)
        ? 'bg-primary-100 text-primary-900'
        : 'text-gray-700 hover:text-gray-900'
    }`;

  const mobileLink = (path: string) =>
    `block px-3 py-2 rounded-md text-base font-medium ${
      isActive(path)
        ? 'bg-primary-100 text-primary-900'
        : 'text-gray-700 hover:bg-gray-50'
    }`;

  return (
    <header className="bg-white shadow-sm border-b">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          <div className="flex items-center">
            <h1 className="text-xl font-semibold text-gray-900">Rental Manager</h1>
            <nav className="hidden md:flex ml-10 space-x-2 items-baseline">
              <Link href="/dashboard" className={desktopLink('/dashboard')}>
                Dashboard
              </Link>
              <Link href="/houses" className={desktopLink('/houses')}>
                Houses
              </Link>
              <Link href="/payments" className={desktopLink('/payments')}>
                Payments
              </Link>
              <Link
                href="/dashboard/notifications"
                className={desktopLink('/dashboard/notifications')}
              >
                Notifications
              </Link>
              {user?.role === 'super_admin' && (
                <Link
                  href="/dashboard/users"
                  className={desktopLink('/dashboard/users')}
                >
                  Users
                </Link>
              )}
            </nav>
          </div>

          <div className="flex items-center">
            <div className="hidden md:flex items-center space-x-4">
              <span className="text-sm text-gray-600">
                {user?.email}
                {user?.role === 'super_admin' && (
                  <span className="ml-2 px-2 py-1 text-xs bg-purple-100 text-purple-800 rounded-full">
                    Super Admin
                  </span>
                )}
              </span>
              <form action={logoutUser}>
                <button type="submit" className="text-sm text-red-600 hover:text-red-800">
                  Logout
                </button>
              </form>
            </div>

            {/* Mobile menu button */}
            <button
              type="button"
              className="md:hidden inline-flex items-center justify-center p-2 rounded-md text-gray-700 hover:bg-gray-100"
              aria-expanded={open}
              aria-label="Toggle menu"
              onClick={() => setOpen((v) => !v)}
            >
              {open ? (
                <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              ) : (
                <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
                </svg>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile menu panel */}
      {open && (
        <div className="md:hidden">
          <div className="px-2 pt-2 pb-3 space-y-1">
            <Link href="/dashboard" className={mobileLink('/dashboard')}>
              Dashboard
            </Link>
            <Link href="/houses" className={mobileLink('/houses')}>
              Houses
            </Link>
            <Link href="/payments" className={mobileLink('/payments')}>
              Payments
            </Link>
            <Link
              href="/dashboard/notifications"
              className={mobileLink('/dashboard/notifications')}
            >
              Notifications
            </Link>
            {user?.role === 'super_admin' && (
              <Link href="/dashboard/users" className={mobileLink('/dashboard/users')}>
                Users
              </Link>
            )}
          </div>
          <div className="border-t px-4 py-3">
            <div className="text-sm text-gray-600 mb-2">{user?.email}</div>
            <form action={logoutUser}>
              <button type="submit" className="w-full text-left text-sm text-red-600 hover:text-red-800">
                Logout
              </button>
            </form>
          </div>
        </div>
      )}
    </header>
  );
}