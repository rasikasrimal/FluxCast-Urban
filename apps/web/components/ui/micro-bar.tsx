import { useId, type ReactNode } from 'react';
import clsx from 'clsx';

function clampPercent(value: number | null | undefined): number {
  if (value === null || value === undefined) return 0;
  if (Number.isNaN(value) || !Number.isFinite(value)) {
    return 0;
  }
  return Math.max(0, Math.min(100, value));
}

type BaseMicroBarProps = {
  tooltip: string;
  ariaLabel?: string;
  className?: string;
  trackClassName?: string;
};

type LinearMicroBarProps = BaseMicroBarProps & {
  percent: number | null | undefined;
  marker?: ReactNode;
  barClassName?: string;
};

export function LinearMicroBar({
  percent,
  tooltip,
  ariaLabel,
  className,
  trackClassName,
  barClassName,
  marker,
}: LinearMicroBarProps) {
  const clamped = clampPercent(percent);
  const tooltipId = useId();
  const hasValue = percent !== null && percent !== undefined && Number.isFinite(percent);

  if (!hasValue) {
    return null;
  }

  return (
    <div className={clsx('w-full', className)}>
      <div
        tabIndex={0}
        aria-label={ariaLabel}
        aria-describedby={tooltipId}
        className="group relative block w-full focus-visible:outline-none"
      >
        <div
          className={clsx('h-1 w-full rounded-full bg-white/15', trackClassName)}
          aria-hidden="true"
        >
          <div
            className={clsx(
              'relative h-full rounded-full bg-white transition-[width] ease-out',
              clamped === 0 ? 'opacity-0' : 'opacity-100',
              barClassName,
            )}
            style={{
              width: clamped === 0 ? '0%' : `max(${clamped}%, 2px)`,
              transitionDuration: '250ms',
            }}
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

type DivergingMicroBarProps = BaseMicroBarProps & {
  percent: number | null | undefined;
  direction: 'positive' | 'negative' | 'neutral';
  positiveClassName?: string;
  negativeClassName?: string;
  neutralBarClassName?: string;
};

export function DivergingMicroBar({
  percent,
  direction,
  tooltip,
  ariaLabel,
  className,
  trackClassName,
  positiveClassName,
  negativeClassName,
  neutralBarClassName,
}: DivergingMicroBarProps) {
  const tooltipId = useId();
  const hasValue = percent !== null && percent !== undefined && Number.isFinite(percent);
  const clamped = clampPercent(percent);
  const positiveWidth = direction === 'positive' ? clamped : 0;
  const negativeWidth = direction === 'negative' ? clamped : 0;

  if (!hasValue) {
    return null;
  }

  return (
    <div className={clsx('w-full', className)}>
      <div
        tabIndex={0}
        aria-label={ariaLabel}
        aria-describedby={tooltipId}
        className="group relative block w-full focus-visible:outline-none"
      >
        <div
          className={clsx('relative h-1 w-full rounded-full bg-white/15', trackClassName)}
          aria-hidden="true"
        >
          <span className="pointer-events-none absolute left-1/2 top-0 h-full w-px -translate-x-1/2 bg-white/30" />
          <div
            className={clsx(
              'absolute left-1/2 top-0 h-full origin-left rounded-r-full bg-white transition-[width] ease-out',
              positiveWidth === 0 ? 'opacity-0' : 'opacity-100',
              positiveClassName,
            )}
            style={{
              width: positiveWidth === 0 ? '0%' : `max(${positiveWidth}%, 2px)`,
              transitionDuration: '250ms',
            }}
          />
          <div
            className={clsx(
              'absolute right-1/2 top-0 h-full origin-right rounded-l-full bg-white transition-[width] ease-out',
              negativeWidth === 0 ? 'opacity-0' : 'opacity-100',
              negativeClassName,
            )}
            style={{
              width: negativeWidth === 0 ? '0%' : `max(${negativeWidth}%, 2px)`,
              transitionDuration: '250ms',
            }}
          />
          {direction === 'neutral' && clamped > 0 ? (
            <div
              className={clsx(
                'absolute left-1/2 top-0 h-full origin-left -translate-x-1/2 rounded-full bg-white transition-[width] ease-out',
                neutralBarClassName,
              )}
              style={{
                width: clamped === 0 ? '0%' : `max(${clamped}%, 2px)`,
                transitionDuration: '250ms',
              }}
            />
          ) : null}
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
