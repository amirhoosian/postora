'use client';

import React, { useEffect, useState } from 'react';
import { Card } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { useDirection } from '../context/DirectionContext';
import { apiClient } from '../lib/api-client';
import { HealthResponse } from '@postora/contracts';
import { Server, Activity, ShieldCheck, Box } from 'lucide-react';

export default function AdminOverviewPage() {
  const { locale } = useDirection();
  const isFa = locale === 'fa';
  const [health, setHealth] = useState<HealthResponse | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;
    apiClient
      .getHealth()
      .then(res => {
        if (mounted) {
          setHealth(res);
          setLoading(false);
        }
      })
      .catch(() => {
        if (mounted) {
          setHealth(null);
          setLoading(false);
        }
      });

    return () => {
      mounted = false;
    };
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
          {isFa ? 'پیشخوان مدیریت پستورا' : 'Postora Administration Plane'}
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
          {isFa
            ? 'زیرساخت مدیریتی پلتفرم تلگرام-محور Postora (نسخه مهندسی پایه)'
            : 'Telegram-first content platform operational control plane (Engineering Foundation)'}
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <Card>
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-slate-500 dark:text-slate-400">
              {isFa ? 'وضعیت هسته API' : 'Core API Status'}
            </span>
            <Activity className="w-4 h-4 text-slate-400" />
          </div>
          <div className="mt-4 flex items-center gap-2">
            {loading ? (
              <Badge variant="neutral">{isFa ? 'در حال بررسی...' : 'Checking...'}</Badge>
            ) : health?.status === 'ok' ? (
              <Badge variant="success">{isFa ? 'آنلاین' : 'Online'}</Badge>
            ) : (
              <Badge variant="warning">
                {isFa ? 'در انتظار اتصال API' : 'Awaiting API Connection'}
              </Badge>
            )}
            <span className="text-xs text-slate-500 font-mono">
              {health ? `uptime: ${health.uptime}s` : 'localhost:4000'}
            </span>
          </div>
        </Card>

        <Card>
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-slate-500 dark:text-slate-400">
              {isFa ? 'پایگاه داده و ردیس' : 'Database & Cache'}
            </span>
            <Server className="w-4 h-4 text-slate-400" />
          </div>
          <div className="mt-4 flex items-center gap-2">
            <Badge variant="neutral">PostgreSQL 16 & Redis 7</Badge>
            <span className="text-xs text-slate-500">Prisma ORM</span>
          </div>
        </Card>

        <Card>
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-slate-500 dark:text-slate-400">
              {isFa ? 'معماری و امنیت' : 'Architecture & Security'}
            </span>
            <ShieldCheck className="w-4 h-4 text-slate-400" />
          </div>
          <div className="mt-4 flex items-center gap-2">
            <Badge variant="success">Strict TS & Zod</Badge>
            <span className="text-xs text-slate-500">Node.js 24 LTS</span>
          </div>
        </Card>
      </div>

      <Card>
        <div className="flex items-center gap-3 mb-4">
          <Box className="w-5 h-5 text-sky-600" />
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            {isFa ? 'ماژول‌های معماری پایه' : 'Platform Foundation Modules'}
          </h2>
        </div>
        <div className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
          <div className="py-3 flex items-center justify-between">
            <div>
              <p className="font-medium text-slate-800 dark:text-slate-200">
                {isFa ? 'اتصال ربات تلگرام (grammY)' : 'Telegram Bot API (grammY)'}
              </p>
              <p className="text-xs text-slate-500">
                {isFa
                  ? 'جداسازی لایه وب‌هوک و پولینگ، مرزبندی دقیق پیام‌ها'
                  : 'Isolated webhook & polling boundary with error isolation'}
              </p>
            </div>
            <Badge variant="neutral">{isFa ? 'پایه آماده' : 'Foundation Ready'}</Badge>
          </div>
          <div className="py-3 flex items-center justify-between">
            <div>
              <p className="font-medium text-slate-800 dark:text-slate-200">
                {isFa ? 'موتور پردازش تصویر و تایپوگرافی' : 'Image Processing & Typography'}
              </p>
              <p className="text-xs text-slate-500">
                {isFa
                  ? 'پشتیبانی از رندر وکتور SVG، تایپوگرافی فارسی وزیرمتن و فونت‌های انگلیسی'
                  : 'Sharp & SVG rendering with Persian (Vazirmatn) & English typography'}
              </p>
            </div>
            <Badge variant="neutral">{isFa ? 'پایه آماده' : 'Foundation Ready'}</Badge>
          </div>
          <div className="py-3 flex items-center justify-between">
            <div>
              <p className="font-medium text-slate-800 dark:text-slate-200">
                {isFa ? 'قراردادها و اعتبارسنجی مشترک' : 'Shared Contracts & Validation'}
              </p>
              <p className="text-xs text-slate-500">
                {isFa
                  ? 'تعریف اسکیماهای Zod بین فرانت‌اند و بک‌اند در packages/contracts'
                  : 'Cross-workspace TypeScript & Zod schemas in packages/contracts'}
              </p>
            </div>
            <Badge variant="neutral">{isFa ? 'پایه آماده' : 'Foundation Ready'}</Badge>
          </div>
        </div>
      </Card>
    </div>
  );
}
