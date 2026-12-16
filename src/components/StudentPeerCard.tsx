import { StudentPeer } from '../types';
import { Avatar } from './Avatar';

interface StudentPeerCardProps {
  peer: StudentPeer;
  onOpenStudent: (peer: StudentPeer) => void;
  onSendRequest: (peerId: string) => void;
  onAcceptRequest: (peerId: string) => void;
  onOpenScheduleModal: (peerName: string) => void;
  onNavigateConnections?: () => void;
  showStatsRow?: boolean;
}

function getMatchBadgeClasses(score: number, isReciprocal?: boolean): string {
  if (score <= 0) {
    return 'bg-light-surface-container dark:bg-dark-surface-container-high text-light-on-surface-variant dark:text-dark-on-surface-variant';
  }
  if (isReciprocal || score >= 65) {
    return 'bg-light-tertiary-container dark:bg-dark-tertiary-container text-light-on-tertiary-container dark:text-dark-on-tertiary-container';
  }
  return 'bg-light-secondary-container dark:bg-dark-secondary-container text-light-on-secondary-container dark:text-dark-on-secondary-container';
}

export function StudentPeerCard({
  peer,
  onOpenStudent,
  onSendRequest,
  onAcceptRequest,
  onOpenScheduleModal,
  onNavigateConnections,
  showStatsRow = false,
}: StudentPeerCardProps) {
  const canLearnFromThem = peer.matchedTheyTeachYouWant ?? [];
  const canTeachThem = peer.matchedYouTeachTheyWant ?? [];

  return (
    <article className="bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-md p-gutter-lg shadow-sm flex flex-col justify-between gap-gutter-md h-full">
      <div className="flex flex-col gap-gutter-md">
        {/* 1. Student Name, 2. Course & Academic Year, 3. Match Percentage */}
        <header className="flex items-start justify-between gap-gutter-xs">
          <button
            type="button"
            onClick={() => onOpenStudent(peer)}
            className="flex items-center gap-gutter-sm text-left cursor-pointer group min-w-0 flex-1"
          >
            <Avatar name={peer.name} src={peer.avatarUrl} sizeClass="w-11 h-11" />
            <div className="min-w-0">
              <h3 className="font-title text-title-lg text-light-on-surface dark:text-dark-on-surface group-hover:text-light-primary dark:group-hover:text-dark-primary truncate">
                {peer.name}
              </h3>
              <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
                {peer.major} · {peer.year}
              </p>
            </div>
          </button>
          <div className="flex flex-col items-end gap-1 shrink-0">
            <span
              className={`inline-flex items-center px-2 py-0.5 rounded-full font-mono text-label-sm tabular-nums whitespace-nowrap ${getMatchBadgeClasses(peer.matchScore, peer.isReciprocal)}`}
            >
              {peer.matchScore}% match
            </span>
            {peer.isReciprocal && (
              <span className="font-label text-label-sm text-light-primary dark:text-dark-primary whitespace-nowrap">
                Reciprocal swap
              </span>
            )}
          </div>
        </header>

        {/* 8. Match Explanation */}
        <div className="p-gutter-sm rounded bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant">
          <p className="font-body text-body-sm text-light-on-surface dark:text-dark-on-surface">
            {peer.matchExplanation ? (
              peer.matchExplanation
            ) : (
              <>
                {peer.matchReasonLead}
                <strong className="font-semibold">{peer.matchHighlightA}</strong>
                {peer.matchReasonMid}
                <strong className="font-semibold">{peer.matchHighlightB}</strong>.
              </>
            )}
          </p>
        </div>

        {/* 6. Skills I Can Learn From Them & 7. Skills I Can Teach Them */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-xs p-gutter-sm rounded bg-light-surface-container-low/60 dark:bg-dark-surface-container/60 border border-light-outline-variant/70 dark:border-dark-outline-variant/70">
          <div className="flex flex-col gap-1 min-w-0">
            <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              You can learn from them
            </span>
            {canLearnFromThem.length === 0 ? (
              <span className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                None matched yet
              </span>
            ) : (
              <div className="flex flex-wrap gap-1">
                {canLearnFromThem.map((pair) => (
                  <span
                    key={`learn-${pair.skill}`}
                    className="inline-flex items-center px-2 py-0.5 rounded-md leading-snug bg-light-tertiary-container dark:bg-dark-tertiary-container text-light-on-tertiary-container dark:text-dark-on-tertiary-container font-label text-label-sm"
                  >
                    {pair.skill} · {pair.peerLevel}
                  </span>
                ))}
              </div>
            )}
          </div>

          <div className="flex flex-col gap-1 min-w-0">
            <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              You can teach them
            </span>
            {canTeachThem.length === 0 ? (
              <span className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                None matched yet
              </span>
            ) : (
              <div className="flex flex-wrap gap-1">
                {canTeachThem.map((pair) => (
                  <span
                    key={`teach-${pair.skill}`}
                    className="inline-flex items-center px-2 py-0.5 rounded-md leading-snug bg-light-primary-container dark:bg-dark-primary-container text-light-on-primary-container dark:text-dark-on-primary-container font-label text-label-sm"
                  >
                    {pair.skill} · {pair.studentLevel}
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* 4. Skills They Can Teach & 5. Skills They Want to Learn */}
        <div className="flex flex-col gap-gutter-sm">
          <div className="flex flex-col gap-1">
            <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Skills they can teach
            </span>
            {peer.teaches.length === 0 ? (
              <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant italic">
                No teaching skills added yet.
              </p>
            ) : (
              <div className="flex flex-wrap gap-gutter-xs">
                {peer.teaches.map((skill) => (
                  <span
                    key={`t-${skill.name}-${skill.level}`}
                    className="px-gutter-sm py-0.5 rounded-full bg-light-tertiary-container dark:bg-dark-tertiary-container text-light-on-tertiary-container dark:text-dark-on-tertiary-container font-label text-label-sm"
                  >
                    {skill.name} · {skill.level}
                  </span>
                ))}
              </div>
            )}
          </div>

          <div className="flex flex-col gap-1">
            <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Skills they want to learn
            </span>
            {peer.wants.length === 0 ? (
              <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant italic">
                No learning skills added yet.
              </p>
            ) : (
              <div className="flex flex-wrap gap-gutter-xs">
                {peer.wants.map((skill) => (
                  <span
                    key={`w-${skill.name}-${skill.level}`}
                    className="px-gutter-sm py-0.5 rounded-full bg-light-secondary-container dark:bg-dark-secondary-container text-light-on-secondary-container dark:text-dark-on-secondary-container font-label text-label-sm"
                  >
                    {skill.name} · {skill.level}
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>

        {showStatsRow && (
          <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
            {peer.rating.toFixed(1)} rating · {peer.sessionsCompleted} sessions ·{' '}
            {peer.availability.length > 0
              ? peer.availability.slice(0, 2).join(', ')
              : 'Availability not set'}
          </p>
        )}
      </div>

      {/* 9. Send Request Button & 10. Profile Button */}
      <footer className="flex items-center gap-gutter-sm pt-gutter-sm border-t border-light-outline-variant dark:border-dark-outline-variant">
        {peer.connectionStatus === 'connected' ? (
          <button
            type="button"
            onClick={() => onOpenScheduleModal(peer.name)}
            className="flex-1 inline-flex items-center justify-center px-gutter-md py-gutter-sm rounded bg-light-tertiary-container dark:bg-dark-tertiary-container text-light-on-tertiary-container dark:text-dark-on-tertiary-container font-label text-label-lg hover:opacity-90 transition-opacity cursor-pointer"
          >
            Schedule 1:1
          </button>
        ) : peer.connectionStatus === 'sent' ? (
          <button
            type="button"
            onClick={onNavigateConnections}
            disabled={!onNavigateConnections}
            className={`flex-1 inline-flex items-center justify-center px-gutter-md py-gutter-sm rounded bg-light-surface-container dark:bg-dark-surface-container-high text-light-on-surface-variant dark:text-dark-on-surface-variant font-label text-label-lg ${
              onNavigateConnections ? 'cursor-pointer' : 'cursor-default'
            }`}
          >
            Request Sent
          </button>
        ) : peer.connectionStatus === 'incoming' ? (
          <button
            type="button"
            onClick={() => onAcceptRequest(peer.id)}
            className="flex-1 inline-flex items-center justify-center px-gutter-md py-gutter-sm rounded bg-light-tertiary dark:bg-dark-tertiary text-light-on-tertiary dark:text-dark-on-tertiary font-label text-label-lg hover:opacity-95 cursor-pointer"
          >
            Accept Request
          </button>
        ) : (
          <button
            type="button"
            onClick={() => onSendRequest(peer.id)}
            className="flex-1 inline-flex items-center justify-center px-gutter-md py-gutter-sm rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg hover:opacity-95 transition-opacity cursor-pointer"
          >
            Send Request
          </button>
        )}
        <button
          type="button"
          onClick={() => onOpenStudent(peer)}
          aria-label={`View profile for ${peer.name}`}
          className="inline-flex items-center justify-center px-gutter-md py-gutter-sm rounded bg-light-surface-container-lowest dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-lg hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-high transition-colors cursor-pointer"
        >
          Profile
        </button>
      </footer>
    </article>
  );
}
