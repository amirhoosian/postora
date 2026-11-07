import type { Metadata } from 'next';
import './globals.css';
import { DirectionProvider } from '../context/DirectionContext';
import { ThemeProvider } from '../context/ThemeContext';
import { AdminShell } from '../components/layout/AdminShell';

export const metadata: Metadata = {
  title: 'Postora Admin Console',
  description: 'Administration and operational control plane for Postora',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fa" dir="rtl" suppressHydrationWarning>
      <body>
        <ThemeProvider>
          <DirectionProvider>
            <AdminShell>{children}</AdminShell>
          </DirectionProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
