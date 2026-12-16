import { FormEvent, useState } from 'react';
import { Avatar } from '../components/Avatar';
import { Modal } from '../components/Modal';
import { EmptyState, ErrorState } from '../components/StateViews';
import { SkillCircle } from '../types';
import { filterCircles, validateCircleForm, ValidationErrors } from '../utils/campusLogic';

interface SkillCirclesViewProps {
  circles: SkillCircle[];
  initialSearch: string;
  simulateError: boolean;
  onClearSimulatedError: () => void;
  onOpenCircle: (circle: SkillCircle) => void;
  onToggleJoinCircle: (circleId: string) => Promise<void> | void;
  onRespondInvitation?: (circleId: string, decision: 'accept' | 'decline') => Promise<void> | void;
  onCreateCircle: (input: {
    name: string;
    targetSkill: string;
    goal: string;
    description: string;
    maxMembers: number;
    location: string;
    nextMeeting: string;
    focusSkills: string[];
    isPrivate: boolean;
  }) => Promise<void> | void;
}

export function SkillCirclesView({
  circles,
  initialSearch,
  simulateError,
  onClearSimulatedError,
  onOpenCircle,
  onToggleJoinCircle,
  onRespondInvitation,
  onCreateCircle,
}: SkillCirclesViewProps) {
  const [query, setQuery] = useState(initialSearch);
  const [statusFilter, setStatusFilter] = useState<
    'All' | 'Joined' | 'Active' | 'Forming' | 'Completed'
  >('All');
  const [createOpen, setCreateOpen] = useState(false);

  const [name, setName] = useState('');
  const [goal, setGoal] = useState('');
  const [description, setDescription] = useState('');
  const [maxMembers, setMaxMembers] = useState('5');
  const [location, setLocation] = useState('Computer Lab 2');
  const [nextMeeting, setNextMeeting] = useState('Wed · 4:00 PM');
  const [focusSkillsRaw, setFocusSkillsRaw] = useState('');
  const [isPrivate, setIsPrivate] = useState(false);
  const [errors, setErrors] = useState<ValidationErrors>({});
  const [creating, setCreating] = useState(false);

  const filtered = filterCircles(circles, query, statusFilter);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const parsedMax = Number(maxMembers);
    const validation = validateCircleForm({
      name,
      goal,
      maxMembers: parsedMax,
      location,
      focusSkillsRaw,
    });
    if (Object.keys(validation).length > 0) {
      setErrors(validation);
      return;
    }

    const focusSkills = focusSkillsRaw
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    setCreating(true);
    try {
      await onCreateCircle({
        name: name.trim(),
        targetSkill: focusSkills[0] || name.trim(),
        goal: goal.trim(),
        description: description.trim() || goal.trim(),
        maxMembers: parsedMax,
        location: location.trim(),
        nextMeeting: nextMeeting.trim() || 'Needs 2 more confirmed peers to activate',
        focusSkills,
        isPrivate,
      });

      setName('');
      setGoal('');
      setDescription('');
      setFocusSkillsRaw('');
      setIsPrivate(false);
      setErrors({});
      setCreateOpen(false);
    } catch (err) {
      setErrors({
        name: err instanceof Error ? err.message : 'Unable to create Skill Circle.',
      });
    } finally {
      setCreating(false);
    }
  };

  return (
    <div className="flex flex-col gap-gutter-lg">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-md">
        <div>
          <h1 className="font-headline text-headline-lg text-light-on-surface dark:text-dark-on-surface">
            Skill Circles
          </h1>
          <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Small, goal-driven campus cohorts capped at 3–6 confirmed peers for structured weekly practice.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setErrors({});
            setCreateOpen(true);
          }}
          className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-sm rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg hover:opacity-95 cursor-pointer self-start sm:self-auto whitespace-nowrap"
        >
          <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
            group_add
          </span>
          <span>Create Skill Circle</span>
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
            aria-label="Search Skill Circles"
            placeholder="Search circles by topic, skill, or location..."
            className="w-full rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container pl-10 pr-gutter-md py-gutter-sm font-body text-body-md text-light-on-surface dark:text-dark-on-surface"
          />
        </div>

        <div className="flex flex-wrap items-center gap-1 p-1 rounded bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant">
          {(['All', 'Joined', 'Active', 'Forming', 'Completed'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setStatusFilter(tab)}
              className={`px-gutter-sm py-1.5 rounded font-label text-label-md transition-colors cursor-pointer whitespace-nowrap ${
                statusFilter === tab
                  ? 'bg-light-surface-container-lowest dark:bg-dark-surface-container-high text-light-primary dark:text-dark-primary shadow-sm'
                  : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>
      </div>

      {simulateError ? (
        <ErrorState
          title="Could not load Skill Circles"
          message="Simulated network error is active in Settings. Retry to restore campus circles."
          onRetry={onClearSimulatedError}
        />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon="groups"
          title="No Skill Circles match your filter"
          description="Try resetting your filters or start a new Skill Circle for a topic you want to practice."
          actionLabel="Create Skill Circle"
          onAction={() => setCreateOpen(true)}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-lg items-stretch">
          {filtered.map((circle) => {
            const isFull = circle.confirmedCount >= circle.maxMembers;
            return (
              <article
                key={circle.id}
                className="bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-md p-gutter-lg shadow-sm flex flex-col justify-between gap-gutter-md"
              >
                <div className="flex flex-col gap-gutter-sm">
                  <header className="flex items-start justify-between gap-gutter-sm">
                    <button
                      type="button"
                      onClick={() => onOpenCircle(circle)}
                      className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface hover:text-light-primary dark:hover:text-dark-primary text-left cursor-pointer"
                    >
                      {circle.name}
                    </button>
                    <div className="flex items-center gap-gutter-xs shrink-0">
                      {circle.isPrivate && (
                        <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-light-surface-container dark:bg-dark-surface-container-high text-light-on-surface-variant dark:text-dark-on-surface-variant font-label text-label-sm">
                          Private
                        </span>
                      )}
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
                  </header>

                  <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    {circle.description || circle.goal}
                  </p>

                  <p className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    Focus: {circle.focusSkills.join(' · ')}
                  </p>

                  <div className="flex items-center justify-between pt-gutter-xs text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    <span className="font-mono text-label-md text-light-primary dark:text-dark-primary tabular-nums">
                      {circle.confirmedCount}/{circle.maxMembers} confirmed
                      {circle.pendingInvites > 0 ? ` · ${circle.pendingInvites} invited` : ''}
                    </span>
                    <span className="truncate">{circle.location}</span>
                  </div>

                  <div className="w-full h-1.5 rounded-full bg-light-surface-container-highest dark:bg-dark-surface-container-highest overflow-hidden">
                    <div
                      className="h-full rounded-full bg-light-tertiary dark:bg-dark-tertiary"
                      style={{
                        width: `${Math.min(100, Math.round((circle.confirmedCount / circle.maxMembers) * 100))}%`,
                      }}
                    />
                  </div>
                </div>

                <footer className="flex flex-wrap items-center justify-between gap-gutter-sm pt-gutter-sm border-t border-light-outline-variant dark:border-dark-outline-variant">
                  <div className="flex -space-x-2">
                    {circle.memberAvatars.slice(0, 4).map((member) => (
                      <Avatar
                        key={member.id || member.name}
                        name={member.name}
                        src={member.avatarUrl}
                        sizeClass="w-8 h-8"
                        borderClass="border-2 border-light-surface-container-lowest dark:border-dark-surface-container-low"
                      />
                    ))}
                  </div>

                  <div className="flex flex-wrap items-center gap-gutter-sm">
                    {circle.hasPendingInvitation && onRespondInvitation ? (
                      <>
                        <button
                          type="button"
                          onClick={() => onRespondInvitation(circle.id, 'accept')}
                          className="px-gutter-md py-gutter-sm rounded bg-light-tertiary dark:bg-dark-tertiary text-light-on-tertiary dark:text-dark-on-tertiary font-label text-label-md hover:opacity-95 cursor-pointer"
                        >
                          Accept Invite
                        </button>
                        <button
                          type="button"
                          onClick={() => onRespondInvitation(circle.id, 'decline')}
                          className="px-gutter-sm py-gutter-sm rounded border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface font-label text-label-md hover:bg-light-error-container hover:text-light-on-error-container cursor-pointer"
                        >
                          Decline
                        </button>
                      </>
                    ) : circle.joined ? (
                      <button
                        type="button"
                        onClick={() => onToggleJoinCircle(circle.id)}
                        disabled={circle.isOwner}
                        title={circle.isOwner ? 'Circle owners manage membership from Circle Details' : undefined}
                        className="px-gutter-md py-gutter-sm rounded border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface font-label text-label-md hover:bg-light-error-container hover:text-light-on-error-container disabled:opacity-60 disabled:cursor-default cursor-pointer transition-colors"
                      >
                        {circle.isOwner ? 'Owner' : 'Joined'}
                      </button>
                    ) : circle.isPrivate ? (
                      <span className="px-gutter-sm py-gutter-xs font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        Invite Only
                      </span>
                    ) : circle.status === 'Completed' || isFull ? (
                      <span className="px-gutter-sm py-gutter-xs font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        {circle.status === 'Completed' ? 'Completed' : 'Full'}
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => onToggleJoinCircle(circle.id)}
                        className="px-gutter-md py-gutter-sm rounded bg-light-tertiary-container dark:bg-dark-tertiary-container text-light-on-tertiary-container dark:text-dark-on-tertiary-container font-label text-label-md hover:opacity-90 cursor-pointer transition-colors"
                      >
                        Join Circle
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => onOpenCircle(circle)}
                      aria-label={`Open details for ${circle.name}`}
                      className="px-gutter-md py-gutter-sm rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-md hover:opacity-95 cursor-pointer"
                    >
                      Open Circle
                    </button>
                  </div>
                </footer>
              </article>
            );
          })}
        </div>
      )}

      {/* Create Skill Circle Modal */}
      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Create a Skill Circle"
        subtitle="Start a small peer learning group on campus (3–6 members; activates at 3 confirmed members)"
        footer={
          <>
            <button
              type="button"
              onClick={() => setCreateOpen(false)}
              className="px-gutter-md py-gutter-sm rounded border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface font-label text-label-lg cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              form="create-circle-form"
              disabled={creating}
              className="px-gutter-md py-gutter-sm rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg hover:opacity-95 disabled:opacity-60 cursor-pointer"
            >
              {creating ? 'Creating…' : 'Create Circle'}
            </button>
          </>
        }
      >
        <form id="create-circle-form" onSubmit={handleSubmit} className="flex flex-col gap-gutter-md" noValidate>
          <div>
            <label
              htmlFor="circle-name"
              className="block font-label text-label-md text-light-on-surface dark:text-dark-on-surface mb-1"
            >
              Circle Name
            </label>
            <input
              id="circle-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g., React Frontend Peer Circle"
              className="w-full rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container px-gutter-md py-gutter-sm font-body text-body-md text-light-on-surface dark:text-dark-on-surface"
            />
            {errors.name && (
              <p role="alert" className="font-body text-body-sm text-light-error dark:text-dark-error mt-1">
                {errors.name}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="circle-goal"
              className="block font-label text-label-md text-light-on-surface dark:text-dark-on-surface mb-1"
            >
              Learning Goal
            </label>
            <input
              id="circle-goal"
              type="text"
              value={goal}
              onChange={(e) => setGoal(e.target.value)}
              placeholder="e.g., Build interactive React components together over 4 sessions"
              className="w-full rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container px-gutter-md py-gutter-sm font-body text-body-md text-light-on-surface dark:text-dark-on-surface"
            />
            {errors.goal && (
              <p role="alert" className="font-body text-body-sm text-light-error dark:text-dark-error mt-1">
                {errors.goal}
              </p>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
            <div>
              <label
                htmlFor="circle-max"
                className="block font-label text-label-md text-light-on-surface dark:text-dark-on-surface mb-1"
              >
                Max Members (3–6)
              </label>
              <input
                id="circle-max"
                type="number"
                min="3"
                max="6"
                value={maxMembers}
                onChange={(e) => setMaxMembers(e.target.value)}
                className="w-full rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container px-gutter-md py-gutter-sm font-mono text-body-md text-light-on-surface dark:text-dark-on-surface tabular-nums"
              />
              {errors.maxMembers && (
                <p role="alert" className="font-body text-body-sm text-light-error dark:text-dark-error mt-1">
                  {errors.maxMembers}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="circle-location"
                className="block font-label text-label-md text-light-on-surface dark:text-dark-on-surface mb-1"
              >
                Meeting Location
              </label>
              <input
                id="circle-location"
                type="text"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="Computer Lab 2"
                className="w-full rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container px-gutter-md py-gutter-sm font-body text-body-md text-light-on-surface dark:text-dark-on-surface"
              />
              {errors.location && (
                <p role="alert" className="font-body text-body-sm text-light-error dark:text-dark-error mt-1">
                  {errors.location}
                </p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
            <div>
              <label
                htmlFor="circle-skills"
                className="block font-label text-label-md text-light-on-surface dark:text-dark-on-surface mb-1"
              >
                Focus Skills (comma-separated)
              </label>
              <input
                id="circle-skills"
                type="text"
                value={focusSkillsRaw}
                onChange={(e) => setFocusSkillsRaw(e.target.value)}
                placeholder="React, TypeScript, Hooks"
                className="w-full rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container px-gutter-md py-gutter-sm font-body text-body-md text-light-on-surface dark:text-dark-on-surface"
              />
              {errors.focusSkillsRaw && (
                <p role="alert" className="font-body text-body-sm text-light-error dark:text-dark-error mt-1">
                  {errors.focusSkillsRaw}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="circle-meeting"
                className="block font-label text-label-md text-light-on-surface dark:text-dark-on-surface mb-1"
              >
                Target Cadence
              </label>
              <input
                id="circle-meeting"
                type="text"
                value={nextMeeting}
                onChange={(e) => setNextMeeting(e.target.value)}
                placeholder="Wed · 4:00 PM"
                className="w-full rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container px-gutter-md py-gutter-sm font-body text-body-md text-light-on-surface dark:text-dark-on-surface"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="circle-description"
              className="block font-label text-label-md text-light-on-surface dark:text-dark-on-surface mb-1"
            >
              Overview (Optional)
            </label>
            <textarea
              id="circle-description"
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Explain what members should bring to the first session"
              className="w-full rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container px-gutter-md py-gutter-sm font-body text-body-md text-light-on-surface dark:text-dark-on-surface"
            />
          </div>

          <label className="inline-flex items-center gap-gutter-sm font-body text-body-sm text-light-on-surface dark:text-dark-on-surface cursor-pointer">
            <input
              type="checkbox"
              checked={isPrivate}
              onChange={(e) => setIsPrivate(e.target.checked)}
              className="w-4 h-4 rounded border-light-outline-variant text-light-primary focus:ring-light-primary"
            />
            <span>Private circle (invitation-only — hidden from non-members)</span>
          </label>
        </form>
      </Modal>
    </div>
  );
}
