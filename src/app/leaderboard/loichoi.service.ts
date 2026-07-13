import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { map } from 'rxjs';
import { ActivitiesResponse } from './activity.model';

@Injectable({
  providedIn: 'root',
})
export class LoiChoiRunService {
  http = inject(HttpClient);
  private readonly baseUrl = 'https://script.google.com/macros/s/AKfycbx_tXiwEVMb5c9cm6QfAljcWXdjm6YkaCcGprRI-mUBTh4CCcduBu7uX8nEqr96BPeN/exec';


  getActivities() {
    return this.http.get<ActivitiesResponse>(this.baseUrl).pipe(
      map((response): ActivitiesResponse => ({
        ...response,
        activities: response.activities.map((activity) => ({
          ...activity,
          distance: Number(activity.distance),
          date: new Date(activity.date),
        })),
      }))
    );
  }
}