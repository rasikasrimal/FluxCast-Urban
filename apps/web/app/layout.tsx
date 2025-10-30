import '../styles/globals.css';
import 'mapbox-gl/dist/mapbox-gl.css';
import type { ReactNode } from 'react';
import { Inter } from 'next/font/google';

const inter = Inter({ subsets: ['latin'], variable: '--font-inter', display: 'swap' });

export const metadata = {
  title: 'FluxCast Urban',
  description: 'Energy demand analytics dashboard',
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" data-scroll-behavior="smooth" className={inter.variable}>
      <body className="min-h-screen bg-transparent text-slate-900 transition-colors duration-300">{children}</body>
    </html>
  );
}

