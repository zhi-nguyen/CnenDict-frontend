'use client';

import React from 'react';
import Link from 'next/link';
import { COMMUNITY_DISABLED_MESSAGE } from '@/lib/communityFlag';

interface CommunityDisabledNoticeProps {
  lang: string;
}

export function CommunityDisabledNotice({ lang }: CommunityDisabledNoticeProps) {
  return (
    <div className="min-h-[60vh] flex items-center justify-center p-6">
      <div className="w-full max-w-md bg-white border border-[#E2E8F0] rounded-3xl p-8 shadow-sm text-center flex flex-col items-center gap-4">
        <div className="w-16 h-16 rounded-2xl bg-slate-100 text-slate-500 flex items-center justify-center">
          <span className="material-symbols-outlined text-4xl">groups</span>
        </div>
        <h1 className="text-xl font-bold font-lexend text-[#1d2b3e]">
          {COMMUNITY_DISABLED_MESSAGE}
        </h1>
        <p className="text-sm text-[#44474c]">
          Tính năng cộng đồng, bảng xếp hạng và bình luận hiện đang tạm đóng. Vui lòng quay lại sau.
        </p>
        <Link
          href={`/${lang}/study`}
          className="mt-2 inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-primary text-white text-sm font-semibold hover:opacity-90 transition-opacity"
        >
          <span className="material-symbols-outlined text-[18px]">menu_book</span>
          Quay lại học tập
        </Link>
      </div>
    </div>
  );
}
