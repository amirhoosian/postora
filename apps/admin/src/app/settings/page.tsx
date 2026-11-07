'use client';

import React from 'react';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { useDirection } from '../../context/DirectionContext';
import { Settings } from 'lucide-react';

export default function SettingsShellPage() {
  const { locale } = useDirection();
  const isFa = locale === 'fa';

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
          {isFa ? 'تنظیمات سیستم' : 'Platform Settings'}
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
          {isFa
            ? 'پیکربندی پارامترهای عملیاتی ربات، محدودیت‌های نرخ و وب‌هوک'
            : 'Operational bot configuration, rate limits, and webhook settings shell'}
        </p>
      </div>

      <Card>
        <div className="flex flex-col items-center justify-center py-12 text-center space-y-3">
          <div className="w-12 h-12 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-400">
            <Settings className="w-6 h-6" />
          </div>
          <h2 className="text-base font-semibold text-slate-800 dark:text-slate-200">
            {isFa ? 'پوسته تنظیمات' : 'System Configuration Shell'}
          </h2>
          <p className="text-sm text-slate-500 max-w-md">
            {isFa
              ? 'این بخش پارامترهای متغیرهای محیطی و تنظیمات فعال سیستم را نمایش و مدیریت خواهد داد.'
              : 'Runtime environment parameters and configuration management shell.'}
          </p>
          <Badge variant="neutral">{isFa ? 'پوسته آماده' : 'Shell Ready'}</Badge>
        </div>
      </Card>
    </div>
  );
}
