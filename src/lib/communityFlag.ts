import type { VolumeUsageInfo } from '@/store/useSubscriptionStore';

export const COMMUNITY_MODE_DISABLED = 'disabled' as const;
export const COMMUNITY_MODE_ENABLE = 'enable' as const;
export const COMMUNITY_DISABLED_ERROR_CODE = 'CommunityDisabled';

export const COMMUNITY_DISABLED_TITLE = 'Thông báo';
export const COMMUNITY_DISABLED_MESSAGE = 'Tính năng chưa hoạt động';

function getEnvCommunityMode(): string {
  return (process.env.NEXT_PUBLIC_COMMUNITY_MODE || '').trim().toLowerCase();
}

/**
 * Returns true when community, leaderboard, and word comments are disabled.
 * Respects optional NEXT_PUBLIC_COMMUNITY_MODE override and backend usage payload.
 */
export function isCommunityDisabled(usageData?: VolumeUsageInfo | null): boolean {
  const envMode = getEnvCommunityMode();
  if (envMode === COMMUNITY_MODE_DISABLED) {
    return true;
  }

  if (usageData?.community_enabled === false) {
    return true;
  }

  if ((usageData?.community_mode || '').trim().toLowerCase() === COMMUNITY_MODE_DISABLED) {
    return true;
  }

  return false;
}

/**
 * Returns true only when community is confirmed enabled so child components do not
 * fire doomed API requests before the runtime flag has resolved.
 */
export function isCommunityEnabledForFetch(usageData?: VolumeUsageInfo | null): boolean {
  if (isCommunityDisabled(usageData)) {
    return false;
  }

  if (usageData?.community_enabled === true) {
    return true;
  }

  if ((usageData?.community_mode || '').trim().toLowerCase() === COMMUNITY_MODE_ENABLE) {
    return true;
  }

  const envMode = getEnvCommunityMode();
  if (envMode === COMMUNITY_MODE_ENABLE || envMode === 'enabled') {
    return true;
  }

  return false;
}

/**
 * Returns true when an API error originates from the backend COMMUNITY_MODE=disabled guard.
 */
export function isCommunityDisabledError(error: any): boolean {
  return error?.response?.data?.error === COMMUNITY_DISABLED_ERROR_CODE;
}
