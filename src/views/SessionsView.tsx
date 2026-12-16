import { useState } from 'react';
import { EmptyState } from '../components/StateViews';
import { LearningSession } from '../types';

interface SessionsViewProps {
  sessions: LearningSession[];
  onOpenSession: (session: LearningSession) => void;
  onOpenScheduleModal: () => void;
  onConfirmSession?: (sessionId: string) => void;
  onCompleteSession: (sessionId: string) => void;
  onOpenFeedback: (sessionId: string) => void;
}

export function SessionsView({
  sessions,
  onOpenSession,
  onOpenScheduleModal,
  onConfirmSession,
  onCompleteSession,
  onOpenFeedback,
}: SessionsViewProps) {
  const [filter, setFilter] = useState<'Upcoming' | 'Completed' | 'All'>('All');
  const [query, setQuery] = useState('');

  const filtered = sessions.filter((session) => {
    if (filter === 'Upcoming' && session.status !== 'Confirmed' && session.status !== 'Pending') {
      return false;
    }
    if (filter === 'Completed' && session.status !== 'Completed') {
      return false;
    }
    const q = query.trim().toLowerCase();
    if (q) {
      const hay = `${session.title} ${session.partnerOrCircle} ${session.location} ${session.contextLabel}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  return (
    <div className="flex flex-col gap-gutter-lg">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-md">
        <div>
          <h1 className="font-headline text-headline-lg text-light-on-surface dark:text-dark-on-surface">
            Learning Sessions
          </h1>
          <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Review upcoming 1:1 skill exchanges and Skill Circle meetings, or log completed sessions.
          </p>
        </div>

        <button
          type="button"
          onClick={onOpenScheduleModal}
          className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-sm rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg hover:opacity-95 cursor-pointer self-start sm:self-auto whitespace-nowrap"
        >
          <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
            calendar_add_on
          </span>
          <span>Schedule Session</span>
        </button>
      </div>

      {/* Filter Toolbar */}
      <div className="bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-md p-gutter-md flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-gutter-md">
        <div className="relative flex-1 max-w-md">
          <span
            className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-light-outline dark:text-dark-outline text-title-lg pointer-events-none"
            aria-hidden="true"
          >
            search
          </span>
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            aria-label="Search learning sessions"
            placeholder="Search by topic, peer, circle, or building..."
            className="w-full rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container pl-10 pr-gutter-md py-gutter-sm font-body text-body-md text-light-on-surface dark:text-dark-on-surface"
          />
        </div>

        <div className="flex items-center gap-1 p-1 rounded bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant">
          {(['All', 'Upcoming', 'Completed'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setFilter(tab)}
              className={`px-gutter-sm py-1.5 rounded font-label text-label-md transition-colors cursor-pointer whitespace-nowrap ${
                filter === tab
                  ? 'bg-light-surface-container-lowest dark:bg-dark-surface-container-high text-light-primary dark:text-dark-primary shadow-sm'
                  : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon="calendar_today"
          title="No sessions found"
          description="Schedule a new 1:1 skill exchange or Skill Circle study session."
          actionLabel="Schedule Session"
          onAction={onOpenScheduleModal}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-lg">
          {filtered.map((session) => {
            const badgeTone =
              session.status === 'Confirmed'
                ? 'bg-success-container text-on-success-container'
                : session.status === 'Completed'
                ? 'bg-light-tertiary-container dark:bg-dark-tertiary-container text-light-on-tertiary-container dark:text-dark-on-tertiary-container'
                : session.status === 'Cancelled'
                ? 'bg-light-error-container dark:bg-dark-error-container text-light-on-error-container dark:text-dark-on-error-container'
                : 'bg-warning-container text-on-warning-container';

            return (
              <article
                key={session.id}
                className="bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-md p-gutter-lg shadow-sm flex flex-col justify-between gap-gutter-md"
              >
                <div className="flex flex-col gap-gutter-xs">
                  <div className="flex items-start justify-between gap-gutter-sm">
                    <button
                      type="button"
                      onClick={() => onOpenSession(session)}
                      className="font-title text-title-lg text-light-on-surface dark:text-dark-on-surface hover:text-light-primary dark:hover:text-dark-primary text-left cursor-pointer"
                    >
                      {session.title}
                    </button>
                    <span className={`px-gutter-sm py-gutter-xs rounded-full font-label text-label-sm shrink-0 ${badgeTone}`}>
                      {session.status}
                    </span>
                  </div>

                  <p className="font-mono text-label-md text-light-primary dark:text-dark-primary tabular-nums">
                    {session.dateLabel} · {session.timeRange} · {session.durationHours}h
                  </p>
                  <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    {session.contextLabel}
                  </p>
                  {session.agenda && (
                    <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant pt-1">
                      {session.agenda}
                    </p>
                  )}
                </div>

                <footer className="flex flex-wrap items-center justify-between gap-gutter-sm pt-gutter-sm border-t border-light-outline-variant dark:border-dark-outline-variant">
                  <button
                    type="button"
                    onClick={() => onOpenSession(session)}
                    className="font-label text-label-md text-light-primary dark:text-dark-primary hover:underline cursor-pointer"
                  >
                    Session Details
                  </button>

                  <div className="flex items-center gap-gutter-sm">
                    {session.status === 'Pending' && onConfirmSession && (
                      <button
                        type="button"
                        onClick={() => onConfirmSession(session.id)}
                        className="px-gutter-sm py-1.5 rounded bg-light-secondary-container dark:bg-dark-secondary-container text-light-on-secondary-container dark:text-dark-on-secondary-container font-label text-label-md hover:opacity-90 cursor-pointer"
                      >
                        Confirm
                      </button>
                    )}
                    {(session.status === 'Confirmed' || session.status === 'Pending') && (
                      <button
                        type="button"
                        onClick={() => onCompleteSession(session.id)}
                        className="px-gutter-sm py-1.5 rounded bg-light-tertiary-container dark:bg-dark-tertiary-container text-light-on-tertiary-container dark:text-dark-on-tertiary-container font-label text-label-md hover:opacity-90 cursor-pointer"
                      >
                        Mark Completed
                      </button>
                    )}
                    {session.status === 'Completed' && !session.feedbackSubmitted && (
                      <button
                        type="button"
                        onClick={() => onOpenFeedback(session.id)}
                        className="px-gutter-sm py-1.5 rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-md hover:opacity-95 cursor-pointer"
                      >
                        Leave Feedback
                      </button>
                    )}
                  </div>
                </footer>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
