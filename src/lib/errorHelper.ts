/**
 * Helper utility to parse and translate API responses/errors into user-friendly messages.
 */

import {
  BILLING_DISABLED_ERROR_CODE,
  BILLING_DISABLED_MESSAGE,
  BILLING_DISABLED_TITLE,
} from '@/lib/billing';

const GENERIC_ERROR_MESSAGE = 'Đã xảy ra lỗi hệ thống. Vui lòng thử lại sau.';
const SERVER_ERROR_MESSAGE =
  'Hệ thống đang quá tải hoặc gặp sự cố kết nối máy chủ. Vui lòng thử lại sau.';

const TECHNICAL_ERROR_PATTERN =
  /(traceback|exception|httpconnectionpool|sslerror|oserror|runtimeerror|valueerror|typeerror|keyerror|attributeerror|operationalerror|integrityerror|syntaxerror|<html|<!doctype|\/app\/|\/tmp\/|localhost:\d+|ai_service_|google\.api_core|grpc|firebase:\s*error)/i;

const isDevelopment = process.env.NODE_ENV !== 'production';

const FIELD_NAMES_VI: Record<string, string> = {
  old_password: 'Mật khẩu cũ',
  new_password: 'Mật khẩu mới',
  confirm_password: 'Xác nhận mật khẩu',
  username: 'Tên đăng nhập',
  email: 'Địa chỉ email',
  first_name: 'Họ',
  last_name: 'Tên',
  bio: 'Tiểu sử',
  avatar: 'Ảnh đại diện',
  name: 'Tên',
  description: 'Mô tả',
  vocabulary: 'Từ vựng',
  pinyin: 'Bính âm (Pinyin)',
  meaning: 'Ý nghĩa',
  note: 'Ghi chú',
  title: 'Tiêu đề',
  guest_name: 'Họ tên khách',
  guest_email: 'Email khách',
};

const COMMON_ERRORS_VI: Record<string, string> = {
  'This field is required.': 'Trường này không được để trống.',
  'This field may not be blank.': 'Trường này không được để trống.',
  'This field may not be null.': 'Trường này không được để trống.',
  'Enter a valid email address.': 'Định dạng email không hợp lệ.',
  'A user with that username already exists.': 'Tên đăng nhập này đã tồn tại.',
  'This password is too common.': 'Mật khẩu này quá phổ biến.',
  'This password is too short. It must contain at least 8 characters.': 'Mật khẩu quá ngắn, phải chứa ít nhất 8 ký tự.',
  'The two password fields didn\'t match.': 'Hai mật khẩu không khớp nhau.',
  'DatabaseUnavailable': 'Dịch vụ tạm thời không khả dụng do sự cố kết nối cơ sở dữ liệu.',
  'CacheServiceUnavailable': 'Dịch vụ tạm thời không khả dụng do sự cố hệ thống bộ nhớ đệm.',
  'InternalServerError': 'Đã xảy ra lỗi nội bộ trong hệ thống. Vui lòng thử lại sau.',
  'TranslationServiceUnavailable': 'Dịch vụ dịch thuật tạm thời gặp sự cố. Vui lòng thử lại sau.',
  [BILLING_DISABLED_ERROR_CODE]: `${BILLING_DISABLED_TITLE} ${BILLING_DISABLED_MESSAGE}`,
  'Request Entity Too Large': 'Văn bản gửi lên vượt quá giới hạn dung lượng cho phép.',
  'Content Too Large': 'Văn bản gửi lên vượt quá giới hạn dung lượng cho phép.',
};

function isLikelyRawTechnicalMessage(msg: string): boolean {
  return TECHNICAL_ERROR_PATTERN.test(msg);
}

function appendErrorId(message: string, errorId: unknown): string {
  if (typeof errorId === 'string' && errorId.trim()) {
    return `${message} (Mã lỗi: ${errorId.trim()})`;
  }
  return message;
}

function getDefaultStatusMessage(status: number, fallback?: string): string {
  switch (status) {
    case 400:
      return fallback || 'Yêu cầu không hợp lệ. Vui lòng kiểm tra lại dữ liệu.';
    case 401:
      return 'Phiên đăng nhập đã hết hạn hoặc không hợp lệ. Vui lòng đăng nhập lại.';
    case 403:
      return 'Bạn không có quyền thực hiện hành động này.';
    case 404:
      return fallback || 'Không tìm thấy tài nguyên yêu cầu.';
    case 409:
      return fallback || 'Yêu cầu bị xung đột với dữ liệu hiện có.';
    case 429:
      return 'Tài khoản đã vượt quá giới hạn gửi yêu cầu. Vui lòng thử lại sau.';
    case 500:
    case 502:
    case 503:
    case 504:
      return SERVER_ERROR_MESSAGE;
    default:
      return fallback || GENERIC_ERROR_MESSAGE;
  }
}

