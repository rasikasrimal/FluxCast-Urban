'use client';

import { useMemo, useState } from 'react';
import { formatPercent, formatTWh } from '@/lib/formats';
import { useDistrictData } from '@/stores/district-data';
import { LinearMicroBar } from '@/components/ui/micro-bar';

type SortColumn = 'district' | 'iso' | 'energy' | 'share';
type SortDirection = 'asc' | 'desc';

export default function DistrictsExplorer() {
  const { features, isLoading, error, refresh } = useDistrictData();
  const [sortColumn, setSortColumn] = useState<SortColumn>('energy');
  const [sortDirection, setSortDirection] = useState<SortDirection>('desc');

  const { rows, total } = useMemo(() => {
    if (features.length === 0) {
      return { rows: [] as Array<{ iso: string; name: string; energy: number; share: number }>, total: 0 };
    }
    const totalEnergy = features.reduce((sum, feature) => sum + feature.properties.energy_twh, 0);
    const mapped = features.map((feature) => {
      const energy = feature.properties.energy_twh;
      return {
        iso: feature.properties.shapeISO,
        name: feature.properties.shapeName,
        energy,
        share: totalEnergy === 0 ? 0 : (energy / totalEnergy) * 100,
      };
    });
    return { rows: mapped, total: totalEnergy };
  }, [features]);

  const energyRanks = useMemo(() => {
    const map = new Map<string, number>();
    [...rows]
      .sort((a, b) => b.energy - a.energy)
      .forEach((row, index) => {
        map.set(row.iso, index + 1);
      });
    return map;
  }, [rows]);

  const sortedRows = useMemo(() => {
    const mapped = [...rows];
    mapped.sort((a, b) => {
      let comparison = 0;
      if (sortColumn === 'district') {
        comparison = a.name.localeCompare(b.name);
      } else if (sortColumn === 'iso') {
        comparison = a.iso.localeCompare(b.iso);
      } else if (sortColumn === 'energy') {
        comparison = a.energy - b.energy;
      } else {
        comparison = a.share - b.share;
      }
      return sortDirection === 'asc' ? comparison : -comparison;
    });
    return mapped;
  }, [rows, sortColumn, sortDirection]);

  const handleSort = (column: SortColumn) => {
    setSortColumn((currentColumn) => {
      if (currentColumn === column) {
        setSortDirection((currentDirection) => (currentDirection === 'asc' ? 'desc' : 'asc'));
        return currentColumn;
      }
      setSortDirection('desc');
      return column;
    });
  };

  const sortIndicator = (column: SortColumn) => {
    if (sortColumn !== column) return '';
    return sortDirection === 'asc' ? ' ^' : ' v';
  };

  if (error) {
    return (
      <div className="flex flex-col gap-3 rounded-lg border border-rose-200 bg-rose-50 p-4 text-rose-700">
        <div className="text-sm font-medium">Failed to load district data: {error}</div>
        <button
          type="button"
          onClick={refresh}
          className="inline-flex w-fit items-center justify-center rounded-full border border-rose-600 px-4 py-2 text-xs font-medium text-rose-700 transition hover:bg-rose-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500"
        >
          Retry
        </button>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="rounded-lg fc-surface p-4">
        <h2 className="text-lg font-semibold fc-text-primary">District ranking</h2>
        <p className="text-xs fc-text-tertiary">Ordered by estimated annual energy consumption.</p>
        <table className="mt-4 w-full table-fixed border-collapse text-sm">
          <thead>
            <tr className="text-left text-xs uppercase tracking-wide fc-text-secondary">
              <th
                className="w-2/6 pb-2"
                aria-sort={
                  sortColumn === 'district' ? (sortDirection === 'asc' ? 'ascending' : 'descending') : 'none'
                }
              >
                <button
                  type="button"
                  onClick={() => handleSort('district')}
                  className="inline-flex items-center gap-1 uppercase tracking-wide fc-text-secondary"
                >
                  District<span aria-hidden="true">{sortIndicator('district')}</span>
                </button>
              </th>
              <th
                className="w-1/6 pb-2 text-right"
                aria-sort={sortColumn === 'iso' ? (sortDirection === 'asc' ? 'ascending' : 'descending') : 'none'}
              >
                <button
                  type="button"
                  onClick={() => handleSort('iso')}
                  className="inline-flex w-full items-center justify-end gap-1 uppercase tracking-wide fc-text-secondary"
                >
                  ISO<span aria-hidden="true">{sortIndicator('iso')}</span>
                </button>
              </th>
              <th
                className="w-1/3 pb-2 text-right"
                aria-sort={sortColumn === 'energy' ? (sortDirection === 'asc' ? 'ascending' : 'descending') : 'none'}
              >
                <button
                  type="button"
                  onClick={() => handleSort('energy')}
                  className="inline-flex w-full items-center justify-end gap-1 uppercase tracking-wide fc-text-secondary"
                >
                  Energy<span aria-hidden="true">{sortIndicator('energy')}</span>
                </button>
              </th>
              <th
                className="w-1/6 pb-2 text-right"
                aria-sort={sortColumn === 'share' ? (sortDirection === 'asc' ? 'ascending' : 'descending') : 'none'}
              >
                <button
                  type="button"
                  onClick={() => handleSort('share')}
                  className="inline-flex w-full items-center justify-end gap-1 uppercase tracking-wide fc-text-secondary"
                >
                  Share<span aria-hidden="true">{sortIndicator('share')}</span>
                </button>
              </th>
            </tr>
          </thead>
          <tbody>
            {sortedRows.map((row) => {
              const energyPercent = total === 0 ? 0 : (row.energy / total) * 100;
              const rank = energyRanks.get(row.iso) ?? 0;
              const totalDistricts = rows.length;
              const energyTooltip = `${row.name}: ${formatTWh(row.energy)} (Rank ${rank} of ${totalDistricts}) — ${energyPercent.toFixed(1)}% of national total ${formatTWh(total)}.`;
              const energyAriaLabel = `${row.name} energy ${formatTWh(row.energy)}, rank ${rank} of ${totalDistricts}, representing ${energyPercent.toFixed(1)} percent of the national total.`;
              const shareTooltip = `${row.name}: ${formatPercent(row.share)} share (Rank ${rank} of ${totalDistricts}) — based on national total ${formatTWh(total)}.`;
              const shareAriaLabel = `${row.name} share ${formatPercent(row.share)}, rank ${rank} of ${totalDistricts}, relative to the national total.`;
              return (
                <tr key={row.iso} className="border-t fc-divider">
                  <td className="py-2 pr-2 fc-text-primary">{row.name}</td>
                  <td className="py-2 text-right tabular-nums fc-text-secondary">{row.iso}</td>
                  <td className="py-2 text-right tabular-nums fc-text-primary">
                    <div className="flex w-full flex-col items-end gap-1">
                      <span>{formatTWh(row.energy)}</span>
                      <LinearMicroBar
                        className="mt-0.5"
                        percent={energyPercent}
                        ariaLabel={energyAriaLabel}
                        tooltip={energyTooltip}
                      />
                    </div>
                  </td>
                  <td className="py-2 text-right tabular-nums fc-text-tertiary">
                    <div className="flex w-full flex-col items-end gap-1">
                      <span>{formatPercent(row.share)}</span>
                      <LinearMicroBar
                        className="mt-0.5"
                        percent={row.share}
                        ariaLabel={shareAriaLabel}
                        tooltip={shareTooltip}
                      />
                    </div>
                  </td>
                </tr>
              );
            })}
            {sortedRows.length === 0 ? (
              <tr>
                <td colSpan={4} className="py-6 text-center fc-text-tertiary">
                  {isLoading ? 'Loading districts...' : 'No district data available.'}
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>
    </div>
  );
}
