import { LearningSession } from '../types';
import { Modal } from './Modal';

interface SessionDetailModalProps {
  session: LearningSession | null;
  onClose: () => void;
  onCompleteSession: (sessionId: string) => void;
  onCancelSession: (sessionId: string) => void;
  onOpenFeedback: (sessionTitle: string) => void;
}

export function SessionDetailModal({
  session,
  onClose,
  onCompleteSession,
  onCancelSession,
  onOpenFeedback,
}: SessionDetailModalProps) {
  if (!session) return null;

  const statusTone =
    session.status === 'Confirmed'
      ? 'bg-success-container text-on-success-container'
      : session.status === 'Completed'
      ? 'bg-light-tertiary-container dark:bg-dark-tertiary-container text-light-on-tertiary-container dark:text-dark-on-tertiary-container'
      : session.status === 'Cancelled'
      ? 'bg-light-error-container dark:bg-dark-error-container text-light-on-error-container dark:text-dark-on-error-container'
      : 'bg-warning-container text-on-warning-container';

  return (
    <Modal
      open={Boolean(session)}
      onClose={onClose}
      title={session.title}
      subtitle={session.contextLabel}
      footer={
        <>
          <button
            type="button"
            onClick={onClose}
            className="px-gutter-md py-gutter-sm rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low text-light-on-surface dark:text-dark-on-surface font-label text-label-lg hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container cursor-pointer"
          >
            Close
          </button>
          {(session.status === 'Confirmed' || session.status === 'Pending') && (
            <>
              <button
                type="button"
                onClick={() => {
                  onCancelSession(session.id);
                  onClose();
                }}
                className="px-gutter-md py-gutter-sm rounded border border-light-error/40 dark:border-dark-error/40 text-light-error dark:text-dark-error font-label text-label-lg hover:bg-light-error-container/50 dark:hover:bg-dark-error-container/40 cursor-pointer"
              >
                Cancel Session
              </button>
              <button
                type="button"
                onClick={() => {
                  onCompleteSession(session.id);
                  onClose();
                }}
                className="px-gutter-md py-gutter-sm rounded bg-light-tertiary dark:bg-dark-tertiary text-light-on-tertiary dark:text-dark-on-tertiary font-label text-label-lg hover:opacity-95 cursor-pointer"
              >
                Mark Completed
              </button>
            </>
          )}
          {session.status === 'Completed' && !session.feedbackSubmitted && (
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenFeedback(session.title);
              }}
              className="px-gutter-md py-gutter-sm rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg hover:opacity-95 cursor-pointer"
            >
              Leave Peer Feedback
            </button>
          )}
        </>
      }
    >
      <div className="flex flex-col gap-gutter-md">
        <div className="flex items-center justify-between gap-gutter-sm">
          <span className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
            {session.type ?? 'Peer Session'}
          </span>
          <span className={`px-gutter-sm py-gutter-xs rounded-full font-label text-label-sm ${statusTone}`}>
            {session.status}
          </span>
        </div>

        <dl className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md p-gutter-md rounded bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant">
          <div>
            <dt className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Date & Time
            </dt>
            <dd className="font-mono text-label-md text-light-primary dark:text-dark-primary tabular-nums mt-0.5">
              {session.dateLabel} · {session.timeRange}
            </dd>
          </div>
          <div>
            <dt className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Location
            </dt>
            <dd className="font-body text-body-md text-light-on-surface dark:text-dark-on-surface mt-0.5">
              {session.location}
            </dd>
          </div>
          <div>
            <dt className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
              With
            </dt>
            <dd className="font-body text-body-md text-light-on-surface dark:text-dark-on-surface mt-0.5">
              {session.partnerOrCircle}
            </dd>
          </div>
          <div>
            <dt className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Duration
            </dt>
            <dd className="font-mono text-label-md text-light-on-surface dark:text-dark-on-surface tabular-nums mt-0.5">
              {session.durationHours}h
            </dd>
          </div>
        </dl>

        <div>
          <h3 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface mb-1">
            Session Agenda
          </h3>
          <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
            {session.agenda ||
              'Bring your laptop and questions for collaborative peer practice and live walkthroughs.'}
          </p>
        </div>

        {session.status === 'Completed' && (
          <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Feedback status:{' '}
            <strong className="text-light-on-surface dark:text-dark-on-surface">
              {session.feedbackSubmitted ? 'Submitted' : 'Pending your review'}
            </strong>
          </p>
        )}
      </div>
    </Modal>
  );
}
