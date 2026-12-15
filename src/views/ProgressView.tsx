import { FormEvent, useState } from 'react';
import { Modal } from '../components/Modal';
import { LearningSession, SkillTrack } from '../types';

interface ProgressViewProps {
  sessionsCompletedCount: number;
  learningHoursCount: number;
  avgPeerRating: number;
  skillTracks: SkillTrack[];
  completedSessions: LearningSession[];
  onToggleMilestone: (trackId: string, milestoneId: string) => void;
  onAddTrack: (name: string, accent: SkillTrack['accent'], milestones: string[]) => void;
}

const WEEKLY_HOURS = [
  { week: 'Wk 1', hours: 2.0 },
  { week: 'Wk 2', hours: 3.5 },
  { week: 'Wk 3', hours: 2.5 },
  { week: 'Wk 4', hours: 4.0 },
  { week: 'This Wk', hours: 2.5 },
];

export function ProgressView({
  sessionsCompletedCount,
  learningHoursCount,
  avgPeerRating,
  skillTracks,
  completedSessions,
  onToggleMilestone,
  onAddTrack,
}: ProgressViewProps) {
  const [modalOpen, setModalOpen] = useState(false);
  const [trackName, setTrackName] = useState('');
  const [accent, setAccent] = useState<SkillTrack['accent']>('primary');
  const [milestonesRaw, setMilestonesRaw] = useState('');
  const [error, setError] = useState('');

  const handleAddTrack = (e: FormEvent) => {
    e.preventDefault();
    const milestones = milestonesRaw
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean);
    if (trackName.trim().length < 3) {
      setError('Track title must be at least 3 characters.');
      return;
    }
    if (milestones.length < 2) {
      setError('Add at least 2 milestones (one per line).');
      return;
    }
    setError('');
    onAddTrack(trackName.trim(), accent, milestones);
    setTrackName('');
    setMilestonesRaw('');
    setModalOpen(false);
  };

  return (
    <div className="flex flex-col gap-gutter-lg">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-md">
        <div>
          <h1 className="font-headline text-headline-lg text-light-on-surface dark:text-dark-on-surface">
            Progress Tracking
          </h1>
          <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Check off skill milestones after peer sessions and review your semester learning time.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setError('');
            setModalOpen(true);
          }}
          className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-sm rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg hover:opacity-95 cursor-pointer self-start sm:self-auto whitespace-nowrap"
        >
          <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
            add_task
          </span>
          <span>New Skill Track</span>
        </button>
      </div>

      {/* KPI Strip */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-gutter-md">
        {[
          { label: 'Sessions completed', value: String(sessionsCompletedCount), tone: '' },
          { label: 'Peer learning time', value: `${learningHoursCount}h`, tone: '' },
          {
            label: 'Average peer rating',
            value: avgPeerRating.toFixed(1),
            tone: 'text-light-tertiary dark:text-dark-tertiary',
          },
          { label: 'Active skill tracks', value: String(skillTracks.length), tone: '' },
        ].map((kpi) => (
          <div
            key={kpi.label}
            className="bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-md p-gutter-lg shadow-sm"
          >
            <p
              className={`font-mono text-headline-lg tabular-nums ${
                kpi.tone || 'text-light-on-surface dark:text-dark-on-surface'
              }`}
            >
              {kpi.value}
            </p>
            <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant mt-1">
              {kpi.label}
            </p>
          </div>
        ))}
      </section>

      {/* Interactive Skill Tracks + Weekly Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-start">
        <div className="lg:col-span-7 flex flex-col gap-gutter-lg">
          {skillTracks.map((track) => {
            const barTone =
              track.accent === 'tertiary'
                ? 'bg-light-tertiary dark:bg-dark-tertiary'
                : track.accent === 'secondary'
                ? 'bg-light-secondary dark:bg-dark-secondary'
                : 'bg-light-primary dark:bg-dark-primary';
            const textTone =
              track.accent === 'tertiary'
                ? 'text-light-tertiary dark:text-dark-tertiary'
                : track.accent === 'secondary'
                ? 'text-light-secondary dark:text-dark-secondary'
                : 'text-light-primary dark:text-dark-primary';

            return (
              <section
                key={track.id}
                className="bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-md p-gutter-lg shadow-sm flex flex-col gap-gutter-md"
              >
                <div className="flex items-center justify-between gap-gutter-sm">
                  <h2 className="font-title text-title-lg text-light-on-surface dark:text-dark-on-surface">
                    {track.name}
                  </h2>
                  <span className={`font-mono text-title-md tabular-nums ${textTone}`}>
                    {track.percent}%
                  </span>
                </div>

                <div className="w-full h-2.5 rounded-full bg-light-surface-container-highest dark:bg-dark-surface-container-highest overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-200 ${barTone}`}
                    style={{ width: `${track.percent}%` }}
                  />
                </div>

                <ul className="flex flex-col gap-gutter-xs pt-gutter-xs">
                  {track.milestones.map((m) => (
                    <li key={m.id}>
                      <label className="flex items-center gap-gutter-sm p-gutter-sm rounded hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container cursor-pointer">
                        <input
                          type="checkbox"
                          checked={m.done}
                          onChange={() => onToggleMilestone(track.id, m.id)}
                          className="w-4 h-4 rounded border-light-outline-variant text-light-primary focus:ring-light-primary"
                        />
                        <span
                          className={`font-body text-body-md ${
                            m.done
                              ? 'line-through text-light-on-surface-variant dark:text-dark-on-surface-variant'
                              : 'text-light-on-surface dark:text-dark-on-surface'
                          }`}
                        >
                          {m.label}
                        </span>
                      </label>
                    </li>
                  ))}
                </ul>
              </section>
            );
          })}
        </div>

        <div className="lg:col-span-5 flex flex-col gap-gutter-lg">
          {/* Weekly Learning Cadence */}
          <section className="bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-md p-gutter-lg shadow-sm flex flex-col gap-gutter-md">
            <h2 className="font-title text-title-lg text-light-on-surface dark:text-dark-on-surface">
              Weekly Learning Hours
            </h2>
            <div className="flex items-end justify-between gap-gutter-sm h-40 pt-gutter-md">
              {WEEKLY_HOURS.map((bar) => {
                const heightPct = Math.round((bar.hours / 4.5) * 100);
                return (
                  <div key={bar.week} className="flex-1 flex flex-col items-center gap-gutter-xs h-full justify-end">
                    <span className="font-mono text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                      {bar.hours}h
                    </span>
                    <div className="w-full max-w-10 bg-light-surface-container-low dark:bg-dark-surface-container rounded-t h-28 flex items-end overflow-hidden">
                      <div
                        className="w-full bg-light-primary dark:bg-dark-primary rounded-t transition-all duration-200"
                        style={{ height: `${heightPct}%` }}
                      />
                    </div>
                    <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      {bar.week}
                    </span>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Completed Sessions History */}
          <section className="bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-md p-gutter-lg shadow-sm flex flex-col gap-gutter-md">
            <h2 className="font-title text-title-lg text-light-on-surface dark:text-dark-on-surface">
              Recent Completed Sessions
            </h2>
            <ul className="flex flex-col gap-gutter-sm">
              {completedSessions.map((sess) => (
                <li
                  key={sess.id}
                  className="p-gutter-sm rounded bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant flex items-center justify-between gap-gutter-sm"
                >
                  <div className="min-w-0">
                    <p className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface truncate">
                      {sess.title}
                    </p>
                    <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
                      {sess.partnerOrCircle} · {sess.dateLabel}
                    </p>
                  </div>
                  <span className="font-mono text-label-md text-light-tertiary dark:text-dark-tertiary tabular-nums shrink-0">
                    +{sess.durationHours}h
                  </span>
                </li>
              ))}
            </ul>
          </section>
        </div>
      </div>

      {/* Add Skill Track Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Add Learning Track"
        subtitle="Break a target skill into concrete milestones"
        footer={
          <>
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="px-gutter-md py-gutter-sm rounded border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface font-label text-label-lg cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              form="add-track-form"
              className="px-gutter-md py-gutter-sm rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg cursor-pointer"
            >
              Create Track
            </button>
          </>
        }
      >
        <form id="add-track-form" onSubmit={handleAddTrack} className="flex flex-col gap-gutter-md" noValidate>
          <div>
            <label
              htmlFor="track-name"
              className="block font-label text-label-md text-light-on-surface dark:text-dark-on-surface mb-1"
            >
              Track Title
            </label>
            <input
              id="track-name"
              type="text"
              value={trackName}
              onChange={(e) => setTrackName(e.target.value)}
              placeholder="e.g., Technical Presentation Fluency"
              className="w-full rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container px-gutter-md py-gutter-sm font-body text-body-md text-light-on-surface dark:text-dark-on-surface"
            />
          </div>

          <div>
            <label
              htmlFor="track-accent"
              className="block font-label text-label-md text-light-on-surface dark:text-dark-on-surface mb-1"
            >
              Track Color
            </label>
            <select
              id="track-accent"
              value={accent}
              onChange={(e) => setAccent(e.target.value as SkillTrack['accent'])}
              className="w-full rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container px-gutter-md py-gutter-sm font-body text-body-md text-light-on-surface dark:text-dark-on-surface"
            >
              <option value="primary">Indigo</option>
              <option value="tertiary">Teal</option>
              <option value="secondary">Cobalt</option>
            </select>
          </div>

          <div>
            <label
              htmlFor="track-milestones"
              className="block font-label text-label-md text-light-on-surface dark:text-dark-on-surface mb-1"
            >
              Milestones (one per line)
            </label>
            <textarea
              id="track-milestones"
              rows={4}
              value={milestonesRaw}
              onChange={(e) => setMilestonesRaw(e.target.value)}
              placeholder={'Outline 5-minute demo structure\nRun timed practice with peer\nDeliver live Q&A session'}
              className="w-full rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container px-gutter-md py-gutter-sm font-body text-body-md text-light-on-surface dark:text-dark-on-surface"
            />
          </div>

          {error && (
            <p role="alert" className="font-body text-body-sm text-light-error dark:text-dark-error">
              {error}
            </p>
          )}
        </form>
      </Modal>
    </div>
  );
}
