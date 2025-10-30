'use client';

import { useMemo, useState } from 'react';
import { formatPercent, formatTWh } from '@/lib/formats';
import { useDistrictData } from '@/stores/district-data';
import { LinearMicroBar } from '@/components/ui/micro-bar';
import { getColumnStats } from '@/lib/stats';

type SortColumn = 'district' | 'iso' | 'energy' | 'share';
type SortDirection = 'asc' | 'desc';

export default function DistrictsExplorer() {
  const { features, isLoading, error, refresh } = useDistrictData();
  const [sortColumn, setSortColumn] = useState<SortColumn>('energy');
  const [sortDirection, setSortDirection] = useState<SortDirection>('desc');

  const rows = useMemo(() => {
    if (features.length === 0) {
      return [] as Array<{ iso: string; name: string; energy: number; share: number }>;
    }
    const totalEnergy = features.reduce((sum, feature) => sum + feature.properties.energy_twh, 0);
    return features.map((feature) => {
      const energy = feature.properties.energy_twh;
      return {
        iso: feature.properties.shapeISO,
        name: feature.properties.shapeName,
        energy,
        share: totalEnergy === 0 ? 0 : (energy / totalEnergy) * 100,
      };
    });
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

  const energyStats = useMemo(() => getColumnStats(rows, 'energy'), [rows]);
  const shareStats = useMemo(() => getColumnStats(rows, 'share'), [rows]);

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
                className="w-2/6 pb-2 px-6"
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
                className="w-1/6 pb-2 px-6 text-right"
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
                className="w-1/3 pb-2 px-6 text-right"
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
                className="w-1/6 pb-2 px-6 text-right"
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
              const rank = energyRanks.get(row.iso) ?? 0;
              const totalDistricts = rows.length;
              const energyRange = energyStats.max - energyStats.min;
              const shareRange = shareStats.max - shareStats.min;
              const energyPercentOfRange =
                Number.isFinite(row.energy) && Number.isFinite(energyStats.min) && Number.isFinite(energyStats.max)
                  ? energyRange === 0
                    ? 100
                    : ((row.energy - energyStats.min) / (energyRange || 1)) * 100
                  : null;
              const sharePercentOfRange =
                Number.isFinite(row.share) && Number.isFinite(shareStats.min) && Number.isFinite(shareStats.max)
                  ? shareRange === 0
                    ? 100
                    : ((row.share - shareStats.min) / (shareRange || 1)) * 100
                  : null;
              const energyBarPercent = row.energy === 0 ? null : energyPercentOfRange;
              const shareBarPercent = row.share === 0 ? null : sharePercentOfRange;
              const energyAriaLabel = `${row.name} energy ${formatTWh(row.energy)}, rank ${rank} of ${totalDistricts}, ${
                energyBarPercent === null
                  ? 'no comparison bar shown'
                  : `${Math.round(energyPercentOfRange ?? 0)} percent of the observed range`
              }.`;
              const shareAriaLabel = `${row.name} share ${formatPercent(row.share)}, rank ${rank} of ${totalDistricts}, ${
                shareBarPercent === null
                  ? 'no comparison bar shown'
                  : `${Math.round(sharePercentOfRange ?? 0)} percent of the observed range`
              }.`;
              return (
                <tr key={row.iso} className="border-t fc-divider">
                  <td className="py-2 px-6 fc-text-primary">{row.name}</td>
                  <td className="py-2 px-6 text-right tabular-nums fc-text-secondary">{row.iso}</td>
                  <td className="py-2 px-6 text-right tabular-nums fc-text-primary">
                    <div className="flex w-full flex-col items-end gap-1.5">
                      <span>{formatTWh(row.energy)}</span>
                      <LinearMicroBar
                        percent={energyBarPercent}
                        tooltip={`${
                          energyBarPercent === null
                            ? 'No data'
                            : `${Math.round(energyPercentOfRange ?? 0)}% of range · ${formatTWh(row.energy)}`
                        }`}
                        ariaLabel={energyAriaLabel}
                      />
                    </div>
                  </td>
                  <td className="py-2 px-6 text-right tabular-nums fc-text-tertiary">
                    <div className="flex w-full flex-col items-end gap-1.5">
                      <span>{formatPercent(row.share)}</span>
                      <LinearMicroBar
                        percent={shareBarPercent}
                        tooltip={`${
                          shareBarPercent === null
                            ? 'No data'
                            : `${Math.round(sharePercentOfRange ?? 0)}% of range · ${formatPercent(row.share)}`
                        }`}
                        ariaLabel={shareAriaLabel}
                      />
                    </div>
                  </td>
                </tr>
              );
            })}
            {sortedRows.length === 0 ? (
              <tr>
                <td colSpan={4} className="py-6 px-6 text-center fc-text-tertiary">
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
