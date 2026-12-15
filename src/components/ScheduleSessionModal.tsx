import { FormEvent, useEffect, useState } from 'react';
import { LearningSession, SkillCircle, StudentPeer } from '../types';
import { validateSessionForm, ValidationErrors } from '../utils/campusLogic';
import { Modal } from './Modal';

interface ScheduleSessionModalProps {
  open: boolean;
  onClose: () => void;
  defaultPartner?: string;
  peers: StudentPeer[];
  circles: SkillCircle[];
  onCreateSession: (session: Omit<LearningSession, 'id'>) => void;
}

export function ScheduleSessionModal({
  open,
  onClose,
  defaultPartner,
  peers,
  circles,
  onCreateSession,
}: ScheduleSessionModalProps) {
  const [title, setTitle] = useState('');
  const [sessionType, setSessionType] = useState<'1:1 Exchange' | 'Skill Circle'>('1:1 Exchange');
  const [partnerOrCircle, setPartnerOrCircle] = useState('');
  const [dateLabel, setDateLabel] = useState('Mon, Dec 18');
  const [timeRange, setTimeRange] = useState('4:00 PM – 5:00 PM');
  const [location, setLocation] = useState('Computer Lab 2');
  const [durationHours, setDurationHours] = useState('1');
  const [agenda, setAgenda] = useState('');
  const [errors, setErrors] = useState<ValidationErrors>({});

  useEffect(() => {
    if (!open) return;
    setErrors({});
    if (defaultPartner) {
      const matchedCircle = circles.find((c) => c.name === defaultPartner);
      setSessionType(matchedCircle ? 'Skill Circle' : '1:1 Exchange');
      setPartnerOrCircle(defaultPartner);
    } else {
      const connectedPeer = peers.find((p) => p.connectionStatus === 'connected');
      setPartnerOrCircle(connectedPeer?.name ?? peers[0]?.name ?? '');
    }
  }, [open, defaultPartner, peers, circles]);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const parsedDuration = Number(durationHours);
    const nextErrors = validateSessionForm({
      title,
      partnerOrCircle,
      dateLabel,
      timeRange,
      location,
      durationHours: parsedDuration,
    });
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    const contextLabel =
      sessionType === 'Skill Circle'
        ? `${partnerOrCircle} · Group session · ${location.trim()}`
        : `1:1 Exchange with ${partnerOrCircle} · ${location.trim()}`;

    onCreateSession({
      title: title.trim(),
      status: 'Confirmed',
      dateLabel: dateLabel.trim(),
      timeRange: timeRange.trim(),
      contextLabel,
      location: location.trim(),
      durationHours: parsedDuration,
      partnerOrCircle: partnerOrCircle.trim(),
      type: sessionType,
      agenda: agenda.trim() || 'Collaborative skill practice and Q&A.',
      feedbackSubmitted: false,
    });

    setTitle('');
    setAgenda('');
    onClose();
  };

  const partnerOptions =
    sessionType === 'Skill Circle'
      ? circles.map((c) => c.name)
      : peers.map((p) => p.name);

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Schedule Learning Session"
      subtitle="Book a 1:1 peer exchange or Skill Circle meeting"
      footer={
        <>
          <button
            type="button"
            onClick={onClose}
            className="px-gutter-md py-gutter-sm rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low text-light-on-surface dark:text-dark-on-surface font-label text-label-lg cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            form="schedule-session-form"
            className="px-gutter-md py-gutter-sm rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg hover:opacity-95 cursor-pointer"
          >
            Confirm Session
          </button>
        </>
      }
    >
      <form id="schedule-session-form" onSubmit={handleSubmit} className="flex flex-col gap-gutter-md" noValidate>
        <div>
          <label
            htmlFor="session-title"
            className="block font-label text-label-md text-light-on-surface dark:text-dark-on-surface mb-1"
          >
            Session Topic
          </label>
          <input
            id="session-title"
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g., TypeScript Generics & Custom Hooks"
            className="w-full rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container px-gutter-md py-gutter-sm font-body text-body-md text-light-on-surface dark:text-dark-on-surface focus:outline-none focus:border-light-primary dark:focus:border-dark-primary"
          />
          {errors.title && (
            <p className="font-body text-body-sm text-light-error dark:text-dark-error mt-1">{errors.title}</p>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
          <div>
            <label
              htmlFor="session-type"
              className="block font-label text-label-md text-light-on-surface dark:text-dark-on-surface mb-1"
            >
              Format
            </label>
            <select
              id="session-type"
              value={sessionType}
              onChange={(e) => {
                const nextType = e.target.value as '1:1 Exchange' | 'Skill Circle';
                setSessionType(nextType);
                const opts = nextType === 'Skill Circle' ? circles.map((c) => c.name) : peers.map((p) => p.name);
                setPartnerOrCircle(opts[0] ?? '');
              }}
              className="w-full rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container px-gutter-md py-gutter-sm font-body text-body-md text-light-on-surface dark:text-dark-on-surface"
            >
              <option value="1:1 Exchange">1:1 Exchange</option>
              <option value="Skill Circle">Skill Circle</option>
            </select>
          </div>

          <div>
            <label
              htmlFor="session-partner"
              className="block font-label text-label-md text-light-on-surface dark:text-dark-on-surface mb-1"
            >
              {sessionType === 'Skill Circle' ? 'Skill Circle' : 'Student Peer'}
            </label>
            <select
              id="session-partner"
              value={partnerOrCircle}
              onChange={(e) => setPartnerOrCircle(e.target.value)}
              className="w-full rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container px-gutter-md py-gutter-sm font-body text-body-md text-light-on-surface dark:text-dark-on-surface"
            >
              {partnerOptions.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
            {errors.partnerOrCircle && (
              <p className="font-body text-body-sm text-light-error dark:text-dark-error mt-1">
                {errors.partnerOrCircle}
              </p>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-gutter-md">
          <div>
            <label
              htmlFor="session-date"
              className="block font-label text-label-md text-light-on-surface dark:text-dark-on-surface mb-1"
            >
              Date
            </label>
            <input
              id="session-date"
              type="text"
              value={dateLabel}
              onChange={(e) => setDateLabel(e.target.value)}
              placeholder="Mon, Dec 18"
              className="w-full rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container px-gutter-sm py-gutter-sm font-body text-body-md text-light-on-surface dark:text-dark-on-surface"
            />
            {errors.dateLabel && (
              <p className="font-body text-body-sm text-light-error dark:text-dark-error mt-1">{errors.dateLabel}</p>
            )}
          </div>

          <div>
            <label
              htmlFor="session-time"
              className="block font-label text-label-md text-light-on-surface dark:text-dark-on-surface mb-1"
            >
              Time Range
            </label>
            <input
              id="session-time"
              type="text"
              value={timeRange}
              onChange={(e) => setTimeRange(e.target.value)}
              placeholder="4:00 PM – 5:00 PM"
              className="w-full rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container px-gutter-sm py-gutter-sm font-body text-body-md text-light-on-surface dark:text-dark-on-surface"
            />
            {errors.timeRange && (
              <p className="font-body text-body-sm text-light-error dark:text-dark-error mt-1">{errors.timeRange}</p>
            )}
          </div>

          <div>
            <label
              htmlFor="session-duration"
              className="block font-label text-label-md text-light-on-surface dark:text-dark-on-surface mb-1"
            >
              Hours
            </label>
            <input
              id="session-duration"
              type="number"
              step="0.25"
              min="0.25"
              max="6"
              value={durationHours}
              onChange={(e) => setDurationHours(e.target.value)}
              className="w-full rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container px-gutter-sm py-gutter-sm font-mono text-body-md text-light-on-surface dark:text-dark-on-surface tabular-nums"
            />
            {errors.durationHours && (
              <p className="font-body text-body-sm text-light-error dark:text-dark-error mt-1">
                {errors.durationHours}
              </p>
            )}
          </div>
        </div>

        <div>
          <label
            htmlFor="session-location"
            className="block font-label text-label-md text-light-on-surface dark:text-dark-on-surface mb-1"
          >
            Campus Location or Video Room
          </label>
          <input
            id="session-location"
            type="text"
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            placeholder="Computer Lab 2 or video room link"
            className="w-full rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container px-gutter-md py-gutter-sm font-body text-body-md text-light-on-surface dark:text-dark-on-surface"
          />
          {errors.location && (
            <p className="font-body text-body-sm text-light-error dark:text-dark-error mt-1">{errors.location}</p>
          )}
        </div>

        <div>
          <label
            htmlFor="session-agenda"
            className="block font-label text-label-md text-light-on-surface dark:text-dark-on-surface mb-1"
          >
            Agenda Notes (Optional)
          </label>
          <textarea
            id="session-agenda"
            rows={3}
            value={agenda}
            onChange={(e) => setAgenda(e.target.value)}
            placeholder="What skills or exercises do you want to cover?"
            className="w-full rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container px-gutter-md py-gutter-sm font-body text-body-md text-light-on-surface dark:text-dark-on-surface"
          />
        </div>
      </form>
    </Modal>
  );
}
