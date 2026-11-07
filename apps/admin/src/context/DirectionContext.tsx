'use client';

import React, { createContext, useContext, useEffect, useState } from 'react';

export type Locale = 'fa' | 'en';
export type Direction = 'rtl' | 'ltr';

interface DirectionContextValue {
  locale: Locale;
  direction: Direction;
  isRtl: boolean;
  toggleLocale: () => void;
  setLocale: (locale: Locale) => void;
}

const DirectionContext = createContext<DirectionContextValue | undefined>(undefined);

export function DirectionProvider({ children }: { children: React.ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>('fa');

  const direction: Direction = locale === 'fa' ? 'rtl' : 'ltr';
  const isRtl = direction === 'rtl';

  useEffect(() => {
    const saved = localStorage.getItem('postora_admin_locale') as Locale | null;
    if (saved === 'fa' || saved === 'en') {
      setLocaleState(saved);
    }
  }, []);

  useEffect(() => {
    document.documentElement.setAttribute('dir', direction);
    document.documentElement.setAttribute('lang', locale);
    localStorage.setItem('postora_admin_locale', locale);
  }, [direction, locale]);

  const toggleLocale = () => {
    setLocaleState(prev => (prev === 'fa' ? 'en' : 'fa'));
  };

  const setLocale = (newLocale: Locale) => {
    setLocaleState(newLocale);
  };

  return (
    <DirectionContext.Provider
      value={{
        locale,
        direction,
        isRtl,
        toggleLocale,
        setLocale,
      }}
    >
      {children}
    </DirectionContext.Provider>
  );
}

export function useDirection(): DirectionContextValue {
  const context = useContext(DirectionContext);
  if (!context) {
    throw new Error('useDirection must be used within DirectionProvider');
  }
  return context;
}
