import type { DaySummary } from './types';

/** Apple Health only exists on iOS; see health.ios.ts. */
export const healthAvailable = () => false;
export async function requestHealthAccess() {
  return false;
}
export async function readHealthDays(days = 14): Promise<DaySummary[]> {
  void days;
  return [];
}
