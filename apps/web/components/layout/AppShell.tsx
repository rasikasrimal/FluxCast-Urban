import Link from 'next/link';
import { ReactNode } from 'react';

const navItems = [
  { href: '/', label: 'Overview' },
  { href: '/districts', label: 'Districts' },
  { href: '/scenarios', label: 'Scenarios' },
  { href: '/models', label: 'Models' },
];

type AppShellProps = {
  children: ReactNode;
};

export function AppShell({ children }: AppShellProps) {
  const currentYear = 2024;

  return (
    <div
      suppressHydrationWarning
      className="min-h-screen bg-slate-50 text-slate-900 transition-colors duration-300 dark:bg-slate-950 dark:text-slate-100"
    >
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:rounded focus:bg-white focus:px-3 focus:py-2 focus:ring-2 focus:ring-sky-500 dark:focus:bg-slate-900"
      >
        Skip to content
      </a>
      <header className="border-b border-slate-200/80 bg-white/80 backdrop-blur transition-colors duration-300 dark:border-slate-800/70 dark:bg-slate-900/80">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4">
          <div className="text-lg font-semibold tracking-tight text-slate-900 dark:text-slate-100">FluxCast Urban</div>
          <nav aria-label="Main navigation">
            <ul className="flex items-center gap-4 text-sm font-medium">
              {navItems.map((item) => (
                <li key={item.href}>
                  <Link
                    className="rounded-full px-3 py-2 text-slate-600 transition-colors duration-300 hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 dark:text-slate-300 dark:hover:bg-slate-800/80 dark:hover:text-slate-50"
                    href={item.href}
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </div>
      </header>
      <main id="main-content" className="mx-auto flex max-w-7xl flex-1 flex-col gap-8 px-6 py-8">
        {children}
      </main>
      <footer className="border-t border-slate-200/80 bg-white/80 backdrop-blur transition-colors duration-300 dark:border-slate-800/70 dark:bg-slate-900/80">
        <div className="mx-auto flex max-w-7xl flex-col gap-2 px-6 py-4 text-xs uppercase tracking-[0.2em] text-slate-600 transition-colors duration-300 dark:text-slate-300 sm:flex-row sm:items-center sm:justify-between">
          <span>© {currentYear} FluxCast Urban</span>
          <span>Realtime Energy Intelligence</span>
          <span>GeoBoundaries (CC BY 4.0)</span>
        </div>
      </footer>
    </div>
  );
}

export default AppShell;
