'use client';

import React from 'react';

interface TargetTextInputProps {
  targetText: string;
  onTextChange: (e: React.ChangeEvent<HTMLTextAreaElement>) => void;
  isBusy: boolean;
}

/**
 * Target text input for Chinese pronunciation practice.
 */
export default function TargetTextInput({
  targetText,
  onTextChange,
  isBusy,
}: TargetTextInputProps) {
  return (
    <div>
      <div className="flex items-end justify-between mb-2">
        <label
          htmlFor="target-text"
          className="block text-sm font-semibold text-primary"
        >
          目标文本
          <span className="font-normal text-secondary ml-2">
            (để trống = chế độ tự do)
          </span>
        </label>
      </div>

      <textarea
        id="target-text"
        rows={3}
        value={targetText}
        onChange={onTextChange}
        disabled={isBusy}
        placeholder="例如：今天天气很好，我想出去散步。"
        className="w-full rounded-xl border border-outline bg-hover-bg px-4 py-3 text-sm text-primary
                   placeholder:text-secondary/50 focus:outline-none focus:ring-2
                   focus:ring-[var(--accent-gradient-start)] focus:border-transparent
                   resize-none transition-shadow disabled:opacity-50"
      />

      <p className="mt-1.5 text-xs text-secondary">
        {targetText.trim()
          ? '📖 Chế độ Read-Aloud — Chấm điểm GOP từng ký tự'
          : '🎤 Chế độ tự do — Nhận diện giọng nói + điểm lưu loát'}
      </p>
    </div>
  );
}
