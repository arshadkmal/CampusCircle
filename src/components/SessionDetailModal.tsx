import { FormEvent, useState } from 'react';
import { LearningSession } from '../types';
import { Modal } from './Modal';

interface SessionDetailModalProps {
  session: LearningSession | null;
  onClose: () => void;
  onConfirmSession?: (sessionId: string) => Promise<void> | void;
  onCompleteSession: (sessionId: string, completionSummary?: string) => Promise<void> | void;
  onCancelSession: (sessionId: string) => Promise<void> | void;
  onRecordProgress?: (
    sessionId: string,
    summary: string,
    skillsPracticed: string[],
  ) => Promise<void> | void;
  onOpenFeedback: (sessionId: string) => void;
}

export function SessionDetailModal({
  session,
  onClose,
  onConfirmSession,
  onCompleteSession,
  onCancelSession,
  onRecordProgress,
  onOpenFeedback,
}: SessionDetailModalProps) {
  const [progressSummary, setProgressSummary] = useState('');
  const [skillsInput, setSkillsInput] = useState('');
  const [progressError, setProgressError] = useState('');
  const [savingNote, setSavingNote] = useState(false);

  if (!session) return null;

  const statusTone =
    session.status === 'Confirmed'
      ? 'bg-success-container text-on-success-container'
      : session.status === 'Completed'
      ? 'bg-light-tertiary-container dark:bg-dark-tertiary-container text-light-on-tertiary-container dark:text-dark-on-tertiary-container'
      : session.status === 'Cancelled'
      ? 'bg-light-error-container dark:bg-dark-error-container text-light-on-error-container dark:text-dark-on-error-container'
      : 'bg-warning-container text-on-warning-container';

  const handleRecordNote = async (e: FormEvent) => {
    e.preventDefault();
    if (!onRecordProgress) return;
    if (progressSummary.trim().length < 5) {
      setProgressError('Write at least 5 characters summarizing session progress.');
      return;
    }
    setProgressError('');
    setSavingNote(true);
    try {
      const skills = skillsInput
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
      await onRecordProgress(session.id, progressSummary.trim(), skills);
      setProgressSummary('');
      setSkillsInput('');
    } finally {
      setSavingNote(false);
    }
  };

  return (
    <Modal
      open={Boolean(session)}
      onClose={onClose}
      title={session.title}
      subtitle={session.contextLabel}
      size="lg"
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
                onClick={async () => {
                  await onCancelSession(session.id);
                  onClose();
                }}
                className="px-gutter-md py-gutter-sm rounded border border-light-error/40 dark:border-dark-error/40 text-light-error dark:text-dark-error font-label text-label-lg hover:bg-light-error-container/50 dark:hover:bg-dark-error-container/40 cursor-pointer"
              >
                Cancel Session
              </button>
              {session.status === 'Pending' && onConfirmSession && (
                <button
                  type="button"
                  onClick={async () => {
                    await onConfirmSession(session.id);
                  }}
                  className="px-gutter-md py-gutter-sm rounded bg-light-secondary dark:bg-dark-secondary text-light-on-secondary dark:text-dark-on-secondary font-label text-label-lg hover:opacity-95 cursor-pointer"
                >
                  Confirm Session
                </button>
              )}
              <button
                type="button"
                onClick={async () => {
                  await onCompleteSession(session.id);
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
                onOpenFeedback(session.id);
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
              Date &amp; Time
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

        {session.participants && session.participants.length > 0 && (
          <div>
            <h3 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface mb-1">
              Participants ({session.participants.length})
            </h3>
            <div className="flex flex-wrap gap-gutter-xs">
              {session.participants.map((p) => (
                <span
                  key={p.id}
                  className="px-gutter-sm py-gutter-xs rounded-full bg-light-surface-container dark:bg-dark-surface-container-high text-light-on-surface dark:text-dark-on-surface font-label text-label-sm"
                >
                  {p.name}
                  {p.course ? ` · ${p.course}` : ''}
                </span>
              ))}
            </div>
          </div>
        )}

        <div>
          <h3 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface mb-1">
            Session Agenda
          </h3>
          <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
            {session.agenda ||
              'Bring your laptop and questions for collaborative peer practice and live walkthroughs.'}
          </p>
        </div>

        {session.status !== 'Cancelled' && onRecordProgress && (
          <div className="pt-gutter-sm border-t border-light-outline-variant dark:border-dark-outline-variant flex flex-col gap-gutter-sm">
            <h3 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
              Session Progress Log
            </h3>
            {session.progressNotes && session.progressNotes.length > 0 && (
              <ul className="flex flex-col gap-gutter-xs">
                {session.progressNotes.map((note) => (
                  <li
                    key={note.id}
                    className="p-gutter-sm rounded bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant"
                  >
                    <p className="font-body text-body-sm text-light-on-surface dark:text-dark-on-surface">
                      <strong className="font-semibold">{note.authorName}:</strong> {note.summary}
                    </p>
                    {note.skillsPracticed.length > 0 && (
                      <p className="font-label text-label-sm text-light-primary dark:text-dark-primary mt-0.5">
                        Skills practiced: {note.skillsPracticed.join(', ')}
                      </p>
                    )}
                  </li>
                ))}
              </ul>
            )}
            <form onSubmit={handleRecordNote} className="flex flex-col gap-gutter-xs">
              <textarea
                rows={2}
                value={progressSummary}
                onChange={(e) => {
                  setProgressSummary(e.target.value);
                  if (progressError) setProgressError('');
                }}
                placeholder="Log what your group covered or practiced in this session..."
                className="w-full rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container px-gutter-sm py-gutter-xs font-body text-body-sm text-light-on-surface dark:text-dark-on-surface"
              />
              <div className="flex flex-col sm:flex-row gap-gutter-xs">
                <input
                  type="text"
                  value={skillsInput}
                  onChange={(e) => setSkillsInput(e.target.value)}
                  placeholder="Skills practiced (comma-separated, e.g., React, Hooks)"
                  className="flex-1 rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container px-gutter-sm py-1.5 font-body text-body-sm text-light-on-surface dark:text-dark-on-surface"
                />
                <button
                  type="submit"
                  disabled={savingNote}
                  className="px-gutter-md py-1.5 rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-md hover:opacity-95 disabled:opacity-60 cursor-pointer shrink-0"
                >
                  {savingNote ? 'Saving…' : 'Record Progress'}
                </button>
              </div>
              {progressError && (
                <p role="alert" className="font-body text-body-sm text-light-error dark:text-dark-error">
                  {progressError}
                </p>
              )}
            </form>
          </div>
        )}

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