function getFirebaseAuthErrorMessage(code: string): string {
  switch (code) {
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'Email hoặc mật khẩu không chính xác.';
    case 'auth/email-already-in-use':
      return 'Email này đã được đăng ký bởi một tài khoản khác.';
    case 'auth/invalid-email':
      return 'Địa chỉ email không hợp lệ.';
    case 'auth/weak-password':
      return 'Mật khẩu quá yếu (tối thiểu phải có 6 ký tự).';
    case 'auth/requires-recent-login':
      return 'Hành động này yêu cầu bạn phải vừa mới đăng nhập gần đây. Vui lòng đăng xuất rồi đăng nhập lại để tiếp tục.';
    case 'auth/popup-blocked':
      return 'Trình duyệt đã chặn cửa sổ đăng nhập. Vui lòng cho phép popup và thử lại.';
    case 'auth/network-request-failed':
      return 'Không thể kết nối đến dịch vụ xác thực. Vui lòng kiểm tra kết nối mạng.';
    default:
      return 'Có lỗi xảy ra trong quá trình xác thực.';
  }
}

/**
 * Translates English validation messages to friendly Vietnamese and masks technical strings.
 */
function translateErrorMessage(msg: string, fallback: string = GENERIC_ERROR_MESSAGE): string {
  if (!msg) return '';
  const trimmed = msg.trim();
  if (COMMON_ERRORS_VI[trimmed]) {
    return COMMON_ERRORS_VI[trimmed];
  }

  // Dynamic translations
  if (trimmed.startsWith('Ensure this value has at least')) {
    const match = trimmed.match(/\d+/);
    const count = match ? match[0] : '';
    return `Phải chứa ít nhất ${count} ký tự.`;
  }
  if (trimmed.startsWith('Ensure this value has at most')) {
    const match = trimmed.match(/\d+/);
    const count = match ? match[0] : '';
    return `Tối đa ${count} ký tự.`;
  }

  if (isLikelyRawTechnicalMessage(trimmed)) {
    if (isDevelopment) {
      console.error('Masked technical error message:', trimmed);
    }
    return fallback;
  }

  return trimmed;
}

export interface ParsedError {
  code: string;
  message: string;
  errorId?: string;
  fields?: Record<string, string>;
}

/**
 * Parses any exception/error from API calls, resolving error code and user-friendly message.
 * Masks raw 5xx payloads, HTML responses, and unhandled JavaScript errors.
 */
