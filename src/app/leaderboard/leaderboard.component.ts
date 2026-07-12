import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Athlete, MedalTier, medalTierForRank } from './athlete.model';

interface PrizeCategory {
  id: string;
  icon: string;
  label: string;
  description: string;
}

@Component({
  selector: 'app-leaderboard',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './leaderboard.component.html',
  styleUrl: './leaderboard.component.scss',
})
export class LeaderboardComponent {
  readonly medalTierForRank = medalTierForRank;

  readonly lastUpdated = '23 Jun 2026, 10:06 (VN)';

  readonly categories: PrizeCategory[] = [
    {
      id: 'overall',
      icon: '🥉',
      label: 'Overall',
      description: 'All registered participants, ranked by total points.',
    },
    {
      id: 'male',
      icon: '🏃‍♂️',
      label: 'Male',
      description: 'Male participants, ranked by total points.',
    },
    {
      id: 'female',
      icon: '🏃‍♀️',
      label: 'Female',
      description: 'Female participants, ranked by total points.',
    },
    {
      id: 'team',
      icon: '🤝',
      label: 'Team Challenge',
      description: 'Teams, ranked by combined average points.',
    },
  ];

  selectedCategoryId = this.categories[0].id;

  searchTerm = '';

  // Sample / mock data — swap this for a real API call when wiring up the backend.
  private readonly rawAthletes: Omit<Athlete, 'rank'>[] = [
    { name: 'Vĩnh Khang', company: '', points: 640, streak: 13, activities: 33, pinned: true },
    { name: 'Vuong Tran', company: 'VKL Runners', points: 617, streak: 14, activities: 36, pinned: true },
    { name: 'Huy Võ', company: 'Cần Thơ Runners', points: 556, streak: 13, activities: 20, pinned: true },
    { name: 'Minh Anh', company: 'KMS Technology', points: 498, streak: 11, activities: 29 },
    { name: 'Thanh Hằng', company: 'VKL Runners', points: 463, streak: 9, activities: 24 },
    { name: 'Quốc Bảo', company: 'Cần Thơ Runners', points: 431, streak: 10, activities: 22 },
    { name: 'Ngọc Linh', company: 'KMS Technology', points: 402, streak: 8, activities: 19 },
    { name: 'Đức Anh', company: 'VKL Runners', points: 375, streak: 7, activities: 18 },
    { name: 'Bảo Trân', company: 'Cần Thơ Runners', points: 340, streak: 6, activities: 15 },
    { name: 'Hữu Phát', company: 'KMS Technology', points: 298, streak: 5, activities: 13 },
  ];

  get selectedCategory(): PrizeCategory {
    return this.categories.find((c) => c.id === this.selectedCategoryId) ?? this.categories[0];
  }

  get athletes(): Athlete[] {
    return [...this.rawAthletes]
      .sort((a, b) => b.points - a.points)
      .map((athlete, index) => ({ ...athlete, rank: index + 1 }));
  }

  get topThree(): Athlete[] {
    return this.athletes.slice(0, 3);
  }

  /** Display order for the podium cards: silver, gold, bronze (matches the reference design). */
  get podium(): Athlete[] {
    const [gold, silver, bronze] = this.topThree;
    return [silver, gold, bronze].filter((a): a is Athlete => !!a);
  }

  get filteredAthletes(): Athlete[] {
    const term = this.searchTerm.trim().toLowerCase();
    if (!term) return this.athletes;
    return this.athletes.filter((a) => a.name.toLowerCase().includes(term));
  }

  medalEmoji(tier: MedalTier): string {
    switch (tier) {
      case 'gold':
        return '🥇';
      case 'silver':
        return '🥈';
      case 'bronze':
        return '🥉';
      default:
        return '';
    }
  }
}
