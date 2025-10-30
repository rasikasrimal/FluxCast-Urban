import { useId, type ReactNode } from 'react';
import clsx from 'clsx';

function clampPercent(value: number): number {
  if (Number.isNaN(value) || !Number.isFinite(value)) {
    return 0;
  }
  return Math.max(0, Math.min(100, value));
}

type LinearMicroBarProps = {
  percent: number;
  ariaLabel: string;
  tooltip: string;
  className?: string;
  trackClassName?: string;
  gradientClassName?: string;
  marker?: ReactNode;
};

export function LinearMicroBar({
  percent,
  ariaLabel,
  tooltip,
  className,
  trackClassName,
  gradientClassName,
  marker,
}: LinearMicroBarProps) {
  const clamped = clampPercent(percent);
  const tooltipId = useId();

  return (
    <div className={clsx('w-full', className)}>
      <div
        tabIndex={0}
        aria-label={ariaLabel}
        aria-describedby={tooltipId}
        className="group relative block w-full focus-visible:outline-none"
      >
        <div
          className={clsx(
            'h-1.5 w-full rounded-full bg-white/12',
            trackClassName,
          )}
          aria-hidden="true"
        >
          <div
            className={clsx(
              'relative h-full rounded-full bg-gradient-to-r from-sky-400/25 to-sky-500/35 opacity-80 transition-[width,opacity] duration-500 ease-out group-hover:from-sky-400/60 group-hover:to-sky-500/80 group-hover:opacity-100 group-focus-visible:from-sky-400/60 group-focus-visible:to-sky-500/80 group-focus-visible:opacity-100',
              gradientClassName,
            )}
            style={{ width: `${clamped}%` }}
          >
            {marker ? (
              <span className="pointer-events-none absolute right-0 top-1/2 -translate-y-1/2 translate-x-1/2">
                {marker}
              </span>
            ) : null}
          </div>
        </div>
        <div
          role="tooltip"
          id={tooltipId}
          className="pointer-events-none absolute left-1/2 top-full z-10 hidden -translate-x-1/2 translate-y-2 whitespace-nowrap rounded-md bg-black/90 px-2 py-1 text-[11px] font-medium text-white shadow-lg group-hover:flex group-focus-visible:flex"
        >
          {tooltip}
        </div>
      </div>
    </div>
  );
}

type DivergingMicroBarProps = {
  percent: number;
  direction: 'positive' | 'negative' | 'neutral';
  ariaLabel: string;
  tooltip: string;
  className?: string;
  trackClassName?: string;
  positiveClassName?: string;
  negativeClassName?: string;
  neutralClassName?: string;
};

export function DivergingMicroBar({
  percent,
  direction,
  ariaLabel,
  tooltip,
  className,
  trackClassName,
  positiveClassName,
  negativeClassName,
  neutralClassName,
}: DivergingMicroBarProps) {
  const clamped = clampPercent(percent) / 100;
  const positiveScale = direction === 'positive' ? clamped : 0;
  const negativeScale = direction === 'negative' ? clamped : 0;
  const tooltipId = useId();

  return (
    <div className={clsx('w-full', className)}>
      <div
        tabIndex={0}
        aria-label={ariaLabel}
        aria-describedby={tooltipId}
        className="group relative block w-full focus-visible:outline-none"
      >
        <div
          className={clsx(
            'relative h-1.5 w-full rounded-full bg-white/12',
            trackClassName,
            direction === 'neutral' ? neutralClassName : undefined,
          )}
          aria-hidden="true"
        >
          <span className="pointer-events-none absolute left-1/2 top-0 h-full w-px -translate-x-1/2 bg-white/40" />
          <div
            className={clsx(
              'absolute left-1/2 top-0 h-full w-1/2 origin-left rounded-r-full bg-gradient-to-r from-amber-400/35 to-rose-500/45 opacity-80 transition-transform duration-500 ease-out group-hover:from-amber-400/75 group-hover:to-rose-500/90 group-hover:opacity-100 group-focus-visible:from-amber-400/75 group-focus-visible:to-rose-500/90 group-focus-visible:opacity-100',
              positiveClassName,
              positiveScale === 0 ? 'opacity-0' : undefined,
            )}
            style={{ transform: `scaleX(${positiveScale})` }}
          />
          <div
            className={clsx(
              'absolute right-1/2 top-0 h-full w-1/2 origin-right rounded-l-full bg-gradient-to-l from-teal-400/35 to-sky-500/45 opacity-80 transition-transform duration-500 ease-out group-hover:from-teal-400/75 group-hover:to-sky-500/90 group-hover:opacity-100 group-focus-visible:from-teal-400/75 group-focus-visible:to-sky-500/90 group-focus-visible:opacity-100',
              negativeClassName,
              negativeScale === 0 ? 'opacity-0' : undefined,
            )}
            style={{ transform: `scaleX(${negativeScale})` }}
          />
        </div>
        <div
          role="tooltip"
          id={tooltipId}
          className="pointer-events-none absolute left-1/2 top-full z-10 hidden -translate-x-1/2 translate-y-2 whitespace-nowrap rounded-md bg-black/90 px-2 py-1 text-[11px] font-medium text-white shadow-lg group-hover:flex group-focus-visible:flex"
        >
          {tooltip}
        </div>
      </div>
    </div>
  );
}
