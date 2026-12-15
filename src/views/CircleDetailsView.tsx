import { FormEvent, useState } from 'react';
import { Avatar } from '../components/Avatar';
import { Modal } from '../components/Modal';
import { EmptyState } from '../components/StateViews';
import { LearningSession, SkillCircle, StudentPeer } from '../types';

interface CircleDetailsViewProps {
  circle: SkillCircle;
  peers: StudentPeer[];
  sessions: LearningSession[];
  onBack: () => void;
  onToggleJoinCircle: (circleId: string) => void;
  onInvitePeer: (circleId: string, peerName: string) => void;
  onAddNote: (circleId: string, content: string) => void;
  onOpenStudent: (peer: StudentPeer) => void;
  onOpenSession: (session: LearningSession) => void;
  onScheduleCircleSession: (circleName: string) => void;
}

export function CircleDetailsView({
  circle,
  peers,
  sessions,
  onBack,
  onToggleJoinCircle,
  onInvitePeer,
  onAddNote,
  onOpenStudent,
  onOpenSession,
  onScheduleCircleSession,
}: CircleDetailsViewProps) {
  const [noteInput, setNoteInput] = useState('');
  const [noteError, setNoteError] = useState('');
  const [inviteOpen, setInviteOpen] = useState(false);

  const circleSessions = sessions.filter(
    (s) => s.partnerOrCircle.toLowerCase() === circle.name.toLowerCase(),
  );

  const invitablePeers = peers.filter(
    (peer) =>
      !circle.memberAvatars.some((m) =>
        m.name.toLowerCase().startsWith(peer.name.split(' ')[0].toLowerCase()),
      ),
  );

  const handlePostNote = (e: FormEvent) => {
    e.preventDefault();
    if (noteInput.trim().length < 5) {
      setNoteError('Write at least 5 characters before posting to the circle.');
      return;
    }
    setNoteError('');
    onAddNote(circle.id, noteInput.trim());
    setNoteInput('');
  };

  const capacityPercent = Math.min(
    100,
    Math.round((circle.confirmedCount / circle.maxMembers) * 100),
  );

  return (
    <div className="flex flex-col gap-gutter-lg">
      {/* Breadcrumb & Back */}
      <div className="flex items-center gap-gutter-sm">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-gutter-xs font-label text-label-md text-light-primary dark:text-dark-primary hover:underline cursor-pointer"
        >
          <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
            arrow_back
          </span>
          <span>Back to Skill Circles</span>
        </button>
      </div>

      {/* Circle Header Card */}
      <section className="bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-md p-gutter-lg shadow-sm flex flex-col gap-gutter-md">
        <div className="flex flex-col md:flex-row md:items-start justify-between gap-gutter-md">
          <div className="flex flex-col gap-gutter-xs max-w-2xl">
            <div className="flex flex-wrap items-center gap-gutter-sm">
              <h1 className="font-headline text-headline-lg text-light-on-surface dark:text-dark-on-surface">
                {circle.name}
              </h1>
              <span
                className={`inline-flex items-center px-gutter-sm py-gutter-xs rounded-full font-label text-label-sm ${
                  circle.status === 'Active'
                    ? 'bg-success-container text-on-success-container'
                    : 'bg-warning-container text-on-warning-container'
                }`}
              >
                {circle.status}
              </span>
            </div>
            <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {circle.description || circle.goal}
            </p>
            <p className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant pt-1">
              Focus skills: {circle.focusSkills.join(' · ')}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-gutter-sm shrink-0">
            <button
              type="button"
              onClick={() => setInviteOpen(true)}
              className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-sm rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface font-label text-label-md hover:bg-light-surface-container-low cursor-pointer"
            >
              <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
                person_add
              </span>
              <span>Invite Peer</span>
            </button>
            <button
              type="button"
              onClick={() => onScheduleCircleSession(circle.name)}
              className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-sm rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-md hover:opacity-95 cursor-pointer"
            >
              <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
                calendar_add_on
              </span>
              <span>Schedule Session</span>
            </button>
            <button
              type="button"
              onClick={() => onToggleJoinCircle(circle.id)}
              className={`px-gutter-md py-gutter-sm rounded font-label text-label-md cursor-pointer ${
                circle.joined
                  ? 'border border-light-error/40 text-light-error dark:text-dark-error hover:bg-light-error-container/40'
                  : 'bg-light-tertiary dark:bg-dark-tertiary text-light-on-tertiary dark:text-dark-on-tertiary hover:opacity-95'
              }`}
            >
              {circle.joined ? 'Leave Circle' : 'Join Circle'}
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-gutter-md pt-gutter-md border-t border-light-outline-variant dark:border-dark-outline-variant">
          <div className="p-gutter-md rounded bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant">
            <p className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Next Meeting
            </p>
            <p className="font-mono text-label-md text-light-primary dark:text-dark-primary mt-1 tabular-nums">
              {circle.nextMeeting}
            </p>
          </div>
          <div className="p-gutter-md rounded bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant">
            <p className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Campus Location
            </p>
            <p className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface mt-1">
              {circle.location}
            </p>
          </div>
          <div className="p-gutter-md rounded bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant">
            <div className="flex items-center justify-between">
              <p className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Confirmed Capacity
              </p>
              <p className="font-mono text-label-md text-light-tertiary dark:text-dark-tertiary tabular-nums">
                {circle.confirmedCount}/{circle.maxMembers}
              </p>
            </div>
            <div className="w-full h-2 rounded-full bg-light-surface-container-highest dark:bg-dark-surface-container-highest overflow-hidden mt-2">
              <div
                className="h-full rounded-full bg-light-tertiary dark:bg-dark-tertiary"
                style={{ width: `${capacityPercent}%` }}
              />
            </div>
            {circle.pendingInvites > 0 && (
              <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant mt-1">
                {circle.pendingInvites} pending peer invite{circle.pendingInvites > 1 ? 's' : ''}
              </p>
            )}
          </div>
        </div>
      </section>

      {/* Main Detail Split: Discussion & Sessions + Members Roster */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-start">
        {/* Left: Circle Discussion & Scheduled Sessions */}
        <div className="lg:col-span-8 flex flex-col gap-gutter-lg">
          {/* Scheduled Sessions */}
          <section className="bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-md p-gutter-lg shadow-sm flex flex-col gap-gutter-md">
            <header className="flex items-center justify-between">
              <h2 className="font-title text-title-lg text-light-on-surface dark:text-dark-on-surface">
                Circle Sessions ({circleSessions.length})
              </h2>
              <button
                type="button"
                onClick={() => onScheduleCircleSession(circle.name)}
                className="font-label text-label-md text-light-primary dark:text-dark-primary hover:underline cursor-pointer"
              >
                + Add session
              </button>
            </header>

            {circleSessions.length === 0 ? (
              <EmptyState
                icon="calendar_today"
                title="No sessions booked for this circle yet"
                description="Schedule the next hands-on session so confirmed members can RSVP."
                actionLabel="Schedule Circle Session"
                onAction={() => onScheduleCircleSession(circle.name)}
              />
            ) : (
              <div className="flex flex-col gap-gutter-sm">
                {circleSessions.map((session) => (
                  <button
                    key={session.id}
                    type="button"
                    onClick={() => onOpenSession(session)}
                    className="w-full text-left p-gutter-md rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container hover:border-light-primary/50 cursor-pointer flex flex-col gap-1"
                  >
                    <div className="flex items-center justify-between gap-gutter-sm">
                      <h3 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
                        {session.title}
                      </h3>
                      <span className="px-gutter-sm py-gutter-xs rounded-full bg-success-container text-on-success-container font-label text-label-sm">
                        {session.status}
                      </span>
                    </div>
                    <p className="font-mono text-label-md text-light-primary dark:text-dark-primary tabular-nums">
                      {session.dateLabel} · {session.timeRange}
                    </p>
                    <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      {session.location} · {session.agenda}
                    </p>
                  </button>
                ))}
              </div>
            )}
          </section>

          {/* Circle Notes & Discussion */}
          <section className="bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-md p-gutter-lg shadow-sm flex flex-col gap-gutter-md">
            <h2 className="font-title text-title-lg text-light-on-surface dark:text-dark-on-surface">
              Shared Agenda & Notes
            </h2>

            <form onSubmit={handlePostNote} className="flex flex-col gap-gutter-sm" noValidate>
              <label htmlFor="circle-note-input" className="sr-only">
                Post a note or agenda item
              </label>
              <textarea
                id="circle-note-input"
                rows={2}
                value={noteInput}
                onChange={(e) => {
                  setNoteInput(e.target.value);
                  if (noteError) setNoteError('');
                }}
                placeholder="Share a prep note, resource link, or agenda topic with circle members..."
                className="w-full rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container px-gutter-md py-gutter-sm font-body text-body-md text-light-on-surface dark:text-dark-on-surface"
              />
              {noteError && (
                <p role="alert" className="font-body text-body-sm text-light-error dark:text-dark-error">
                  {noteError}
                </p>
              )}
              <div className="flex justify-end">
                <button
                  type="submit"
                  className="px-gutter-md py-gutter-sm rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-md hover:opacity-95 cursor-pointer"
                >
                  Post Note
                </button>
              </div>
            </form>

            <div className="flex flex-col gap-gutter-sm pt-gutter-sm border-t border-light-outline-variant dark:border-dark-outline-variant">
              {!circle.notes || circle.notes.length === 0 ? (
                <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant text-center py-gutter-md">
                  No shared notes yet. Post the first agenda item above.
                </p>
              ) : (
                circle.notes.map((note) => (
                  <article
                    key={note.id}
                    className="p-gutter-md rounded bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant"
                  >
                    <div className="flex items-center justify-between gap-gutter-sm mb-1">
                      <span className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
                        {note.authorName}
                      </span>
                      <span className="font-body text-body-sm text-light-outline dark:text-dark-outline">
                        {note.timestamp}
                      </span>
                    </div>
                    <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      {note.content}
                    </p>
                  </article>
                ))
              )}
            </div>
          </section>
        </div>

        {/* Right: Members Roster */}
        <aside className="lg:col-span-4 bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-md p-gutter-lg shadow-sm flex flex-col gap-gutter-md">
          <div className="flex items-center justify-between">
            <h2 className="font-title text-title-lg text-light-on-surface dark:text-dark-on-surface">
              Members ({circle.memberAvatars.length})
            </h2>
            <button
              type="button"
              onClick={() => setInviteOpen(true)}
              className="font-label text-label-md text-light-primary dark:text-dark-primary hover:underline cursor-pointer"
            >
              Invite
            </button>
          </div>

          <ul className="flex flex-col gap-gutter-sm">
            {circle.memberAvatars.map((member) => {
              const matchedPeer = peers.find((p) =>
                p.name.toLowerCase().startsWith(member.name.split(' ')[0].toLowerCase()),
              );
              return (
                <li
                  key={member.name}
                  className="flex items-center justify-between gap-gutter-sm p-gutter-sm rounded bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant"
                >
                  <div className="flex items-center gap-gutter-sm min-w-0">
                    <Avatar name={member.name} src={member.avatarUrl} sizeClass="w-9 h-9" />
                    <div className="min-w-0">
                      <p className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface truncate">
                        {member.name}
                      </p>
                      <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        {member.role ?? 'Member'}
                      </p>
                    </div>
                  </div>
                  {matchedPeer && (
                    <button
                      type="button"
                      onClick={() => onOpenStudent(matchedPeer)}
                      className="font-label text-label-md text-light-primary dark:text-dark-primary hover:underline cursor-pointer shrink-0"
                    >
                      View
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
        </aside>
      </div>

      {/* Invite Peer Modal */}
      <Modal
        open={inviteOpen}
        onClose={() => setInviteOpen(false)}
        title={`Invite a Peer to ${circle.name}`}
        subtitle="Send a Skill Circle invitation to a matching classmate"
      >
        {invitablePeers.length === 0 ? (
          <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
            All peers in your directory are already members of this Skill Circle.
          </p>
        ) : (
          <ul className="flex flex-col gap-gutter-sm">
            {invitablePeers.map((peer) => (
              <li
                key={peer.id}
                className="flex items-center justify-between gap-gutter-sm p-gutter-sm rounded bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant"
              >
                <div className="flex items-center gap-gutter-sm min-w-0">
                  <Avatar name={peer.name} src={peer.avatarUrl} sizeClass="w-9 h-9" />
                  <div className="min-w-0">
                    <p className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface truncate">
                      {peer.name}
                    </p>
                    <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
                      Teaches: {peer.teaches.map((t) => t.name).join(', ')}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    onInvitePeer(circle.id, peer.name);
                    setInviteOpen(false);
                  }}
                  className="px-gutter-sm py-1.5 rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-md hover:opacity-95 cursor-pointer shrink-0"
                >
                  Send Invite
                </button>
              </li>
            ))}
          </ul>
        )}
      </Modal>
    </div>
  );
}
