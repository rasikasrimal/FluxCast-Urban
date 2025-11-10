import Link from 'next/link';
import type { Route } from 'next';
import { ReactNode } from 'react';

type NavItem = {
  href: Route;
  label: string;
};

const navItems: NavItem[] = [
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
      className="min-h-screen bg-black text-white"
    >
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:rounded focus:bg-white focus:px-3 focus:py-2 focus:text-black focus:ring-2 focus:ring-[#38BDF8]"
      >
        Skip to content
      </a>
      <header className="border-b border-white/10 bg-black/90 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4">
          <div className="text-lg font-semibold tracking-tight text-white">FluxCast Urban</div>
          <nav aria-label="Main navigation">
            <ul className="flex items-center gap-4 text-sm font-medium text-white">
              {navItems.map((item) => (
                <li key={item.href}>
                  <Link
                    className="rounded-full px-3 py-2 transition-colors duration-300 hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#38BDF8]"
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
      <footer className="border-t border-white/10 bg-black/90 backdrop-blur">
        <div className="mx-auto flex max-w-7xl flex-col gap-2 px-6 py-4 text-xs uppercase tracking-[0.2em] text-white sm:flex-row sm:items-center sm:justify-between">
          <span>© {currentYear} FluxCast Urban</span>
          <span>Realtime Energy Intelligence</span>
          <span>GeoBoundaries (CC BY 4.0)</span>
        </div>
      </footer>
    </div>
  );
}

export default AppShell;
