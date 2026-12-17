import { Avatar } from '../components/Avatar';
import { EmptyState } from '../components/StateViews';
import { StudentPeerCard } from '../components/StudentPeerCard';
import { AppState, LearningSession, NavTab, SkillCircle, StudentPeer } from '../types';
import { calculateProfileCompletion } from '../utils/campusLogic';
import { WorkspaceModuleKey } from '../utils/workspaceResilience';

interface DashboardViewProps {
  state: AppState;
  moduleErrors?: Partial<Record<WorkspaceModuleKey, string>>;
  retryingModules?: Partial<Record<WorkspaceModuleKey, boolean>>;
  onRetryModule?: (moduleKey: WorkspaceModuleKey) => void;
  onNavigateTab: (tab: NavTab) => void;
  onOpenStudent: (peer: StudentPeer) => void;
  onSendRequest: (peerId: string) => void;
  onAcceptRequest: (peerId: string) => void;
  onOpenCircle: (circle: SkillCircle) => void;
  onOpenSession: (session: LearningSession) => void;
  onOpenScheduleModal: (defaultPartner?: string) => void;
}

function SectionInlineError({
  message,
  retrying,
  onRetry,
}: {
  message: string;
  retrying?: boolean;
  onRetry?: () => void;
}) {
  return (
    <div
      role="alert"
      className="p-gutter-md rounded border border-light-error/30 dark:border-dark-error/30 bg-light-error-container/30 dark:bg-dark-error-container/20 flex flex-wrap items-center justify-between gap-gutter-sm"
    >
      <div className="flex items-start gap-gutter-xs min-w-0">
        <span
          className="material-symbols-outlined text-title-md text-light-error dark:text-dark-error shrink-0"
          aria-hidden="true"
        >
          error_outline
        </span>
        <p className="font-body text-body-sm text-light-on-error-container dark:text-dark-on-error-container">
          {message}
        </p>
      </div>
      {onRetry && (
        <button
          type="button"
          disabled={retrying}
          onClick={onRetry}
          className="inline-flex items-center gap-1 px-gutter-sm py-1 rounded bg-light-error dark:bg-dark-error text-light-on-error dark:text-dark-on-error font-label text-label-sm disabled:opacity-60 cursor-pointer shrink-0"
        >
          <span className="material-symbols-outlined text-label-lg" aria-hidden="true">
            refresh
          </span>
          {retrying ? 'Retrying…' : 'Retry'}
        </button>
      )}
    </div>
  );
}

