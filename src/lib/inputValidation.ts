/**
 * Input validation for pronunciation scoring text.
 *
 * Strategy: "Warm welcome on the outside" — validate user input at the
 * Next.js layer BEFORE it reaches the Django/AI backends, so the AI
 * models never see numbers, math symbols, or other alien characters
 * that could freeze inference.
 */

const CHINESE_PATTERN = /^[\u4e00-\u9fa5\s，。？！、：；""''（）《》]+$/;

export interface TextValidationResult {
  isValid: boolean;
  errorMessage: string | null;
}

/**
 * Validate text input for Chinese mode.
 *
 * Allows: Chinese characters (U+4E00–U+9FA5), spaces, and
 * Chinese full-width punctuation.
 *
 * Rejects: Numbers, Latin letters, and special symbols.
 */
export function validateChineseText(text: string): TextValidationResult {
  const trimmed = text.trim();
  if (!trimmed) {
    return { isValid: true, errorMessage: null }; // empty is OK (Free Decoding)
  }

  if (!CHINESE_PATTERN.test(trimmed)) {
    return {
      isValid: false,
      errorMessage:
        'Please enter Chinese characters and punctuation only. Numbers or foreign characters are not supported.',
    };
  }

  return { isValid: true, errorMessage: null };
}

/**
 * Validate text based on language mode.
 * Dispatches to the appropriate language-specific validator.
 */
export function validateTextInput(
  text: string,
  _language: 'zh' = 'zh',
): TextValidationResult {
  return validateChineseText(text);
}
