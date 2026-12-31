'use client';

import React from 'react';
import { PostDetail } from '@/components/community/PostDetail';
import { CommunityDisabledNotice } from '@/components/community/CommunityDisabledNotice';
import { useSubscriptionStore } from '@/store/useSubscriptionStore';
import { isCommunityDisabled, isCommunityEnabledForFetch } from '@/lib/communityFlag';

interface PostDetailPageProps {
  params: {
    lang: string;
    id: string;
  };
}

export default function PostDetailPage({ params }: PostDetailPageProps) {
  const lang = params.lang || 'zh';
  const postId = params.id;
  const usageData = useSubscriptionStore((state) => state.usageData);

  if (isCommunityDisabled(usageData)) {
    return <CommunityDisabledNotice lang={lang} />;
  }

  if (!isCommunityEnabledForFetch(usageData)) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center p-6">
        <div className="w-8 h-8 rounded-full border-2 border-primary/20 border-t-primary animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#0b1c30] p-4 sm:p-6 md:p-8">
      <div className="w-full max-w-2xl lg:max-w-6xl mx-auto py-4">
        <PostDetail postId={postId} lang={lang} />
      </div>
    </div>
  );
}
