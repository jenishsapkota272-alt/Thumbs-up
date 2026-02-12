
export enum AppState {
  LOADING = 'LOADING',
  IDLE = 'IDLE',
  BLACKOUT = 'BLACKOUT',
  PROPOSED = 'PROPOSED',
  ACCEPTED = 'ACCEPTED'
}

export interface RomanticPlan {
  title: string;
  description: string;
  menu: string[];
}
