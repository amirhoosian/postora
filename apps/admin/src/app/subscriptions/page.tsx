'use client';

import React from 'react';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { useDirection } from '../../context/DirectionContext';
import { CreditCard } from 'lucide-react';

export default function SubscriptionsShellPage() {
  const { locale } = useDirection();
  const isFa = locale === 'fa';

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
          {isFa ? 'مدیریت اشتراک‌ها و پلن‌ها' : 'Subscription & Plan Management'}
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
          {isFa
            ? 'پوسته پیکربندی پلن‌های رایگان و پریمیوم و پایش دوره‌ها'
            : 'Plan tier configuration and subscription status shell'}
        </p>
      </div>

      <Card>
        <div className="flex flex-col items-center justify-center py-12 text-center space-y-3">
          <div className="w-12 h-12 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-400">
            <CreditCard className="w-6 h-6" />
          </div>
          <h2 className="text-base font-semibold text-slate-800 dark:text-slate-200">
            {isFa ? 'پوسته مدیریت اشتراک‌ها' : 'Subscription Control Shell'}
          </h2>
          <p className="text-sm text-slate-500 max-w-md">
            {isFa
              ? 'این بخش در فاز مالی پس از اتصال درگاه پرداخت و تعریف پلن‌های Prisma فعال خواهد شد.'
              : 'This interface shell will connect to billing gateways and Prisma subscription models.'}
          </p>
          <Badge variant="neutral">{isFa ? 'طراحی شده بر اساس اسکیما' : 'Schema Bound'}</Badge>
        </div>
      </Card>
    </div>
  );
}
