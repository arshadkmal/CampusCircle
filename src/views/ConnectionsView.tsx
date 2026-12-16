import { useState } from 'react';
import { Avatar } from '../components/Avatar';
import { EmptyState } from '../components/StateViews';
import { StudentPeer } from '../types';

interface ConnectionsViewProps {
  peers: StudentPeer[];
  onAcceptRequest: (peerId: string) => void;
  onDeclineRequest: (peerId: string) => void;
  onCancelRequest: (peerId: string) => void;
  onRemoveConnection: (peerId: string) => void;
  onOpenStudent: (peer: StudentPeer) => void;
  onScheduleWithPeer: (peerName: string) => void;
  onGoDiscover: () => void;
}

export function ConnectionsView({
  peers,
  onAcceptRequest,
  onDeclineRequest,
  onCancelRequest,
  onRemoveConnection,
  onOpenStudent,
  onScheduleWithPeer,
  onGoDiscover,
}: ConnectionsViewProps) {
  const [activeTab, setActiveTab] = useState<'incoming' | 'connected' | 'sent'>('incoming');

  const incoming = peers.filter((p) => p.connectionStatus === 'incoming');
  const connected = peers.filter((p) => p.connectionStatus === 'connected');
  const sent = peers.filter((p) => p.connectionStatus === 'sent');

  const tabs: { id: 'incoming' | 'connected' | 'sent'; label: string; count: number }[] = [
    { id: 'incoming', label: 'Incoming Requests', count: incoming.length },
    { id: 'connected', label: 'Connected Peers', count: connected.length },
    { id: 'sent', label: 'Sent Requests', count: sent.length },
  ];

  const activeList =
    activeTab === 'incoming' ? incoming : activeTab === 'connected' ? connected : sent;

  return (
    <div className="flex flex-col gap-gutter-lg">
      <div>
        <h1 className="font-headline text-headline-lg text-light-on-surface dark:text-dark-on-surface">
          Connections
        </h1>
        <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
          Respond to incoming skill exchange requests and manage your connected campus peers.
        </p>
      </div>

      {/* Segmented Tabs */}
      <div
        role="tablist"
        aria-label="Connection categories"
        className="flex flex-wrap gap-1 p-1 rounded-md bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant self-start"
      >
        {tabs.map((tab) => {
          const selected = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={selected}
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-sm rounded font-label text-label-md transition-colors cursor-pointer whitespace-nowrap ${
                selected
                  ? 'bg-light-surface-container-lowest dark:bg-dark-surface-container-high text-light-primary dark:text-dark-primary shadow-sm'
                  : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface'
              }`}
            >
              <span>{tab.label}</span>
              <span className="font-mono text-label-sm tabular-nums">({tab.count})</span>
            </button>
          );
        })}
      </div>

      {/* List */}
      {activeList.length === 0 ? (
        <EmptyState
          icon={activeTab === 'incoming' ? 'inbox' : 'group_add'}
          title={
            activeTab === 'incoming'
              ? 'No incoming requests'
              : activeTab === 'connected'
              ? 'No connected peers yet'
              : 'No pending sent requests'
          }
          description="Explore Discover Students to find classmates with complementary skills and send an exchange request."
          actionLabel="Discover Students"
          onAction={onGoDiscover}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-lg">
          {activeList.map((peer) => (
            <article
              key={peer.id}
              className="bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-md p-gutter-lg shadow-sm flex flex-col justify-between gap-gutter-md"
            >
              <div className="flex flex-col gap-gutter-sm">
                <div className="flex items-start justify-between gap-gutter-sm">
                  <button
                    type="button"
                    onClick={() => onOpenStudent(peer)}
                    className="flex items-center gap-gutter-sm text-left cursor-pointer group min-w-0"
                  >
                    <Avatar name={peer.name} src={peer.avatarUrl} sizeClass="w-12 h-12" />
                    <div className="min-w-0">
                      <h2 className="font-title text-title-lg text-light-on-surface dark:text-dark-on-surface group-hover:text-light-primary dark:group-hover:text-dark-primary truncate">
                        {peer.name}
                      </h2>
                      <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
                        {peer.major} · {peer.year}
                      </p>
                    </div>
                  </button>
                  <span className="font-mono text-label-sm text-light-tertiary dark:text-dark-tertiary tabular-nums shrink-0">
                    {peer.matchScore}% match
                  </span>
                </div>

                {activeTab === 'incoming' && peer.incomingNote && (
                  <p className="p-gutter-sm rounded bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant font-body text-body-sm text-light-on-surface dark:text-dark-on-surface">
                    “{peer.incomingNote}”
                  </p>
                )}

                <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Teaches: {peer.teaches.length > 0 ? peer.teaches.map((t) => t.name).join(', ') : 'Not listed'} · Wants:{' '}
                  {peer.wants.length > 0 ? peer.wants.map((w) => w.name).join(', ') : 'Not listed'}
                </p>
              </div>

              <footer className="flex flex-wrap items-center gap-gutter-sm pt-gutter-sm border-t border-light-outline-variant dark:border-dark-outline-variant">
                {activeTab === 'incoming' && (
                  <>
                    <button
                      type="button"
                      onClick={() => onAcceptRequest(peer.id)}
                      className="flex-1 py-gutter-sm px-gutter-md rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg hover:opacity-95 cursor-pointer"
                    >
                      Accept
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeclineRequest(peer.id)}
                      className="py-gutter-sm px-gutter-md rounded border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface font-label text-label-lg hover:bg-light-error-container hover:text-light-on-error-container cursor-pointer"
                    >
                      Decline
                    </button>
                  </>
                )}

                {activeTab === 'connected' && (
                  <>
                    <button
                      type="button"
                      onClick={() => onScheduleWithPeer(peer.name)}
                      className="flex-1 py-gutter-sm px-gutter-md rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg hover:opacity-95 cursor-pointer"
                    >
                      Schedule 1:1
                    </button>
                    <button
                      type="button"
                      onClick={() => onOpenStudent(peer)}
                      className="py-gutter-sm px-gutter-md rounded border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface font-label text-label-lg hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container cursor-pointer"
                    >
                      Profile
                    </button>
                    <button
                      type="button"
                      onClick={() => onRemoveConnection(peer.id)}
                      aria-label={`Remove ${peer.name} from connections`}
                      className="py-gutter-sm px-gutter-sm rounded text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-error dark:hover:text-dark-error font-label text-label-md cursor-pointer"
                    >
                      Remove
                    </button>
                  </>
                )}

                {activeTab === 'sent' && (
                  <>
                    <button
                      type="button"
                      onClick={() => onOpenStudent(peer)}
                      className="flex-1 py-gutter-sm px-gutter-md rounded border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface font-label text-label-lg hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container cursor-pointer"
                    >
                      View Profile
                    </button>
                    <button
                      type="button"
                      onClick={() => onCancelRequest(peer.id)}
                      className="py-gutter-sm px-gutter-md rounded border border-light-error/40 dark:border-dark-error/40 text-light-error dark:text-dark-error font-label text-label-lg hover:bg-light-error-container/50 cursor-pointer"
                    >
                      Cancel Request
                    </button>
                  </>
                )}
              </footer>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
