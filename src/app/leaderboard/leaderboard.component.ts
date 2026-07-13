import { CommonModule } from '@angular/common';
import { Component, inject, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatNativeDateModule } from '@angular/material/core';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSelectModule } from '@angular/material/select';
import { MatTableModule } from '@angular/material/table';
import { MatToolbarModule } from '@angular/material/toolbar';
import { finalize, take, timeout } from 'rxjs';
import { Activity } from './activity.model';
import { LoiChoiRunService } from './loichoi.service';

interface PrizeCategory {
  id: string;
  icon: string;
  label: string;
  description: string;
}

interface RankedUser {
  userid: string;
  athletename: string;
  gender: 'male' | 'female' | 'other';
  totalDistance: number;
  activityCount: number;
}

interface PodiumSlot {
  rank: 1 | 2 | 3;
  medalClass: '🥇' | '🥈' | '🥉';
  medalLabel: string;
  user: RankedUser | null;
}

@Component({
  selector: 'app-leaderboard',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    MatButtonModule,
    MatCardModule,
    MatDatepickerModule,
    MatFormFieldModule,
    MatInputModule,
    MatNativeDateModule,
    MatProgressSpinnerModule,
    MatSelectModule,
    MatTableModule,
    MatToolbarModule,
  ],
  templateUrl: './leaderboard.component.html',
  styleUrl: './leaderboard.component.scss',
})
export class LeaderboardComponent implements OnInit {
  loiChoiService = inject(LoiChoiRunService);
  activities: Activity[] = [];
  isLoadingActivities = false;
  activitiesError = '';
  selectedPageIndex = 0;

  lastUpdated = '';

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
  private readonly topRanks: Array<1 | 2 | 3> = [1, 2, 3];
  private readonly podiumDisplayOrder: Array<1 | 2 | 3> = [2, 1, 3];

  ngOnInit(): void {
    this.fetchActivities();
  }
  get selectedCategory(): PrizeCategory {
    return this.categories.find((c) => c.id === this.selectedCategoryId) ?? this.categories[0];
  }

  get groupedUsersByGender(): { male: RankedUser[]; female: RankedUser[] } {
    const grouped = new Map<string, RankedUser>();

    for (const activity of this.activities) {
      const normalizedGender = this.normalizeGender(activity.gender);
      const key = `${activity.userid}|${normalizedGender}`;
      const current = grouped.get(key);

      if (!current) {
        grouped.set(key, {
          userid: activity.userid,
          athletename: activity.athletename,
          gender: normalizedGender,
          totalDistance: activity.distance,
          activityCount: 1,
        });
        continue;
      }

      current.totalDistance += activity.distance;
      current.activityCount += 1;
    }

    const groupedUsers = [...grouped.values()].sort((a, b) => b.totalDistance - a.totalDistance);
    return {
      male: groupedUsers.filter((user) => user.gender === 'male'),
      female: groupedUsers.filter((user) => user.gender === 'female'),
    };
  }

  get topMen(): RankedUser[] {
    return this.groupedUsersByGender.male.slice(0, 3);
  }

  get topWomen(): RankedUser[] {
    return this.groupedUsersByGender.female.slice(0, 3);
  }

  get topMenSlots(): PodiumSlot[] {
    return this.orderPodiumSlots(this.buildPodiumSlots(this.topMen));
  }

  get topWomenSlots(): PodiumSlot[] {
    return this.orderPodiumSlots(this.buildPodiumSlots(this.topWomen));
  }

  get sortedActivities(): Activity[] {
    return [...this.activities].sort((a, b) => b.date.getTime() - a.date.getTime());
  }

  get filteredActivities(): Activity[] {
    const term = this.searchTerm.trim().toLowerCase();
    if (!term) return this.sortedActivities;

    return this.sortedActivities.filter((activity) =>
      activity.athletename.toLowerCase().includes(term)
    );
  }

  get showingSearchResults(): boolean {
    return this.searchTerm.trim().length > 0;
  }

  get dayPages(): Date[] {
    const uniqueDays = new Map<string, Date>();

    for (const activity of this.sortedActivities) {
      const day = this.startOfDay(activity.date);
      const key = day.toISOString();
      if (!uniqueDays.has(key)) {
        uniqueDays.set(key, day);
      }
    }

    return [...uniqueDays.values()];
  }