export function parseApiError(error: any, fallback?: string): ParsedError {
  // If the error is already a string, sanitize against technical traces
  if (typeof error === 'string') {
    return {
      code: 'CUSTOM_ERROR',
      message: translateErrorMessage(error, fallback || GENERIC_ERROR_MESSAGE),
    };
  }

  // Handle case where error has custom message/rate limit structure from interceptor
  if (error && typeof error === 'object' && error.isRateLimited) {
    return {
      code: error.limitType || 'RateLimit',
      message: translateErrorMessage(
        String(error.message || ''),
        'Tài khoản đã vượt quá giới hạn gửi yêu cầu. Vui lòng thử lại sau.'
      ) || 'Tài khoản đã vượt quá giới hạn gửi yêu cầu. Vui lòng thử lại sau.',
    };
  }

  // Handle Firebase Auth errors even before Axios check
  if (error && error.code && String(error.code).startsWith('auth/')) {
    return {
      code: String(error.code),
      message: getFirebaseAuthErrorMessage(String(error.code)),
    };
  }

  // Handle Axios response error
  if (error && error.response) {
    const status = error.response.status;
    const data = error.response.data;
    const errorId =
      data && typeof data === 'object' && typeof data.error_id === 'string'
        ? data.error_id.trim()
        : undefined;

    // Never expose raw server details on 5xx errors
    if (status >= 500) {
      const knownCode =
        data && typeof data === 'object' && typeof data.error === 'string'
          ? data.error
          : `HTTP_${status}`;
      const mappedMessage = COMMON_ERRORS_VI[knownCode] || SERVER_ERROR_MESSAGE;
      if (isDevelopment) {
        console.error(`API ${status} error:`, data);
      }
      return {
        code: knownCode,
        errorId,
        message: appendErrorId(mappedMessage, errorId),
      };
    }

    let code = `HTTP_${status}`;
    let message = GENERIC_ERROR_MESSAGE;
    const fields: Record<string, string> = {};

    if (data && typeof data === 'object') {
      // If error field is present as an object (custom Google/Nginx/API error structure)
      if (data.error && typeof data.error === 'object' && data.error !== null) {
        const errObj = data.error as any;
        if (errObj.message) {
          return {
            code: errObj.code ? String(errObj.code) : `HTTP_${status}`,
            errorId,
            message: appendErrorId(
              translateErrorMessage(String(errObj.message), getDefaultStatusMessage(status, fallback)),
              errorId
            ),
          };
        }
      }

      // 1. Custom backend format {"error": "...", "message": "..."}
      if (data.error && data.message) {
        return {
          code: String(data.error),
          errorId,
          message: appendErrorId(
            translateErrorMessage(String(data.message), getDefaultStatusMessage(status, fallback)),
            errorId
          ),
        };
      }

      // 2. Simple business error format {"error": "..."} on 4xx
      if (typeof data.error === 'string' && data.error.trim()) {
        return {
          code: `HTTP_${status}`,
          errorId,
          message: appendErrorId(
            translateErrorMessage(data.error, getDefaultStatusMessage(status, fallback)),
            errorId
          ),
        };
      }

      // 3. Django ValidationError / DRF detail structure
      let hasFieldErrors = false;
      for (const [key, value] of Object.entries(data)) {
        // Skip common meta fields
        if (key === 'error' || key === 'error_id' || key === 'message' || key === 'status_code') {
          continue;
        }

        if (key === 'detail') {
          const detailStr = String(value);

          if (detailStr.toLowerCase().includes('throttled')) {
            code = 'Throttled';
            const match = detailStr.match(/\d+/);
            const seconds = match ? match[0] : '60';
            message = `Bạn đã gửi yêu cầu quá nhanh. Vui lòng đợi ${seconds} giây trước khi gửi lại.`;
          } else {
            message = translateErrorMessage(detailStr, getDefaultStatusMessage(status, fallback));
          }
          continue;
        }

        if (key === 'non_field_errors') {
          const errorsList = Array.isArray(value) ? value : [value];
          message = errorsList
            .map(err => translateErrorMessage(String(err), getDefaultStatusMessage(status, fallback)))
            .join(' ');
          continue;
        }

        // Field errors
        const errorsList = Array.isArray(value) ? value : [value];
        const translatedMsgs = errorsList
          .map(err => translateErrorMessage(String(err), 'Giá trị không hợp lệ.'))
          .join(' ');
        fields[key] = translatedMsgs;
        hasFieldErrors = true;
      }

      if (hasFieldErrors) {
        code = 'ValidationError';
        message = 'Dữ liệu không hợp lệ:\n' + Object.entries(fields)
          .map(([key, value]) => {
            const fieldName = FIELD_NAMES_VI[key] || key;
            return `- ${fieldName}: ${value}`;
          })
          .join('\n');
      }
    } else if (typeof data === 'string') {
      // Never render raw HTML or arbitrary text responses from proxies/servers
      if (isDevelopment) {
        console.error(`API ${status} string response:`, data);
      }
      message = getDefaultStatusMessage(status, fallback);
    }

    if (message === GENERIC_ERROR_MESSAGE) {
      message = getDefaultStatusMessage(status, fallback);
    }

    return { code, errorId, message: appendErrorId(message, errorId), fields };
  }

  // Handle Axios request error (No response received)
  if (error && error.request) {
    return {
      code: 'NetworkError',
      message: 'Không thể kết nối đến máy chủ. Vui lòng kiểm tra kết nối mạng của bạn.'
    };
  }

  // Never expose arbitrary JS runtime error messages to end users
  if (error && error.message) {
    if (isDevelopment) {
      console.error('Unhandled client error:', error);
    }
    return {
      code: 'JavaScriptError',
      message: fallback || GENERIC_ERROR_MESSAGE,
    };
  }

  return {
    code: 'UnknownError',
    message: fallback || 'Đã xảy ra lỗi không xác định. Vui lòng thử lại sau.'
  };
}

/**
 * Returns a sanitized Vietnamese error message string from any API/client error.
 */
export function getErrorMessage(error: any, fallback?: string): string {
  return parseApiError(error, fallback).message;
}

/**
 * Returns a sanitized Vietnamese error message string from a WebSocket failure payload.
 */
export function getWsErrorMessage(payload: any, fallback: string = GENERIC_ERROR_MESSAGE): string {
  const rawError =
    payload && typeof payload === 'object' && typeof payload.error === 'string'
      ? payload.error
      : '';
  const errorId = payload && typeof payload === 'object' ? payload.error_id : undefined;

  const baseMessage = rawError
    ? translateErrorMessage(rawError, fallback)
    : fallback;
  return appendErrorId(baseMessage, errorId);
}