export function DashboardView({
  state,
  moduleErrors = {},
  retryingModules = {},
  onRetryModule,
  onNavigateTab,
  onOpenStudent,
  onSendRequest,
  onAcceptRequest,
  onOpenCircle,
  onOpenSession,
  onOpenScheduleModal,
}: DashboardViewProps) {
  const firstName = state.profile.name.split(' ')[0] || state.profile.name;
  const completion = calculateProfileCompletion(
    state.profile,
    state.teachSkills,
    state.learnSkills,
  );
  const upcomingSessions = state.sessions.filter(
    (s) => s.status === 'Confirmed' || s.status === 'Pending',
  );
  const recommendedPeers = state.peers.slice(0, 3);
  const matchedPeersCount = state.peers.filter((p) => p.matchScore > 0).length;
  const myCircles = state.circles.filter((c) => c.joined).slice(0, 2);

  return (
    <div className="flex flex-col gap-gutter-lg">
      {/* Welcome & Profile Completion Banner */}
      <section className="bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-md p-gutter-lg shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-gutter-lg">
        <div className="flex flex-col gap-gutter-xs">
          <h1 className="font-headline text-headline-lg text-light-on-surface dark:text-dark-on-surface">
            Welcome back, {firstName}
          </h1>
          <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
            You have {upcomingSessions.length} upcoming learning{' '}
            {upcomingSessions.length === 1 ? 'session' : 'sessions'} this week and{' '}
            {matchedPeersCount} active peer skill{' '}
            {matchedPeersCount === 1 ? 'match' : 'matches'}.
          </p>
        </div>

        <div className="w-full md:w-80 bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant rounded p-gutter-md flex flex-col gap-gutter-sm">
          <div className="flex items-center justify-between">
            <span className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
              Profile completion
            </span>
            <span className="font-mono text-label-md text-light-primary dark:text-dark-primary tabular-nums">
              {completion.percent}%
            </span>
          </div>
          <div className="w-full h-2 rounded-full bg-light-surface-container-highest dark:bg-dark-surface-container-highest overflow-hidden">
            <div
              className="h-full rounded-full bg-light-primary dark:bg-dark-primary transition-all duration-200"
              style={{ width: `${completion.percent}%` }}
            />
          </div>
          <div className="flex items-center justify-between gap-gutter-sm">
            <span className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {completion.nextPrompt}
            </span>
            <button
              type="button"
              onClick={() => onNavigateTab('profile')}
              className="font-label text-label-md text-light-primary dark:text-dark-primary hover:underline cursor-pointer shrink-0"
            >
              Update
            </button>
          </div>
        </div>
      </section>

      {/* Skills Summary Row (Teach & Learn) */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-gutter-lg items-stretch">
        <article className="bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-md p-gutter-lg shadow-sm flex flex-col gap-gutter-md h-full">
          <header className="flex items-center justify-between gap-gutter-sm">
            <div className="flex items-center gap-gutter-sm">
              <span
                className="material-symbols-outlined text-light-tertiary dark:text-dark-tertiary text-headline-md"
                aria-hidden="true"
              >
                school
              </span>
              <h2 className="font-title text-title-lg text-light-on-surface dark:text-dark-on-surface">
                Skills I Can Teach
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigateTab('skills')}
              className="font-label text-label-md text-light-primary dark:text-dark-primary hover:underline cursor-pointer"
            >
              Manage
            </button>
          </header>
          {moduleErrors.skills ? (
            <SectionInlineError
              message={moduleErrors.skills}
              retrying={retryingModules.skills}
              onRetry={onRetryModule ? () => onRetryModule('skills') : undefined}
            />
          ) : (
            <div className="flex flex-wrap gap-gutter-sm">
              {state.teachSkills.length === 0 ? (
                <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  No teaching skills added yet.
                </p>
              ) : (
                state.teachSkills.map((skill) => (
                  <span
                    key={skill.id}
                    className="inline-flex items-center gap-gutter-xs px-gutter-sm py-gutter-xs rounded-full bg-light-tertiary-container dark:bg-dark-tertiary-container text-light-on-tertiary-container dark:text-dark-on-tertiary-container font-label text-label-md"
                  >
                    {skill.name} · {skill.level}
                  </span>
                ))
              )}
            </div>
          )}
        </article>

        <article className="bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-md p-gutter-lg shadow-sm flex flex-col gap-gutter-md h-full">
          <header className="flex items-center justify-between gap-gutter-sm">
            <div className="flex items-center gap-gutter-sm">
              <span
                className="material-symbols-outlined text-light-secondary dark:text-dark-secondary text-headline-md"
                aria-hidden="true"
              >
                auto_stories
              </span>
              <h2 className="font-title text-title-lg text-light-on-surface dark:text-dark-on-surface">
                Skills I Want to Learn
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigateTab('skills')}
              className="font-label text-label-md text-light-primary dark:text-dark-primary hover:underline cursor-pointer"
            >
              Manage
            </button>
          </header>
          {moduleErrors.skills ? (
            <SectionInlineError
              message={moduleErrors.skills}
              retrying={retryingModules.skills}
              onRetry={onRetryModule ? () => onRetryModule('skills') : undefined}
            />
          ) : (
            <div className="flex flex-wrap gap-gutter-sm">
              {state.learnSkills.length === 0 ? (
                <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  No learning skills added yet.
                </p>
              ) : (
                state.learnSkills.map((skill) => (
                  <span
                    key={skill.id}
                    className="inline-flex items-center gap-gutter-xs px-gutter-sm py-gutter-xs rounded-full bg-light-secondary-container dark:bg-dark-secondary-container text-light-on-secondary-container dark:text-dark-on-secondary-container font-label text-label-md"
                  >
                    {skill.name} · {skill.level}
                  </span>
                ))
              )}
            </div>
          )}
        </article>
      </section>

      {/* Recommended Students (Explainable Matches) */}
      <section className="flex flex-col gap-gutter-md">
        <div className="flex items-center justify-between gap-gutter-md">
          <div>
            <h2 className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface">
              Recommended Students
            </h2>
            <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Matched by complementary skills and overlapping campus availability
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigateTab('discover')}
            className="font-label text-label-lg text-light-primary dark:text-dark-primary hover:underline cursor-pointer whitespace-nowrap"
          >
            Discover all
          </button>
        </div>

        {(moduleErrors.students || moduleErrors.matches) && (
          <SectionInlineError
            message={moduleErrors.matches || moduleErrors.students || 'Unable to load student matches.'}
            retrying={Boolean(retryingModules.matches || retryingModules.students)}
            onRetry={
              onRetryModule
                ? () => {
                    if (moduleErrors.students) onRetryModule('students');
                    if (moduleErrors.matches) onRetryModule('matches');
                  }
                : undefined
            }
          />
        )}

        {recommendedPeers.length === 0 && !moduleErrors.students && !moduleErrors.matches ? (
          <EmptyState
            icon="person_search"
            title="No peer matches yet"
            description="Add skills you can teach and want to learn so CampusCircle can match you with BCA, MCA, and BSc IT classmates."
            actionLabel="Manage My Skills"
            onAction={() => onNavigateTab('skills')}
          />
        ) : recommendedPeers.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-gutter-lg items-stretch">
            {recommendedPeers.map((peer) => (
              <StudentPeerCard
                key={peer.id}
                peer={peer}
                onOpenStudent={onOpenStudent}
                onSendRequest={onSendRequest}
                onAcceptRequest={onAcceptRequest}
                onOpenScheduleModal={onOpenScheduleModal}
                onNavigateConnections={() => onNavigateTab('connections')}
              />
            ))}
          </div>
        ) : null}
      </section>

      {/* Active Skill Circles & Upcoming Sessions */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-stretch">
        {/* Active Skill Circles */}
        <div className="lg:col-span-6 bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-md p-gutter-lg shadow-sm flex flex-col gap-gutter-md">
          <header className="flex items-center justify-between gap-gutter-sm">
            <h2 className="font-title text-title-lg text-light-on-surface dark:text-dark-on-surface">
              Active Skill Circles
            </h2>
            <button
              type="button"
              onClick={() => onNavigateTab('circles')}
              className="font-label text-label-md text-light-primary dark:text-dark-primary hover:underline cursor-pointer"
            >
              View all
            </button>
          </header>

          <div className="flex flex-col gap-gutter-md">
            {moduleErrors.circles ? (
              <SectionInlineError
                message={moduleErrors.circles}
                retrying={retryingModules.circles}
                onRetry={onRetryModule ? () => onRetryModule('circles') : undefined}
              />
            ) : myCircles.length === 0 ? (
              <EmptyState
                icon="groups"
                title="No Skill Circles joined yet"
                description="Join a campus Skill Circle to practice weekly with 3–6 peers."
                actionLabel="Browse Skill Circles"
                onAction={() => onNavigateTab('circles')}
              />
            ) : (
              myCircles.map((circle) => (
                <div
                  key={circle.id}
                  className="p-gutter-md rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container flex flex-col gap-gutter-sm"
                >
                  <div className="flex items-center justify-between gap-gutter-sm">
                    <button
                      type="button"
                      onClick={() => onOpenCircle(circle)}
                      className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface hover:text-light-primary dark:hover:text-dark-primary text-left cursor-pointer"
                    >
                      {circle.name}
                    </button>
                    <span
                      className={`inline-flex items-center px-gutter-sm py-gutter-xs rounded-full font-label text-label-sm ${
                        circle.status === 'Active'
                          ? 'bg-success-container text-on-success-container'
                          : circle.status === 'Completed'
                          ? 'bg-light-tertiary-container dark:bg-dark-tertiary-container text-light-on-tertiary-container dark:text-dark-on-tertiary-container'
                          : 'bg-warning-container text-on-warning-container'
                      }`}
                    >
                      {circle.status}
                    </span>
                  </div>
                  <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    Goal: {circle.goal}
                  </p>
                  <div className="flex items-center justify-between pt-gutter-xs gap-gutter-sm">
                    {circle.status === 'Active' ? (
                      <>
                        <div className="flex -space-x-2">
                          {circle.memberAvatars.slice(0, 4).map((member) => (
                            <Avatar
                              key={member.id || member.name}
                              name={member.name}
                              src={member.avatarUrl}
                              sizeClass="w-7 h-7"
                              borderClass="border-2 border-light-surface-container-lowest dark:border-dark-surface-container-low"
                            />
                          ))}
                        </div>
                        <button
                          type="button"
                          onClick={() => onOpenCircle(circle)}
                          className="font-mono text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-primary dark:hover:text-dark-primary tabular-nums cursor-pointer"
                        >
                          {circle.nextMeeting}
                        </button>
                      </>
                    ) : (
                      <>
                        <span className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                          {circle.nextMeeting}
                        </span>
                        <button
                          type="button"
                          onClick={() => onOpenCircle(circle)}
                          className="font-label text-label-md text-light-primary dark:text-dark-primary hover:underline cursor-pointer shrink-0"
                        >
                          {circle.status === 'Forming' ? 'Invite peer' : 'View circle'}
                        </button>
                      </>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Upcoming Sessions */}
        <div className="lg:col-span-6 bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-md p-gutter-lg shadow-sm flex flex-col gap-gutter-md">
          <header className="flex items-center justify-between gap-gutter-sm">
            <h2 className="font-title text-title-lg text-light-on-surface dark:text-dark-on-surface">
              Upcoming Sessions
            </h2>
            <button
              type="button"
              onClick={() => onOpenScheduleModal()}
              className="font-label text-label-md text-light-primary dark:text-dark-primary hover:underline cursor-pointer"
            >
              Schedule
            </button>
          </header>

          <div className="flex flex-col gap-gutter-md">
            {moduleErrors.sessions ? (
              <SectionInlineError
                message={moduleErrors.sessions}
                retrying={retryingModules.sessions}
                onRetry={onRetryModule ? () => onRetryModule('sessions') : undefined}
              />
            ) : upcomingSessions.length === 0 ? (
              <EmptyState
                icon="calendar_today"
                title="No upcoming sessions"
                description="Schedule a 1:1 skill exchange or Skill Circle meeting to keep your momentum going."
                actionLabel="Schedule Session"
                onAction={() => onOpenScheduleModal()}
              />
            ) : (
              upcomingSessions.slice(0, 3).map((session) => (
                <button
                  key={session.id}
                  type="button"
                  onClick={() => onOpenSession(session)}
                  className="w-full text-left p-gutter-md rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container hover:border-light-primary/50 dark:hover:border-dark-primary/50 transition-colors flex flex-col gap-gutter-xs cursor-pointer"
                >
                  <div className="flex items-center justify-between gap-gutter-sm w-full">
                    <h3 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
                      {session.title}
                    </h3>
                    <span className="px-gutter-sm py-gutter-xs rounded-full bg-success-container text-on-success-container font-label text-label-sm shrink-0">
                      {session.status}
                    </span>
                  </div>
                  <p className="font-mono text-label-md text-light-primary dark:text-dark-primary tabular-nums">
                    {session.dateLabel} · {session.timeRange}
                  </p>
                  <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    {session.contextLabel}
                  </p>
                </button>
              ))
            )}
          </div>
        </div>
      </section>

      {/* Learning Progress & Recent Activity */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-stretch">
        <div className="lg:col-span-7 bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-md p-gutter-lg shadow-sm flex flex-col gap-gutter-md">
          <header className="flex items-center justify-between gap-gutter-sm">
            <h2 className="font-title text-title-lg text-light-on-surface dark:text-dark-on-surface">
              Learning Progress
            </h2>
            <button
              type="button"
              onClick={() => onNavigateTab('progress')}
              className="font-label text-label-md text-light-primary dark:text-dark-primary hover:underline cursor-pointer"
            >
              Detailed stats
            </button>
          </header>

          {moduleErrors.progress && (
            <SectionInlineError
              message={moduleErrors.progress}
              retrying={retryingModules.progress}
              onRetry={onRetryModule ? () => onRetryModule('progress') : undefined}
            />
          )}

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-gutter-md">
            <div className="p-gutter-md rounded bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant">
              <p className="font-mono text-headline-lg text-light-on-surface dark:text-dark-on-surface tabular-nums">
                {state.sessionsCompletedCount}
              </p>
              <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Sessions completed
              </p>
            </div>
            <div className="p-gutter-md rounded bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant">
              <p className="font-mono text-headline-lg text-light-on-surface dark:text-dark-on-surface tabular-nums">
                {state.learningHoursCount}h
              </p>
              <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Peer learning time
              </p>
            </div>
            <div className="p-gutter-md rounded bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant">
              <p className="font-mono text-headline-lg text-light-tertiary dark:text-dark-tertiary tabular-nums">
                {state.avgPeerRating.toFixed(1)}
              </p>
              <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Avg peer rating
              </p>
            </div>
          </div>

          <div className="flex flex-col gap-gutter-md pt-gutter-xs">
            {state.skillTracks.length === 0 ? (
              <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                No skill milestone tracks yet. Create a track in Progress Tracking to log milestones.
              </p>
            ) : (
              state.skillTracks.map((track) => {
                const barColor =
                  track.accent === 'tertiary'
                    ? 'bg-light-tertiary dark:bg-dark-tertiary'
                    : track.accent === 'secondary'
                    ? 'bg-light-secondary dark:bg-dark-secondary'
                    : 'bg-light-primary dark:bg-dark-primary';
                const textColor =
                  track.accent === 'tertiary'
                    ? 'text-light-tertiary dark:text-dark-tertiary'
                    : track.accent === 'secondary'
                    ? 'text-light-secondary dark:text-dark-secondary'
                    : 'text-light-primary dark:text-dark-primary';
                return (
                  <div key={track.id} className="flex flex-col gap-gutter-xs">
                    <div className="flex items-center justify-between">
                      <span className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface">
                        {track.name}
                      </span>
                      <span className={`font-mono text-label-md tabular-nums ${textColor}`}>
                        {track.percent}%
                      </span>
                    </div>
                    <div className="w-full h-2 rounded-full bg-light-surface-container-highest dark:bg-dark-surface-container-highest overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-200 ${barColor}`}
                        style={{ width: `${track.percent}%` }}
                      />
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        <div className="lg:col-span-5 bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-md p-gutter-lg shadow-sm flex flex-col gap-gutter-md">
          <header className="flex items-center justify-between gap-gutter-sm">
            <h2 className="font-title text-title-lg text-light-on-surface dark:text-dark-on-surface">
              Recent Activity
            </h2>
          </header>

          <div className="flex flex-col gap-gutter-md">
            {state.activities.length === 0 ? (
              <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Your activity timeline will appear here as you connect with classmates, join Skill Circles, and complete sessions.
              </p>
            ) : (
              state.activities.slice(0, 5).map((act) => {
                const iconTone =
                  act.accent === 'tertiary'
                    ? 'text-light-tertiary dark:text-dark-tertiary'
                    : act.accent === 'secondary'
                    ? 'text-light-secondary dark:text-dark-secondary'
                    : 'text-light-primary dark:text-dark-primary';
                return (
                  <div key={act.id} className="flex items-start gap-gutter-sm">
                    <span
                      className={`material-symbols-outlined text-title-lg mt-0.5 flex-shrink-0 ${iconTone}`}
                      aria-hidden="true"
                    >
                      {act.icon}
                    </span>
                    <div>
                      <p className="font-body text-body-md text-light-on-surface dark:text-dark-on-surface">
                        {act.text}
                      </p>
                      <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        {act.timestamp}
                      </p>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