  get selectedDay(): Date | null {
    return this.dayPages[this.selectedPageIndex] ?? null;
  }

  get pageNumbers(): number[] {
    return this.dayPages.map((_, index) => index + 1);
  }

  get pagedActivities(): Activity[] {
    const selectedDay = this.selectedDay;
    if (!selectedDay) return [];

    return this.filteredActivities.filter((activity) => this.isSameDay(activity.date, selectedDay));
  }

  get visibleActivities(): Activity[] {
    return this.showingSearchResults ? this.filteredActivities : this.pagedActivities;
  }

  get showPagination(): boolean {
    return !this.showingSearchResults && this.dayPages.length > 1;
  }

  get canGoToPreviousDay(): boolean {
    return this.selectedPageIndex < this.dayPages.length - 1;
  }

  get canGoToNextDay(): boolean {
    return this.selectedPageIndex > 0;
  }

  goToPreviousDay(): void {
    if (this.canGoToPreviousDay) {
      this.selectedPageIndex += 1;
    }
  }

  goToNextDay(): void {
    if (this.canGoToNextDay) {
      this.selectedPageIndex -= 1;
    }
  }

  goToPage(pageNumber: number): void {
    const targetIndex = pageNumber - 1;
    if (targetIndex >= 0 && targetIndex < this.dayPages.length) {
      this.selectedPageIndex = targetIndex;
    }
  }

  private normalizeGender(value: string | null | undefined): 'male' | 'female' | 'other' {
    const normalized = (value ?? '').trim().toLowerCase();
    if (normalized === 'male' || normalized === 'm') return 'male';
    if (normalized === 'female' || normalized === 'f') return 'female';
    return 'other';
  }

  private buildPodiumSlots(users: RankedUser[]): PodiumSlot[] {
    return this.topRanks.map((rank, index) => ({
      rank,
      medalClass: rank === 1 ? '🥇' : rank === 2 ? '🥈' : '🥉',
      medalLabel: rank === 1 ? '🥇' : rank === 2 ? '🥈' : '🥉',
      user: users[index] ?? null,
    }));
  }

  private orderPodiumSlots(slots: PodiumSlot[]): PodiumSlot[] {
    return this.podiumDisplayOrder
      .map((rank) => slots.find((slot) => slot.rank === rank))
      .filter((slot): slot is PodiumSlot => !!slot);
  }

  formatActivityTime(value: string): string {
    const trimmed = value.trim();
    const parts = trimmed.split(':');

    if (parts.length === 2) {
      return `${parts[0]}m ${parts[1]}s`;
    }

    if (parts.length >= 3) {
      return `${parts[0]}:${parts[1]}h ${parts.slice(2).join(':')}s`;
    }

    return trimmed;
  }

  private startOfDay(date: Date): Date {
    return new Date(date.getFullYear(), date.getMonth(), date.getDate());
  }

  private isSameDay(a: Date, b: Date): boolean {
    return a.getFullYear() === b.getFullYear()
      && a.getMonth() === b.getMonth()
      && a.getDate() === b.getDate();
  }

  private resetPaginationToLatestDay(): void {
    this.selectedPageIndex = 0;
  }

  onSearchTermChange(value: string): void {
    this.searchTerm = value;

    if (!this.showingSearchResults) {
      this.resetPaginationToLatestDay();
    }
  }
  fetchActivities() {
    this.isLoadingActivities = true;
    this.activitiesError = '';

    this.loiChoiService.getActivities().pipe(
      take(1),
      timeout(12000),
      finalize(() => {
        this.isLoadingActivities = false;
      })
    ).subscribe({
      next: (response) => {
        this.activities = response.activities;
        this.lastUpdated = response.activities.find((activity) => activity.latestupdatetime?.trim())?.latestupdatetime ?? '';
        this.resetPaginationToLatestDay();
        console.log('Fetched activities:', response);
      },
      error: (error) => {
        console.error('Error fetching activities:', error);
        this.activitiesError = 'Failed to load activities. Please try refresh.';
      },
    });
  }
}
