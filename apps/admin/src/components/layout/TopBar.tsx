'use client';

import React from 'react';
import { Sun, Moon, Languages } from 'lucide-react';
import { useDirection } from '../../context/DirectionContext';
import { useTheme } from '../../context/ThemeContext';
import { Button } from '../ui/Button';

export function TopBar() {
  const { locale, toggleLocale } = useDirection();
  const { theme, toggleTheme } = useTheme();

  return (
    <header className="h-16 border-b border-slate-200 dark:border-slate-800 bg-white/80 dark:bg-slate-900/80 backdrop-blur sticky top-0 z-20 px-6 flex items-center justify-between">
      <div className="flex items-center gap-3">
        <div className="w-8 h-8 rounded-lg bg-sky-600 flex items-center justify-center font-bold text-white text-lg">
          P
        </div>
        <span className="font-semibold text-slate-900 dark:text-slate-100 text-base">
          {locale === 'fa' ? 'مدیریت پستورا' : 'Postora Admin'}
        </span>
        <span className="text-xs px-2 py-0.5 rounded bg-sky-100 text-sky-800 dark:bg-sky-950 dark:text-sky-300 font-mono">
          v0.1.0-alpha
        </span>
      </div>

      <div className="flex items-center gap-2">
        <Button
          variant="outline"
          size="sm"
          onClick={toggleLocale}
          title={locale === 'fa' ? 'Switch to English' : 'تغییر به فارسی'}
        >
          <Languages className="w-4 h-4" />
          <span>{locale === 'fa' ? 'English' : 'فارسی'}</span>
        </Button>

        <Button
          variant="outline"
          size="sm"
          onClick={toggleTheme}
          title={theme === 'dark' ? 'Light Mode' : 'Dark Mode'}
        >
          {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
        </Button>
      </div>
    </header>
  );
}
