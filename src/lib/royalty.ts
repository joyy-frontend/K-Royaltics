import type { Platform, RoyaltySplit } from '../types';

export const PLATFORM_PAYOUT_USD: Record<Platform, number> = {
  Spotify: 0.004,
  'Apple Music': 0.008,
  YouTube: 0.0015,
};

export function estimateRevenueForPlatform(streams: number, platform: Platform): number {
  return streams * PLATFORM_PAYOUT_USD[platform];
}

export function splitRoyalty(total: number) {
  return {
    composer_share: total * 0.4,
    lyricist_share: total * 0.4,
    arranger_share: total * 0.2,
  };
}

export function createRoyaltySplit(total: number): RoyaltySplit[] {
  return [
    { role: 'Composer', amount: total * 0.4, percentage: 40 },
    { role: 'Lyricist', amount: total * 0.4, percentage: 40 },
    { role: 'Arranger', amount: total * 0.2, percentage: 20 },
  ];
}

export function formatUsd(value: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  }).format(value);
}

export function formatCompact(value: number): string {
  return new Intl.NumberFormat('en-US', {
    notation: 'compact',
    maximumFractionDigits: 1,
  }).format(value);
}

export function formatNumber(value: number): string {
  return new Intl.NumberFormat('en-US').format(Math.round(value));
}
