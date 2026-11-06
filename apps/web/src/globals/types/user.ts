import type { ReviewSettings } from '@brainstormer/shared';

export interface CurrentUser {
  id: string;
  email: string;
  name: string | null;
  avatarUrl: string | null;
  onboarded: boolean;
  reviewSettings: ReviewSettings;
}
