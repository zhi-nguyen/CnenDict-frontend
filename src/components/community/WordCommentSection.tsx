'use client';

import React, { useState, useEffect } from 'react';
import { useCommunityStore } from '@/store/useCommunityStore';
import { useAuthStore } from '@/store/useAuthStore';
import { formatDistanceToNow } from 'date-fns';
import { vi } from 'date-fns/locale';
import { ChevronDown } from 'lucide-react';
import AlertModal from '@/components/AlertModal';
import ConfirmModal from '@/components/ConfirmModal';
import { getMediaUrl } from '@/lib/mediaUtils';
import { getErrorMessage } from '@/lib/errorHelper';
import UserAvatarContainer from '@/components/UserAvatarContainer';

const COMMENTS_PAGE_SIZE = 5;

interface WordCommentSectionProps {
  wordId: string;
  lang: string;
  onReportCommentClick: (commentId: string) => void;
}

export const WordCommentSection: React.FC<WordCommentSectionProps> = ({ wordId, lang, onReportCommentClick }) => {
  const { user } = useAuthStore();
  const [submitting, setSubmitting] = useState(false);
  const [content, setContent] = useState('');
  const [visibleCommentsCount, setVisibleCommentsCount] = useState(COMMENTS_PAGE_SIZE);

  const [alertConfig, setAlertConfig] = useState<{
    isOpen: boolean;
    type: 'success' | 'error' | 'info';
    title: string;
    message: string;
  }>({
    isOpen: false,
    type: 'info',
    title: '',
    message: ''
  });

  const [confirmConfig, setConfirmConfig] = useState<{
    isOpen: boolean;
    title: string;
    message: string;
    onConfirm: () => void;
  }>({
    isOpen: false,
    title: '',
    message: '',
    onConfirm: () => {}
  });

  const comments = useCommunityStore((state) => state.wordComments);
  const fetchComments = useCommunityStore((state) => state.fetchWordComments);
  const createComment = useCommunityStore((state) => state.createWordComment);
  const deleteComment = useCommunityStore((state) => state.deleteWordComment);
  const voteComment = useCommunityStore((state) => state.voteWordComment);
  const loading = useCommunityStore((state) => state.loading);

  useEffect(() => {
    setVisibleCommentsCount(COMMENTS_PAGE_SIZE);
    fetchComments(wordId, lang);
  }, [wordId, lang, fetchComments]);

  const displayedComments = comments.slice(0, visibleCommentsCount);
  const remainingCommentsCount = comments.length - displayedComments.length;

  // Kiểm tra xem user hiện tại đã bình luận từ này chưa
  const hasUserCommented = comments.some(c => c.user?.id === user?.id);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!content.trim()) return;

    setSubmitting(true);
    try {
      await createComment(wordId, lang, content);
      setContent('');
    } catch (err: any) {
      setAlertConfig({
        isOpen: true,
        type: 'error',
        title: 'Lỗi',
        message: getErrorMessage(err, 'Không thể gửi bình luận.')
      });
    } finally {
      setContent('');
      setSubmitting(false);
    }
  };

  const handleCommentDelete = async (commentId: string) => {
    setConfirmConfig({
      isOpen: true,
      title: 'Xóa bình luận',
      message: 'Bạn có chắc muốn xóa bình luận này không?',
      onConfirm: async () => {
        setConfirmConfig(prev => ({ ...prev, isOpen: false }));
        try {
          await deleteComment(commentId);
        } catch (err) {
          setAlertConfig({
            isOpen: true,
            type: 'error',
            title: 'Lỗi',
            message: 'Không thể xóa bình luận.'
          });
        }
      }
    });
  };

  const formatTime = (dateStr: string) => {
    try {
      return formatDistanceToNow(new Date(dateStr), { addSuffix: true, locale: vi });
    } catch (e) {
      return '';
    }
  };

  return (
    <>
      <div className="mt-8 border-t border-outline/60 pt-6 flex flex-col gap-4">
      <div className="flex flex-wrap justify-between items-center gap-2">
        <h4 className="text-[13px] font-bold uppercase tracking-wider text-secondary font-lexend flex items-center gap-2">
          <span className="material-symbols-outlined text-indigo-600 text-[18px]">comment</span>
          Ý kiến cộng đồng ({comments.length})
        </h4>
        <span className="text-xs text-secondary font-inter">Xếp theo điểm vote cao nhất</span>
      </div>

      {/* Form viết bình luận (chỉ hiển thị nếu user chưa comment từ này) */}
      {!hasUserCommented ? (
        <form onSubmit={handleSubmit} className="flex gap-2.5 items-center">
          <UserAvatarContainer 
            user={user} 
            sizeClass="w-8 h-8"
          />
          <div className="flex-1 flex gap-2 min-w-0">
            <input
              type="text"
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Chia sẻ cách nhớ từ vựng này..."
              maxLength={500}
              className="flex-1 min-w-0 bg-surface border border-outline focus:border-indigo-500 rounded-xl px-3.5 py-2 text-xs text-primary placeholder:text-secondary/60 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 font-inter transition-colors"
            />
            <button
              type="submit"
              disabled={!content.trim() || submitting}
              className="bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl px-4 py-2 text-xs font-semibold active:scale-95 transition-all disabled:opacity-50 disabled:cursor-not-allowed shrink-0"
            >
              {submitting ? '...' : 'Gửi'}
            </button>
          </div>
        </form>
      ) : (
        <div className="bg-hover-bg border border-outline rounded-xl px-4 py-2.5 text-xs text-secondary font-inter text-center">
          Bạn đã đóng góp ý kiến cho từ vựng này. Bạn có thể xóa bình luận hiện tại để viết bình luận mới.
        </div>
      )}

      {/* Comments List */}
      <div className="flex flex-col gap-3">
        {comments.length === 0 ? (
          <p className="text-secondary text-xs text-center py-6 font-inter">
            Chưa có bình luận nào cho từ vựng này.
          </p>
        ) : (
          displayedComments.map((comment) => {
            const isCommentAuthor = user?.id === comment.user?.id;
            return (
              <div 
                key={comment.id} 
                className="flex gap-3 items-start p-4 bg-hover-bg border border-outline rounded-2xl hover:border-primary/30 transition-colors"
              >
                {/* Vote Control Panel (Up/Down) */}
                <div className="flex flex-col items-center gap-1 pr-1 pt-0.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => voteComment(comment.id, 1)}
                    className={`p-1 rounded-lg transition-all ${
                      comment.my_vote === 1
                        ? 'text-indigo-600 bg-indigo-50 font-bold'
                        : 'text-secondary hover:text-indigo-600 hover:bg-indigo-50'
                    }`}
                    title="Hữu ích (Upvote)"
                  >
                    <span className={`material-symbols-outlined text-[18px] leading-none block ${comment.my_vote === 1 ? 'filled' : ''}`}>thumb_up</span>
                  </button>
                  <span className={`text-xs font-bold font-inter tabular-nums ${
                    comment.score > 0 ? 'text-indigo-600' : comment.score < 0 ? 'text-rose-600' : 'text-secondary'
                  }`}>
                    {comment.score}
                  </span>
                  <button
                    type="button"
                    onClick={() => voteComment(comment.id, -1)}
                    className={`p-1 rounded-lg transition-all ${
                      comment.my_vote === -1
                        ? 'text-rose-600 bg-rose-50 font-bold'
                        : 'text-secondary hover:text-rose-600 hover:bg-rose-50'
                    }`}
                    title="Không hữu ích (Downvote)"
                  >
                    <span className={`material-symbols-outlined text-[18px] leading-none block ${comment.my_vote === -1 ? 'filled' : ''}`}>thumb_down</span>
                  </button>
                </div>

                {/* Comment Content */}
                <div className="flex-1 flex flex-col gap-1 min-w-0">
                  <div className="flex justify-between items-start gap-2">
                    <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5 min-w-0">
                      <span className="text-sm font-bold text-primary font-lexend">
                        {comment.user?.full_name || comment.user?.username || 'Cộng đồng viên'}
                      </span>
                      <span className="text-xs text-secondary font-inter">
                        {formatTime(comment.created_at)}
                      </span>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      {isCommentAuthor ? (
                        <button
                          type="button"
                          onClick={() => handleCommentDelete(comment.id)}
                          className="text-secondary hover:text-rose-600 hover:bg-rose-50 p-1 rounded-lg transition-colors"
                          title="Xóa bình luận"
                        >
                          <span className="material-symbols-outlined text-[18px] leading-none block">delete</span>
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => onReportCommentClick(comment.id)}
                          className="text-secondary hover:text-primary hover:bg-outline/40 p-1 rounded-lg transition-colors"
                          title="Báo cáo bình luận"
                        >
                          <span className="material-symbols-outlined text-[18px] leading-none block">report</span>
                        </button>
                      )}
                    </div>
                  </div>
                  <p className="text-primary/90 font-inter text-sm leading-relaxed break-words whitespace-pre-wrap">
                    {comment.content}
                  </p>
                </div>
              </div>
            );
          })
        )}
      </div>

      {remainingCommentsCount > 0 && (
        <button
          type="button"
          onClick={() => setVisibleCommentsCount((prev) => prev + COMMENTS_PAGE_SIZE)}
          className="w-full py-3 px-4 rounded-xl bg-hover-bg hover:bg-outline/20 text-primary border border-outline font-bold text-sm transition-all flex items-center justify-center gap-1.5 focus:outline-none"
        >
          <span>Hiện thêm ({remainingCommentsCount})</span>
          <ChevronDown className="w-4 h-4" />
        </button>
      )}
    </div>
      {/* Alert and Confirm Modals */}
      <AlertModal
        isOpen={alertConfig.isOpen}
        type={alertConfig.type}
        title={alertConfig.title}
        message={alertConfig.message}
        onClose={() => setAlertConfig(prev => ({ ...prev, isOpen: false }))}
      />

      <ConfirmModal
        isOpen={confirmConfig.isOpen}
        title={confirmConfig.title}
        message={confirmConfig.message}
        onConfirm={confirmConfig.onConfirm}
        onCancel={() => setConfirmConfig(prev => ({ ...prev, isOpen: false }))}
        isDestructive={true}
      />
    </>
  );
};
export default WordCommentSection;
