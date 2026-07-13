export interface Activity {
  id: string;
  name: string;
  userid: string;
  athletename: string;
  activitytype: string;
  distance: number;
  time: string;
  pace: string;
  date: Date;
  gender: string;
  latestupdatetime: string;
}

export interface ActivitiesResponse {
  success: boolean;
  generatedAt: string;
  total: number;
  activities: Activity[];
}