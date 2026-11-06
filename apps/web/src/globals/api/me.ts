import type { ReviewSettings } from '@brainstormer/shared';
import type { CurrentUser } from '../types/user';
import { apiJson, apiRequest } from './http';

export const meKey = ['me'] as const;

export function fetchMe(): Promise<CurrentUser> {
  return apiRequest<CurrentUser>('/me');
}

export interface ProfileChanges {
  name?: string;
  avatarFileId?: string | null;
  onboard?: boolean;
}

export function patchProfile(changes: ProfileChanges): Promise<CurrentUser> {
  return apiJson<CurrentUser>('/me', 'PATCH', changes);
}

export function patchReviewSettings(settings: ReviewSettings): Promise<CurrentUser> {
  return apiJson<CurrentUser>('/me/review-settings', 'PATCH', settings);
}

export function signOut(): Promise<void> {
  return apiJson<void>('/auth/logout', 'POST');
}

export async function uploadImage(
  file: File,
  purpose: 'note' | 'avatar',
): Promise<{ id: string; url: string }> {
  const form = new FormData();
  form.append('file', file);
  return apiRequest<{ id: string; url: string }>(`/files?purpose=${purpose}`, {
    method: 'POST',
    body: form,
  });
}
