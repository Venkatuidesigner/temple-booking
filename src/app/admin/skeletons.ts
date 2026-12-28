import type { SkeletonBlock } from '../shared/skeleton';

const title: SkeletonBlock = { height: '34px', width: '320px' };

/** The outline each admin page shows while it loads. */
export const dashboardSkeleton: SkeletonBlock[] = [
  title,
  { rows: 2, columns: 4, height: '92px', minWidth: '140px' },
  { columns: 2, height: '280px', minWidth: '260px', gap: '16px' },
];
export const tableSkeleton: SkeletonBlock[] = [
  title,
  { rows: 10, columns: 5, height: '36px', gap: '8px' },
];
export const cardsSkeleton: SkeletonBlock[] = [
  title,
  { rows: 2, columns: 3, height: '220px', minWidth: '260px', gap: '16px' },
];
export const formSkeleton: SkeletonBlock[] = [
  title,
  { rows: 3, columns: 2, height: '48px', minWidth: '240px', gap: '16px' },
  { height: '40px', width: '160px' },
];
