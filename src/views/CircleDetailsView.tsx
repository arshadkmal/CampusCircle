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
  onToggleJoinCircle: (circleId: string) => Promise<void> | void;
  onRespondInvitation?: (circleId: string, decision: 'accept' | 'decline') => Promise<void> | void;
  onCompleteCircle?: (circleId: string) => Promise<void> | void;
  onInvitePeer: (circleId: string, peerId: string, peerName: string) => Promise<void> | void;
  onAddNote: (circleId: string, content: string) => Promise<void> | void;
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
  onRespondInvitation,
  onCompleteCircle,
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
    (s) =>
      (s.circleId && s.circleId === circle.id) ||
      s.partnerOrCircle.toLowerCase() === circle.name.toLowerCase(),
  );

  const confirmedIds = new Set(circle.memberAvatars.map((m) => m.id).filter(Boolean));
  const pendingInviteIds = new Set(
    (circle.invitations ?? []).filter((i) => i.status === 'pending').map((i) => i.userId),
  );

  const invitablePeers = peers.filter((peer) => {
    if (confirmedIds.has(peer.id) || pendingInviteIds.has(peer.id)) return false;
    return !circle.memberAvatars.some(
      (m) => !m.id && m.name.toLowerCase().startsWith(peer.name.split(' ')[0].toLowerCase()),
    );
  });

  const pendingInvitations = (circle.invitations ?? []).filter((inv) => inv.status === 'pending');
  const canSchedule = circle.joined && circle.status === 'Active' && circle.confirmedCount >= (circle.minMembers ?? 3);

  const handlePostNote = async (e: FormEvent) => {
    e.preventDefault();
    if (noteInput.trim().length < 5) {
      setNoteError('Write at least 5 characters before posting to the circle.');
      return;
    }
    setNoteError('');
    await onAddNote(circle.id, noteInput.trim());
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

      {/* Pending Invitation Banner */}
      {circle.hasPendingInvitation && onRespondInvitation && (
        <section className="bg-light-primary-container/60 dark:bg-dark-primary-container/40 border border-light-primary/40 dark:border-dark-primary/40 rounded-md p-gutter-md flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-md">
          <div>
            <p className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
              You have been invited to join {circle.name}
            </p>
            <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Accept to become a confirmed member ({circle.confirmedCount}/{circle.maxMembers} confirmed).
            </p>
          </div>
          <div className="flex items-center gap-gutter-sm shrink-0">
            <button
              type="button"
              onClick={() => onRespondInvitation(circle.id, 'accept')}
              className="px-gutter-md py-gutter-sm rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-md hover:opacity-95 cursor-pointer"
            >
              Accept Invitation
            </button>
            <button
              type="button"
              onClick={() => onRespondInvitation(circle.id, 'decline')}
              className="px-gutter-md py-gutter-sm rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface font-label text-label-md hover:bg-light-error-container hover:text-light-on-error-container cursor-pointer"
            >
              Decline
            </button>
          </div>
        </section>
      )}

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
                    : circle.status === 'Completed'
                    ? 'bg-light-tertiary-container dark:bg-dark-tertiary-container text-light-on-tertiary-container dark:text-dark-on-tertiary-container'
                    : 'bg-warning-container text-on-warning-container'
                }`}
              >
                {circle.status}
              </span>
              {circle.isPrivate && (
                <span className="inline-flex items-center px-gutter-sm py-gutter-xs rounded-full bg-light-surface-container dark:bg-dark-surface-container-high text-light-on-surface-variant dark:text-dark-on-surface-variant font-label text-label-sm">
                  Invite-only
                </span>
              )}
            </div>
            <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {circle.description || circle.goal}
            </p>
            <p className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant pt-1">
              Focus skills: {circle.focusSkills.join(' · ')}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-gutter-sm shrink-0">
            {circle.joined && circle.status !== 'Completed' && circle.confirmedCount < circle.maxMembers && (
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
            )}
            <button
              type="button"
              disabled={!canSchedule}
              title={
                canSchedule
                  ? 'Schedule a group learning session'
                  : 'Circle must be Active with at least 3 confirmed members to schedule sessions'
              }
              onClick={() => onScheduleCircleSession(circle.name)}
              className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-sm rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-md hover:opacity-95 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
            >
              <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
                calendar_add_on
              </span>
              <span>Schedule Session</span>
            </button>
            {circle.isOwner && circle.status === 'Active' && onCompleteCircle && (
              <button
                type="button"
                onClick={() => onCompleteCircle(circle.id)}
                className="px-gutter-md py-gutter-sm rounded border border-light-tertiary/40 text-light-tertiary dark:text-dark-tertiary font-label text-label-md hover:bg-light-tertiary-container/40 cursor-pointer"
              >
                Mark Completed
              </button>
            )}
            {!circle.isOwner && (!circle.isPrivate || circle.joined) && circle.status !== 'Completed' && (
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
            )}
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
            <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant mt-1">
              {circle.status === 'Forming'
                ? `Needs ${Math.max(0, (circle.minMembers ?? 3) - circle.confirmedCount)} more confirmed member(s) to activate.`
                : circle.pendingInvites > 0
                ? `${circle.pendingInvites} pending peer invite${circle.pendingInvites > 1 ? 's' : ''} (not counted as confirmed)`
                : 'Active cohort (3–6 confirmed members)'}
            </p>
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
              {canSchedule && (
                <button
                  type="button"
                  onClick={() => onScheduleCircleSession(circle.name)}
                  className="font-label text-label-md text-light-primary dark:text-dark-primary hover:underline cursor-pointer"
                >
                  + Add session
                </button>
              )}
            </header>

            {circleSessions.length === 0 ? (
              <EmptyState
                icon="calendar_today"
                title="No sessions booked for this circle yet"
                description={
                  canSchedule
                    ? 'Schedule the next hands-on session so confirmed members can attend.'
                    : 'Sessions unlock once at least 3 confirmed members have joined and the circle is Active.'
                }
                actionLabel={canSchedule ? 'Schedule Circle Session' : undefined}
                onAction={canSchedule ? () => onScheduleCircleSession(circle.name) : undefined}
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
              Shared Agenda &amp; Notes
            </h2>

            {circle.joined && (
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
            )}

            <div className="flex flex-col gap-gutter-sm pt-gutter-sm border-t border-light-outline-variant dark:border-dark-outline-variant">
              {!circle.notes || circle.notes.length === 0 ? (
                <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant text-center py-gutter-md">
                  No shared notes yet. {circle.joined ? 'Post the first agenda item above.' : ''}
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

        {/* Right: Confirmed Members & Pending Invitations */}
        <aside className="lg:col-span-4 flex flex-col gap-gutter-lg">
          <div className="bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-md p-gutter-lg shadow-sm flex flex-col gap-gutter-md">
            <div className="flex items-center justify-between">
              <h2 className="font-title text-title-lg text-light-on-surface dark:text-dark-on-surface">
                Confirmed Members ({circle.confirmedCount}/{circle.maxMembers})
              </h2>
              {circle.joined && circle.status !== 'Completed' && circle.confirmedCount < circle.maxMembers && (
                <button
                  type="button"
                  onClick={() => setInviteOpen(true)}
                  className="font-label text-label-md text-light-primary dark:text-dark-primary hover:underline cursor-pointer"
                >
                  Invite
                </button>
              )}
            </div>

            <ul className="flex flex-col gap-gutter-sm">
              {circle.memberAvatars.map((member) => {
                const matchedPeer = peers.find(
                  (p) =>
                    (member.id && p.id === member.id) ||
                    p.name.toLowerCase().startsWith(member.name.split(' ')[0].toLowerCase()),
                );
                return (
                  <li
                    key={member.id || member.name}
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
          </div>

          {pendingInvitations.length > 0 && (
            <div className="bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-md p-gutter-lg shadow-sm flex flex-col gap-gutter-md">
              <h2 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
                Pending Invitations ({pendingInvitations.length})
              </h2>
              <ul className="flex flex-col gap-gutter-sm">
                {pendingInvitations.map((inv) => (
                  <li
                    key={inv.userId}
                    className="flex items-center justify-between gap-gutter-sm p-gutter-sm rounded bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant"
                  >
                    <div className="flex items-center gap-gutter-sm min-w-0">
                      <Avatar name={inv.userName} src={inv.userAvatarUrl} sizeClass="w-8 h-8" />
                      <div className="min-w-0">
                        <p className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface truncate">
                          {inv.userName}
                        </p>
                        <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                          Invited · awaiting response
                        </p>
                      </div>
                    </div>
                    <span className="px-2 py-0.5 rounded-full bg-warning-container text-on-warning-container font-label text-label-sm shrink-0">
                      Pending
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </aside>
      </div>

      {/* Invite Peer Modal */}
      <Modal
        open={inviteOpen}
        onClose={() => setInviteOpen(false)}
        title={`Invite a Peer to ${circle.name}`}
        subtitle="Send a Skill Circle invitation to a matching classmate (pending invites do not count until accepted)"
      >
        {invitablePeers.length === 0 ? (
          <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
            All peers in your directory are already confirmed members or have pending invitations.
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
                      {peer.teaches.length > 0
                        ? `Teaches: ${peer.teaches.map((t) => t.name).join(', ')}`
                        : `${peer.major} · ${peer.year}`}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    await onInvitePeer(circle.id, peer.id, peer.name);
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
