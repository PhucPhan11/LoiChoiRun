export interface Athlete {
  rank: number;
  name: string;
  company: string;
  points: number;
  streak: number;
  activities: number;
  pinned?: boolean;
}

export type MedalTier = 'gold' | 'silver' | 'bronze' | 'none';

export function medalTierForRank(rank: number): MedalTier {
  if (rank === 1) return 'gold';
  if (rank === 2) return 'silver';
  if (rank === 3) return 'bronze';
  return 'none';
}
