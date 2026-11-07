'use client';

import React from 'react';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { useDirection } from '../../context/DirectionContext';
import { FileCode2 } from 'lucide-react';

export default function TemplatesShellPage() {
  const { locale } = useDirection();
  const isFa = locale === 'fa';

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
          {isFa ? 'مدیریت قالب‌های پیش‌فرض' : 'Global Templates Management'}
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
          {isFa
            ? 'پوسته تعریف و ویرایش ساختار پست‌های پیش‌فرض سیستم'
            : 'System post blueprints, formatting presets, and button grid structures'}
        </p>
      </div>

      <Card>
        <div className="flex flex-col items-center justify-center py-12 text-center space-y-3">
          <div className="w-12 h-12 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-400">
            <FileCode2 className="w-6 h-6" />
          </div>
          <h2 className="text-base font-semibold text-slate-800 dark:text-slate-200">
            {isFa ? 'پوسته قالب‌های پیام' : 'Post Template Shell'}
          </h2>
          <p className="text-sm text-slate-500 max-w-md">
            {isFa
              ? 'این بخش در فاز ویرایشگر قالب (Template Builder) پیاده‌سازی خواهد شد.'
              : 'This interface shell will connect to the Template engine in the Template phase.'}
          </p>
          <Badge variant="neutral">{isFa ? 'آماده برای توسعه' : 'Ready for Phase 4'}</Badge>
        </div>
      </Card>
    </div>
  );
}
