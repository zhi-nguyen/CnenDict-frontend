'use client';

import { useState, useCallback } from 'react';
import type { ScoringResponse, ScoringErrorResponse } from '@/types/scoring';
import { validateTextInput } from '@/lib/inputValidation';
import { apiClient } from '@/lib/apiClient';

interface UsePronunciationScorerReturn {
  /** Triggers the scoring request */
  scoreAudio: (audioBlob: Blob, targetText?: string, language?: 'en' | 'zh') => Promise<ScoringResponse | null>;
  /** The latest successful response from the API */
  result: ScoringResponse | null;
  /** Whether a request is currently in-flight */
  isLoading: boolean;
  /** Error message from the last failed request, or null */
  error: string | null;
  /** Resets the hook state to its initial values */
  reset: () => void;
}

/**
 * Custom hook to interact with the AI Pronunciation Scoring API.
 *
 * Usage:
 * ```tsx
 * const { scoreAudio, result, isLoading, error } = usePronunciationScorer();
 * await scoreAudio(myWavBlob, "Hello world");
 * ```
 *
 * CRITICAL: This hook does NOT manually set the Content-Type header.
 * The browser must auto-set it with the correct multipart boundary.
 */
export function usePronunciationScorer(): UsePronunciationScorerReturn {
  const [result, setResult] = useState<ScoringResponse | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const reset = useCallback(() => {
    setResult(null);
    setIsLoading(false);
    setError(null);
  }, []);

  const scoreAudio = useCallback(async (
    audioBlob: Blob,
    targetText?: string,
    language?: 'en' | 'zh'
  ): Promise<ScoringResponse | null> => {
    setIsLoading(true);
    setError(null);
    setResult(null);

    try {
      if (targetText && targetText.trim() !== '') {
        const lang = language || 'en';
        const validation = validateTextInput(targetText.trim(), lang);
        if (!validation.isValid) {
          throw new Error(validation.errorMessage || 'Invalid text input.');
        }
      }

      const formData = new FormData();
      formData.append('audio_file', audioBlob, 'recording.wav');
      if (language) {
        formData.append('language', language);
      }

      if (targetText && targetText.trim() !== '') {
        formData.append('target_text', targetText.trim());
      }

      const response = await apiClient.post('/score', formData, {
        headers: {
          'Content-Type': 'multipart/form-data'
        }
      });
      const data: ScoringResponse = response.data;
      setResult(data);
      return data;

    } catch (err) {
      const message = err instanceof Error
        ? err.message
        : 'An unexpected error occurred while scoring.';
      setError(message);
      console.error('[usePronunciationScorer] Scoring failed:', err);
      return null;

    } finally {
      setIsLoading(false);
    }
  }, []);

  return { scoreAudio, result, isLoading, error, reset };
}
