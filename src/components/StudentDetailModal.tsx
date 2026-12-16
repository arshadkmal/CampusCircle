import { StudentPeer } from '../types';
import { Avatar } from './Avatar';
import { Modal } from './Modal';

interface StudentDetailModalProps {
  peer: StudentPeer | null;
  onClose: () => void;
  onSendRequest: (peerId: string) => void;
  onAcceptRequest: (peerId: string) => void;
  onCancelRequest: (peerId: string) => void;
  onScheduleWithPeer: (peerName: string) => void;
}

export function StudentDetailModal({
  peer,
  onClose,
  onSendRequest,
  onAcceptRequest,
  onCancelRequest,
  onScheduleWithPeer,
}: StudentDetailModalProps) {
  if (!peer) return null;

  return (
    <Modal
      open={Boolean(peer)}
      onClose={onClose}
      title={peer.name}
      subtitle={`${peer.major} · ${peer.year} · ${peer.university}`}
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
          {peer.connectionStatus === 'none' && (
            <button
              type="button"
              onClick={() => onSendRequest(peer.id)}
              className="px-gutter-md py-gutter-sm rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg hover:opacity-95 cursor-pointer"
            >
              Send Connection Request
            </button>
          )}
          {peer.connectionStatus === 'sent' && (
            <button
              type="button"
              onClick={() => onCancelRequest(peer.id)}
              className="px-gutter-md py-gutter-sm rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface font-label text-label-lg hover:bg-light-error-container hover:text-light-on-error-container cursor-pointer"
            >
              Cancel Request
            </button>
          )}
          {peer.connectionStatus === 'incoming' && (
            <button
              type="button"
              onClick={() => onAcceptRequest(peer.id)}
              className="px-gutter-md py-gutter-sm rounded bg-light-tertiary dark:bg-dark-tertiary text-light-on-tertiary dark:text-dark-on-tertiary font-label text-label-lg hover:opacity-95 cursor-pointer"
            >
              Accept Request
            </button>
          )}
          {peer.connectionStatus === 'connected' && (
            <button
              type="button"
              onClick={() => {
                onClose();
                onScheduleWithPeer(peer.name);
              }}
              className="px-gutter-md py-gutter-sm rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg hover:opacity-95 cursor-pointer"
            >
              Schedule 1:1 Session
            </button>
          )}
        </>
      }
    >
      <div className="flex flex-col gap-gutter-lg">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-md">
          <div className="flex items-center gap-gutter-md">
            <Avatar name={peer.name} src={peer.avatarUrl} sizeClass="w-16 h-16" />
            <div>
              <div className="flex flex-wrap items-center gap-gutter-sm">
                <span className="font-mono text-label-md text-light-tertiary dark:text-dark-tertiary tabular-nums">
                  {peer.matchScore}% match
                </span>
                <span aria-hidden="true" className="text-light-outline">·</span>
                <span className="font-mono text-label-md text-light-on-surface dark:text-dark-on-surface tabular-nums">
                  {peer.rating.toFixed(1)} rating
                </span>
                <span aria-hidden="true" className="text-light-outline">·</span>
                <span className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                  {peer.sessionsCompleted} sessions completed
                </span>
              </div>
              <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant mt-1">
                Status:{' '}
                <strong className="font-semibold text-light-on-surface dark:text-dark-on-surface">
                  {peer.connectionStatus === 'connected'
                    ? 'Connected peer'
                    : peer.connectionStatus === 'sent'
                    ? 'Request sent'
                    : peer.connectionStatus === 'incoming'
                    ? 'Sent you a request'
                    : 'Not connected yet'}
                </strong>
              </p>
            </div>
          </div>
        </div>

        <div className="p-gutter-md rounded bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant flex flex-col gap-gutter-xs">
          <div className="flex items-center justify-between gap-gutter-sm">
            <p className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Why you match
            </p>
            {peer.isReciprocal && (
              <span className="px-gutter-sm py-0.5 rounded-full bg-light-primary-container dark:bg-dark-primary-container text-light-on-primary-container dark:text-dark-on-primary-container font-label text-label-sm">
                Reciprocal Skill Swap
              </span>
            )}
          </div>
          <p className="font-body text-body-md text-light-on-surface dark:text-dark-on-surface">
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
          {((peer.matchedTheyTeachYouWant && peer.matchedTheyTeachYouWant.length > 0) ||
            (peer.matchedYouTeachTheyWant && peer.matchedYouTeachTheyWant.length > 0)) && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-sm border-t border-light-outline-variant/60 dark:border-dark-outline-variant/60 pt-2 mt-1">
              <div>
                <p className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant mb-1">
                  Skills you can learn from them
                </p>
                {peer.matchedTheyTeachYouWant && peer.matchedTheyTeachYouWant.length > 0 ? (
                  <div className="flex flex-wrap gap-1">
                    {peer.matchedTheyTeachYouWant.map((pair) => (
                      <span
                        key={`m-learn-${pair.skill}`}
                        className="px-2 py-0.5 rounded-full bg-light-tertiary-container dark:bg-dark-tertiary-container text-light-on-tertiary-container dark:text-dark-on-tertiary-container font-label text-label-sm"
                      >
                        {pair.skill} · {pair.peerLevel}
                      </span>
                    ))}
                  </div>
                ) : (
                  <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    None matched yet
                  </p>
                )}
              </div>
              <div>
                <p className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant mb-1">
                  Skills you can teach them
                </p>
                {peer.matchedYouTeachTheyWant && peer.matchedYouTeachTheyWant.length > 0 ? (
                  <div className="flex flex-wrap gap-1">
                    {peer.matchedYouTeachTheyWant.map((pair) => (
                      <span
                        key={`m-teach-${pair.skill}`}
                        className="px-2 py-0.5 rounded-full bg-light-primary-container dark:bg-dark-primary-container text-light-on-primary-container dark:text-dark-on-primary-container font-label text-label-sm"
                      >
                        {pair.skill} · {pair.studentLevel}
                      </span>
                    ))}
                  </div>
                ) : (
                  <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    None matched yet
                  </p>
                )}
              </div>
            </div>
          )}
          {peer.matchReasons && peer.matchReasons.length > 0 && (
            <ul className="mt-1 flex flex-col gap-1 border-t border-light-outline-variant/60 dark:border-dark-outline-variant/60 pt-2">
              {peer.matchReasons.map((reason) => (
                <li
                  key={reason.factor}
                  className="flex items-center justify-between gap-gutter-sm font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant"
                >
                  <span>{reason.detail}</span>
                  <span className="font-mono text-label-sm text-light-tertiary dark:text-dark-tertiary shrink-0">
                    +{reason.points}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div>
          <h3 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface mb-1">
            About
          </h3>
          <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
            {peer.bio || 'No student bio added yet.'}
          </p>
        </div>

        {peer.incomingNote && peer.connectionStatus === 'incoming' && (
          <div className="p-gutter-md rounded bg-light-primary-container/40 dark:bg-dark-primary-container/25 border border-light-primary/25 dark:border-dark-primary/30">
            <p className="font-label text-label-md text-light-primary dark:text-dark-primary mb-1">
              Note from {peer.name}
            </p>
            <p className="font-body text-body-md text-light-on-surface dark:text-dark-on-surface">
              “{peer.incomingNote}”
            </p>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
          <div className="p-gutter-md rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container">
            <h4 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface mb-gutter-sm">
              Skills They Can Teach
            </h4>
            {peer.teaches.length === 0 ? (
              <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                No teaching skills added yet.
              </p>
            ) : (
              <ul className="flex flex-col gap-gutter-xs">
                {peer.teaches.map((skill) => (
                  <li
                    key={skill.name}
                    className="flex items-center justify-between font-body text-body-md text-light-on-surface dark:text-dark-on-surface"
                  >
                    <span>{skill.name}</span>
                    <span className="font-label text-label-md text-light-tertiary dark:text-dark-tertiary">
                      {skill.level}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="p-gutter-md rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container">
            <h4 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface mb-gutter-sm">
              Skills They Want to Learn
            </h4>
            {peer.wants.length === 0 ? (
              <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                No learning skills added yet.
              </p>
            ) : (
              <ul className="flex flex-col gap-gutter-xs">
                {peer.wants.map((skill) => (
                  <li
                    key={skill.name}
                    className="flex items-center justify-between font-body text-body-md text-light-on-surface dark:text-dark-on-surface"
                  >
                    <span>{skill.name}</span>
                    <span className="font-label text-label-md text-light-secondary dark:text-dark-secondary">
                      {skill.level}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        <div>
          <h4 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface mb-1">
            Campus Availability
          </h4>
          <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
            {peer.availability.length > 0 ? peer.availability.join(' · ') : 'Availability not set yet.'}
          </p>
        </div>
      </div>
    </Modal>
  );
}
