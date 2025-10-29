'use client';

import dynamic from 'next/dynamic';
import { useMemo, type ComponentType } from 'react';
import type { Layout, PlotData } from 'plotly.js-dist-min';
import type { PlotParams } from 'react-plotly.js';
import type { ForecastPoint } from '@/lib/types';
import { formatTimestamp } from '@/lib/formats';

const Plot = dynamic(() => import('react-plotly.js'), { ssr: false }) as unknown as ComponentType<PlotParams>;

type ForecastBandsProps = {
  data: ForecastPoint[];
  issuedAt: string;
  modelVersion: string;
  horizonHours: number;
};

export function ForecastBands({ data, issuedAt, modelVersion, horizonHours }: ForecastBandsProps) {
  const { traces, layout } = useMemo(() => {
    const timestamps = data.map((point) => point.t);
    const trace95Low: PlotData = {
      x: timestamps,
      y: data.map((point) => point.lo95),
      mode: 'lines',
      line: { color: 'rgba(56, 189, 248, 0.15)' },
      name: '95% interval',
      hoverinfo: 'skip',
    };

    const trace95High: PlotData = {
      x: timestamps,
      y: data.map((point) => point.hi95),
      mode: 'lines',
      line: { color: 'rgba(56, 189, 248, 0.15)' },
      fill: 'tonexty',
      fillcolor: 'rgba(56, 189, 248, 0.15)',
      name: '95% interval',
      hoverinfo: 'skip',
    };

    const trace80Low: PlotData = {
      x: timestamps,
      y: data.map((point) => point.lo80),
      mode: 'lines',
      line: { color: 'rgba(37, 99, 235, 0.2)' },
      name: '80% interval',
      hoverinfo: 'skip',
    };

    const trace80High: PlotData = {
      x: timestamps,
      y: data.map((point) => point.hi80),
      mode: 'lines',
      line: { color: 'rgba(37, 99, 235, 0.2)' },
      fill: 'tonexty',
      fillcolor: 'rgba(37, 99, 235, 0.2)',
      name: '80% interval',
      hoverinfo: 'skip',
    };

    const meanTrace: PlotData = {
      x: timestamps,
      y: data.map((point) => point.mean),
      mode: 'lines',
      line: { color: '#0f172a', width: 2 },
      name: 'Mean load',
      hovertemplate:
        '<b>%{x|%Y-%m-%d %H:%M}</b><br>' +
        'Mean: %{y:.1f} MW<br>' +
        `Lo80: %{customdata[0]:.1f} MW<br>` +
        `Hi80: %{customdata[1]:.1f} MW<br>` +
        `Lo95: %{customdata[2]:.1f} MW<br>` +
        `Hi95: %{customdata[3]:.1f} MW<br>` +
        `<extra>Model ${modelVersion}</extra>`,
      customdata: data.map((point) => [point.lo80, point.hi80, point.lo95, point.hi95]),
    };

    const layout: Partial<Layout> = {
      margin: { l: 48, r: 12, t: 32, b: 40 },
      paper_bgcolor: 'white',
      plot_bgcolor: 'white',
      hovermode: 'x unified',
      font: { family: 'Inter, system-ui, sans-serif', color: '#0f172a' },
      legend: { orientation: 'h', y: -0.2, x: 0 },
      xaxis: {
        type: 'date',
        gridcolor: '#e2e8f0',
        tickformat: '%a %H:%M',
      },
      yaxis: {
        gridcolor: '#e2e8f0',
        tickfont: { family: 'Tabular-nums, Inter, system-ui, sans-serif' },
        zeroline: false,
      },
      modebar: { remove: ['zoom2d', 'select2d', 'lasso2d', 'autoscale'] },
      title: { text: `${horizonHours}h Forecast • Issued ${formatTimestamp(issuedAt)}`, x: 0, font: { size: 14 } },
      autosize: true,
    };

    return { traces: [trace95Low, trace95High, trace80Low, trace80High, meanTrace], layout };
  }, [data, issuedAt, modelVersion]);

  return (
    <div className="w-full">
      <Plot
        data={traces}
        layout={layout}
        useResizeHandler
        style={{ width: '100%', height: '100%' }}
        config={{ displaylogo: false, responsive: true }}
      />
    </div>
  );
}

export default ForecastBands;
