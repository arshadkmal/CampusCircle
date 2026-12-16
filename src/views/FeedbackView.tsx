import { FormEvent, useEffect, useMemo, useState } from 'react';
import { Modal } from '../components/Modal';
import { EmptyState } from '../components/StateViews';
import { ApiError } from '../services/api';
import { FeedbackEntry, LearningSession } from '../types';
import { validateFeedbackForm, ValidationErrors } from '../utils/campusLogic';

export interface FeedbackSubmissionPayload {
  sessionId: string;
  toUserId?: string;
  sessionTitle: string;
  partnerName: string;
  rating: number;
  comment: string;
}

interface FeedbackViewProps {
  currentUserId?: string;
  entries: FeedbackEntry[];
  avgPeerRating: number;
  sessions: LearningSession[];
  preselectedSessionId?: string;
  onClearPreselectedSession: () => void;
  onSubmitFeedback: (payload: FeedbackSubmissionPayload) => Promise<void> | void;
}

export function FeedbackView({
  currentUserId,
  entries,
  avgPeerRating,
  sessions,
  preselectedSessionId,
  onClearPreselectedSession,
  onSubmitFeedback,
}: FeedbackViewProps) {
  const [tab, setTab] = useState<'received' | 'given'>('received');
  const [modalOpen, setModalOpen] = useState(false);

  const completedSessions = useMemo(
    () => sessions.filter((s) => s.status === 'Completed'),
    [sessions],
  );
  const pendingReviewSessions = useMemo(
    () => completedSessions.filter((s) => !s.feedbackSubmitted),
    [completedSessions],
  );

  const [selectedSessionId, setSelectedSessionId] = useState(
    pendingReviewSessions[0]?.id ?? completedSessions[0]?.id ?? '',
  );
  const [selectedRecipientId, setSelectedRecipientId] = useState('');
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [errors, setErrors] = useState<ValidationErrors>({});
  const [apiError, setApiError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const selectedSession = useMemo(
    () => completedSessions.find((s) => s.id === selectedSessionId) ?? null,
    [completedSessions, selectedSessionId],
  );

  const eligibleRecipients = useMemo(() => {
    if (!selectedSession?.participants) return [];
    return selectedSession.participants.filter((p) => p.id && p.id !== currentUserId);
  }, [selectedSession, currentUserId]);

  useEffect(() => {
    if (eligibleRecipients.length > 0) {
      if (!eligibleRecipients.some((r) => r.id === selectedRecipientId)) {
        setSelectedRecipientId(eligibleRecipients[0].id);
      }
    } else {
      setSelectedRecipientId('');
    }
  }, [eligibleRecipients, selectedRecipientId]);

  useEffect(() => {
    if (preselectedSessionId) {
      const target =
        completedSessions.find((s) => s.id === preselectedSessionId) ??
        completedSessions.find((s) => s.title === preselectedSessionId);
      if (target) {
        setSelectedSessionId(target.id);
      }
      setRating(5);
      setComment('');
      setErrors({});
      setApiError('');
      setModalOpen(true);
      onClearPreselectedSession();
    }
  }, [preselectedSessionId, completedSessions, onClearPreselectedSession]);

  const openModalForSession = (sessionId?: string) => {
    const nextId =
      sessionId ?? pendingReviewSessions[0]?.id ?? completedSessions[0]?.id ?? '';
    setSelectedSessionId(nextId);
    setRating(5);
    setComment('');
    setErrors({});
    setApiError('');
    setModalOpen(true);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setApiError('');

    const validation = validateFeedbackForm({
      sessionTitle: selectedSession?.title ?? '',
      rating,
      comment,
    });
    if (!selectedSession) {
      validation.sessionTitle = 'Select a completed learning session first.';
    }
    if (eligibleRecipients.length > 0 && !selectedRecipientId) {
      validation.recipient = 'Select a peer participant to review.';
    }
    if (Object.keys(validation).length > 0) {
      setErrors(validation);
      return;
    }

    const recipient = eligibleRecipients.find((r) => r.id === selectedRecipientId);
    setErrors({});
    setSubmitting(true);
    try {
      await onSubmitFeedback({
        sessionId: selectedSession!.id,
        toUserId: recipient?.id,
        sessionTitle: selectedSession!.title,
        partnerName: recipient?.name ?? selectedSession!.partnerOrCircle ?? 'Campus Peer',
        rating,
        comment: comment.trim(),
      });
      setModalOpen(false);
    } catch (err) {
      setApiError(
        err instanceof ApiError
          ? err.message
          : err instanceof Error
            ? err.message
            : 'Unable to submit feedback.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  const received = entries.filter((e) => e.direction === 'received');
  const given = entries.filter((e) => e.direction === 'given');
  const activeEntries = tab === 'received' ? received : given;

  return (
    <div className="flex flex-col gap-gutter-lg">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-md">
        <div>
          <h1 className="font-headline text-headline-lg text-light-on-surface dark:text-dark-on-surface">
            Peer Feedback
          </h1>
          <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Build campus trust through constructive reviews after each completed exchange.
          </p>
        </div>

        <button
          type="button"
          onClick={() => openModalForSession()}
          disabled={completedSessions.length === 0}
          className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-sm rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg hover:opacity-95 cursor-pointer self-start sm:self-auto whitespace-nowrap disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
            rate_review
          </span>
          <span>Give Peer Feedback</span>
        </button>
      </div>

      {/* Summary & Pending Prompts */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg">
        <div className="lg:col-span-4 bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-md p-gutter-lg shadow-sm flex flex-col justify-center gap-gutter-xs">
          <p className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Your Average Peer Rating
          </p>
          <div className="flex items-baseline gap-gutter-sm">
            <span className="font-mono text-display-md text-light-tertiary dark:text-dark-tertiary tabular-nums">
              {avgPeerRating > 0 ? avgPeerRating.toFixed(1) : '—'}
            </span>
            <span className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
              / 5.0 · {received.length} review{received.length === 1 ? '' : 's'} received
            </span>
          </div>
        </div>

        <div className="lg:col-span-8 bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-md p-gutter-lg shadow-sm flex flex-col gap-gutter-sm">
          <h2 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
            Pending Feedback ({pendingReviewSessions.length})
          </h2>
          {pendingReviewSessions.length === 0 ? (
            <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {completedSessions.length === 0
                ? 'Complete a learning session first to unlock peer feedback.'
                : 'You have submitted feedback for all completed sessions.'}
            </p>
          ) : (
            <div className="flex flex-col gap-gutter-sm">
              {pendingReviewSessions.map((sess) => (
                <div
                  key={sess.id}
                  className="p-gutter-sm rounded bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-sm"
                >
                  <div>
                    <p className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
                      {sess.title}
                    </p>
                    <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      With {sess.partnerOrCircle} · {sess.dateLabel}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => openModalForSession(sess.id)}
                    className="px-gutter-md py-1.5 rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-md hover:opacity-95 cursor-pointer shrink-0 self-start sm:self-auto"
                  >
                    Write Review
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Tabs */}
      <div className="flex items-center gap-1 p-1 rounded-md bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant self-start">
        <button
          type="button"
          onClick={() => setTab('received')}
          className={`px-gutter-md py-gutter-sm rounded font-label text-label-md cursor-pointer ${
            tab === 'received'
              ? 'bg-light-surface-container-lowest dark:bg-dark-surface-container-high text-light-primary dark:text-dark-primary shadow-sm'
              : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
          }`}
        >
          Received ({received.length})
        </button>
        <button
          type="button"
          onClick={() => setTab('given')}
          className={`px-gutter-md py-gutter-sm rounded font-label text-label-md cursor-pointer ${
            tab === 'given'
              ? 'bg-light-surface-container-lowest dark:bg-dark-surface-container-high text-light-primary dark:text-dark-primary shadow-sm'
              : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
          }`}
        >
          Given ({given.length})
        </button>
      </div>

      {activeEntries.length === 0 ? (
        <EmptyState
          icon="rate_review"
          title="No feedback entries yet"
          description="Complete a learning session and exchange structured peer feedback."
          actionLabel={completedSessions.length > 0 ? 'Give Peer Feedback' : undefined}
          onAction={completedSessions.length > 0 ? () => openModalForSession() : undefined}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-lg">
          {activeEntries.map((entry) => (
            <article
              key={entry.id}
              className="bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-md p-gutter-lg shadow-sm flex flex-col gap-gutter-sm"
            >
              <div className="flex items-start justify-between gap-gutter-sm">
                <div>
                  <h3 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
                    {entry.fromName}
                  </h3>
                  <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    {entry.fromRole}
                  </p>
                </div>
                <span className="font-mono text-title-md text-light-tertiary dark:text-dark-tertiary tabular-nums">
                  {entry.rating.toFixed(1)} / 5.0
                </span>
              </div>
              <p className="font-label text-label-md text-light-primary dark:text-dark-primary">
                Session: {entry.sessionTitle}
              </p>
              <p className="font-body text-body-md text-light-on-surface dark:text-dark-on-surface">
                “{entry.comment}”
              </p>
              <p className="font-body text-body-sm text-light-outline dark:text-dark-outline pt-1">
                {entry.date}
              </p>
            </article>
          ))}
        </div>
      )}

      {/* Feedback Submission Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Submit Peer Feedback"
        subtitle="Share specific, helpful notes about what went well"
        footer={
          <>
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="px-gutter-md py-gutter-sm rounded border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface font-label text-label-lg cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              form="feedback-form"
              disabled={submitting || completedSessions.length === 0}
              className="px-gutter-md py-gutter-sm rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg hover:opacity-95 cursor-pointer disabled:opacity-60"
            >
              {submitting ? 'Submitting…' : 'Submit Feedback'}
            </button>
          </>
        }
      >
        <form id="feedback-form" onSubmit={handleSubmit} className="flex flex-col gap-gutter-md" noValidate>
          {apiError && (
            <div
              role="alert"
              className="p-gutter-sm rounded bg-light-error-container/60 dark:bg-dark-error-container/40 border border-light-error/30 text-light-error dark:text-dark-error font-body text-body-sm"
            >
              {apiError}
            </div>
          )}

          <div>
            <label
              htmlFor="feedback-session"
              className="block font-label text-label-md text-light-on-surface dark:text-dark-on-surface mb-1"
            >
              Completed Session
            </label>
            <select
              id="feedback-session"
              value={selectedSessionId}
              onChange={(e) => setSelectedSessionId(e.target.value)}
              className="w-full rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container px-gutter-md py-gutter-sm font-body text-body-md text-light-on-surface dark:text-dark-on-surface"
            >
              {completedSessions.length === 0 ? (
                <option value="">No completed sessions yet</option>
              ) : (
                completedSessions.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.title} ({s.partnerOrCircle})
                  </option>
                ))
              )}
            </select>
            {errors.sessionTitle && (
              <p role="alert" className="font-body text-body-sm text-light-error dark:text-dark-error mt-1">
                {errors.sessionTitle}
              </p>
            )}
          </div>

          {eligibleRecipients.length > 0 && (
            <div>
              <label
                htmlFor="feedback-recipient"
                className="block font-label text-label-md text-light-on-surface dark:text-dark-on-surface mb-1"
              >
                Peer to Review
              </label>
              <select
                id="feedback-recipient"
                value={selectedRecipientId}
                onChange={(e) => setSelectedRecipientId(e.target.value)}
                className="w-full rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container px-gutter-md py-gutter-sm font-body text-body-md text-light-on-surface dark:text-dark-on-surface"
              >
                {eligibleRecipients.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                    {p.course ? ` (${p.course})` : ''}
                  </option>
                ))}
              </select>
              {errors.recipient && (
                <p role="alert" className="font-body text-body-sm text-light-error dark:text-dark-error mt-1">
                  {errors.recipient}
                </p>
              )}
            </div>
          )}

          <div>
            <span className="block font-label text-label-md text-light-on-surface dark:text-dark-on-surface mb-1">
              Rating ({rating} / 5)
            </span>
            <div className="flex items-center gap-gutter-xs">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  onClick={() => setRating(star)}
                  aria-label={`Rate ${star} out of 5 stars`}
                  className={`w-10 h-10 rounded border flex items-center justify-center cursor-pointer transition-colors ${
                    star <= rating
                      ? 'bg-light-primary-container dark:bg-dark-primary-container border-light-primary text-light-primary dark:text-dark-primary'
                      : 'border-light-outline-variant dark:border-dark-outline-variant text-light-outline'
                  }`}
                >
                  <span className="material-symbols-outlined text-headline-md" aria-hidden="true">
                    star
                  </span>
                </button>
              ))}
            </div>
            {errors.rating && (
              <p role="alert" className="font-body text-body-sm text-light-error dark:text-dark-error mt-1">
                {errors.rating}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="feedback-comment"
              className="block font-label text-label-md text-light-on-surface dark:text-dark-on-surface mb-1"
            >
              Feedback Note (min 10 characters)
            </label>
            <textarea
              id="feedback-comment"
              rows={4}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="What was most helpful during this session?"
              className="w-full rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container px-gutter-md py-gutter-sm font-body text-body-md text-light-on-surface dark:text-dark-on-surface"
            />
            {errors.comment && (
              <p role="alert" className="font-body text-body-sm text-light-error dark:text-dark-error mt-1">
                {errors.comment}
              </p>
            )}
          </div>
        </form>
      </Modal>
    </div>
  );
}
