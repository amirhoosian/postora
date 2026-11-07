'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { LayoutDashboard, Users, CreditCard, FileCode2, ScrollText, Settings } from 'lucide-react';
import { useDirection } from '../../context/DirectionContext';

export function Sidebar() {
  const pathname = usePathname();
  const { locale } = useDirection();
  const isFa = locale === 'fa';

  const navItems = [
    {
      href: '/',
      label: isFa ? 'نمای کلی' : 'Overview',
      icon: LayoutDashboard,
    },
    {
      href: '/users',
      label: isFa ? 'کاربران' : 'Users',
      icon: Users,
    },
    {
      href: '/subscriptions',
      label: isFa ? 'اشتراک‌ها' : 'Subscriptions',
      icon: CreditCard,
    },
    {
      href: '/templates',
      label: isFa ? 'قالب‌های پیام' : 'Templates',
      icon: FileCode2,
    },
    {
      href: '/logs',
      label: isFa ? 'گزارش‌های سیستم' : 'Audit Logs',
      icon: ScrollText,
    },
    {
      href: '/settings',
      label: isFa ? 'تنظیمات' : 'Settings',
      icon: Settings,
    },
  ];

  return (
    <aside className="w-64 border-e border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex flex-col shrink-0 min-h-[calc(100vh-4rem)]">
      <nav className="p-4 space-y-1">
        {navItems.map(item => {
          const Icon = item.icon;
          const isActive = pathname === item.href;

          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                isActive
                  ? 'bg-sky-50 text-sky-700 dark:bg-sky-950/60 dark:text-sky-300 font-semibold'
                  : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-slate-100'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>
    </aside>
  );
}
