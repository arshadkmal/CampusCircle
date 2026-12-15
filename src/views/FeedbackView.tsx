import { FormEvent, useEffect, useState } from 'react';
import { Modal } from '../components/Modal';
import { EmptyState } from '../components/StateViews';
import { FeedbackEntry, LearningSession } from '../types';
import { validateFeedbackForm, ValidationErrors } from '../utils/campusLogic';

interface FeedbackViewProps {
  entries: FeedbackEntry[];
  avgPeerRating: number;
  sessions: LearningSession[];
  preselectedSessionTitle?: string;
  onClearPreselectedSession: () => void;
  onSubmitFeedback: (payload: {
    sessionTitle: string;
    partnerName: string;
    rating: number;
    comment: string;
  }) => void;
}

export function FeedbackView({
  entries,
  avgPeerRating,
  sessions,
  preselectedSessionTitle,
  onClearPreselectedSession,
  onSubmitFeedback,
}: FeedbackViewProps) {
  const [tab, setTab] = useState<'received' | 'given'>('received');
  const [modalOpen, setModalOpen] = useState(false);

  const completedSessions = sessions.filter((s) => s.status === 'Completed');
  const pendingReviewSessions = completedSessions.filter((s) => !s.feedbackSubmitted);

  const [selectedSessionTitle, setSelectedSessionTitle] = useState(
    pendingReviewSessions[0]?.title ?? completedSessions[0]?.title ?? '',
  );
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [errors, setErrors] = useState<ValidationErrors>({});

  useEffect(() => {
    if (preselectedSessionTitle) {
      setSelectedSessionTitle(preselectedSessionTitle);
      setModalOpen(true);
      onClearPreselectedSession();
    }
  }, [preselectedSessionTitle, onClearPreselectedSession]);

  const openModalForSession = (title?: string) => {
    setSelectedSessionTitle(
      title ?? pendingReviewSessions[0]?.title ?? completedSessions[0]?.title ?? '',
    );
    setRating(5);
    setComment('');
    setErrors({});
    setModalOpen(true);
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const validation = validateFeedbackForm({
      sessionTitle: selectedSessionTitle,
      rating,
      comment,
    });
    if (Object.keys(validation).length > 0) {
      setErrors(validation);
      return;
    }

    const matchedSession = sessions.find((s) => s.title === selectedSessionTitle);
    onSubmitFeedback({
      sessionTitle: selectedSessionTitle,
      partnerName: matchedSession?.partnerOrCircle ?? 'Campus Peer',
      rating,
      comment: comment.trim(),
    });
    setModalOpen(false);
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
          className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-sm rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg hover:opacity-95 cursor-pointer self-start sm:self-auto whitespace-nowrap"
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
              {avgPeerRating.toFixed(1)}
            </span>
            <span className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
              / 5.0 · {received.length} reviews received
            </span>
          </div>
        </div>

        <div className="lg:col-span-8 bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-md p-gutter-lg shadow-sm flex flex-col gap-gutter-sm">
          <h2 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
            Pending Feedback ({pendingReviewSessions.length})
          </h2>
          {pendingReviewSessions.length === 0 ? (
            <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
              You have submitted feedback for all completed sessions.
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
                    onClick={() => openModalForSession(sess.title)}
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
          actionLabel="Give Peer Feedback"
          onAction={() => openModalForSession()}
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
              className="px-gutter-md py-gutter-sm rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg hover:opacity-95 cursor-pointer"
            >
              Submit Feedback
            </button>
          </>
        }
      >
        <form id="feedback-form" onSubmit={handleSubmit} className="flex flex-col gap-gutter-md" noValidate>
          <div>
            <label
              htmlFor="feedback-session"
              className="block font-label text-label-md text-light-on-surface dark:text-dark-on-surface mb-1"
            >
              Completed Session
            </label>
            <select
              id="feedback-session"
              value={selectedSessionTitle}
              onChange={(e) => setSelectedSessionTitle(e.target.value)}
              className="w-full rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container px-gutter-md py-gutter-sm font-body text-body-md text-light-on-surface dark:text-dark-on-surface"
            >
              {completedSessions.map((s) => (
                <option key={s.id} value={s.title}>
                  {s.title} ({s.partnerOrCircle})
                </option>
              ))}
            </select>
            {errors.sessionTitle && (
              <p role="alert" className="font-body text-body-sm text-light-error dark:text-dark-error mt-1">
                {errors.sessionTitle}
              </p>
            )}
          </div>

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
              Feedback Note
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
