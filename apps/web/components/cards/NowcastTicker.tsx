'use client';

import { useEffect, useRef, useState } from 'react';
import { subscribeNowcast } from '@/lib/sockets';
import { formatCompactNumber } from '@/lib/formats';

interface NowcastTickerProps {
  districtId: number;
  initialValue: number;
}

export function NowcastTicker({ districtId, initialValue }: NowcastTickerProps) {
  const [value, setValue] = useState(initialValue);
  const frame = useRef<number | null>(null);

  useEffect(() => {
    const subscription = subscribeNowcast(districtId, (message) => {
      if (frame.current !== null) {
        cancelAnimationFrame(frame.current);
        frame.current = null;
      }
      frame.current = requestAnimationFrame(() => {
        setValue(Math.round(message.observed_mw));
        frame.current = null;
      });
    });

    return () => {
      if (frame.current !== null) {
        cancelAnimationFrame(frame.current);
        frame.current = null;
      }
      subscription.close();
    };
  }, [districtId]);

  return <span>{formatCompactNumber(value)}</span>;
}

export default NowcastTicker;
