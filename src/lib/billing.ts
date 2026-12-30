import type { VolumeUsageInfo } from '@/store/useSubscriptionStore';

export const BILLING_MODE_DISABLED = 'disabled' as const;
export const BILLING_MODE_ENABLE = 'enable' as const;
export const BILLING_DISABLED_ERROR_CODE = 'BillingDisabled';

export const BILLING_DISABLED_TITLE = 'Cảm ơn bạn đã sử dụng dịch vụ!';
export const BILLING_DISABLED_MESSAGE =
  'Hiện tại dịch vụ mua gói và nạp thêm Linh Thạch chưa hoạt động. Vui lòng quay lại sau.';

/**
 * Returns true when real-money billing (subscriptions and Linh Thach top-ups) is disabled.
 * Respects optional frontend env override (NEXT_PUBLIC_BILLING_MODE) and backend usage payload.
 */
export function isBillingDisabled(usageData?: VolumeUsageInfo | null): boolean {
  const envMode = (process.env.NEXT_PUBLIC_BILLING_MODE || '').trim().toLowerCase();
  if (envMode === BILLING_MODE_DISABLED) {
    return true;
  }

  if (usageData?.billing_enabled === false) {
    return true;
  }

  if ((usageData?.billing_mode || '').trim().toLowerCase() === BILLING_MODE_DISABLED) {
    return true;
  }

  return false;
}

/**
 * Returns true when an API error originates from the backend BILLING_MODE=disabled guard.
 */
export function isBillingDisabledError(error: any): boolean {
  return error?.response?.data?.error === BILLING_DISABLED_ERROR_CODE;
}
