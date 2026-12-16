import { FormEvent, useEffect, useMemo, useState } from 'react';
import { ApiError } from '../services/api';
import { SkillCircle, StudentPeer } from '../types';
import { ValidationErrors } from '../utils/campusLogic';
import { Modal } from './Modal';

export interface CreateSessionFormPayload {
  title: string;
  sessionType: '1:1 Exchange' | 'Skill Circle';
  partnerOrCircle: string;
  connectionId?: string;
  circleId?: string;
  scheduledDate: string; // YYYY-MM-DD
  startTime: string; // HH:mm
  endTime: string; // HH:mm
  durationHours: number;
  location: string;
  agenda: string;
}

interface ScheduleSessionModalProps {
  open: boolean;
  onClose: () => void;
  defaultPartner?: string;
  peers: StudentPeer[];
  circles: SkillCircle[];
  onCreateSession: (payload: CreateSessionFormPayload) => Promise<void> | void;
}

function getTomorrowIsoDate(): string {
  const tomorrow = new Date(Date.now() + 24 * 60 * 60 * 1000);
  const yyyy = tomorrow.getFullYear();
  const mm = String(tomorrow.getMonth() + 1).padStart(2, '0');
  const dd = String(tomorrow.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

function getTodayIsoDate(): string {
  const today = new Date();
  const yyyy = today.getFullYear();
  const mm = String(today.getMonth() + 1).padStart(2, '0');
  const dd = String(today.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

function computeDurationHours(startTime: string, endTime: string): number {
  const [sh, sm] = startTime.split(':').map(Number);
  const [eh, em] = endTime.split(':').map(Number);
  if ([sh, sm, eh, em].some((n) => Number.isNaN(n))) return 1;
  const diffMin = eh * 60 + em - (sh * 60 + sm);
  return Math.round((diffMin / 60) * 100) / 100;
}

export function ScheduleSessionModal({
  open,
  onClose,
  defaultPartner,
  peers,
  circles,
  onCreateSession,
}: ScheduleSessionModalProps) {
  const connectedPeers = useMemo(
    () => peers.filter((p) => p.connectionStatus === 'connected'),
    [peers],
  );
  const activeCircles = useMemo(
    () => circles.filter((c) => c.joined && c.status === 'Active' && c.confirmedCount >= 3),
    [circles],
  );

  const [title, setTitle] = useState('');
  const [sessionType, setSessionType] = useState<'1:1 Exchange' | 'Skill Circle'>('1:1 Exchange');
  const [selectedId, setSelectedId] = useState('');
  const [scheduledDate, setScheduledDate] = useState(() => getTomorrowIsoDate());
  const [startTime, setStartTime] = useState('16:00');
  const [endTime, setEndTime] = useState('17:00');
  const [location, setLocation] = useState('Computer Lab 2');
  const [agenda, setAgenda] = useState('');
  const [errors, setErrors] = useState<ValidationErrors>({});
  const [apiError, setApiError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const computedDuration = computeDurationHours(startTime, endTime);

  useEffect(() => {
    if (!open) return;
    setErrors({});
    setApiError('');
    setScheduledDate(getTomorrowIsoDate());
    if (defaultPartner) {
      const matchedCircle = activeCircles.find((c) => c.name === defaultPartner);
      if (matchedCircle) {
        setSessionType('Skill Circle');
        setSelectedId(matchedCircle.id);
        return;
      }
      const matchedPeer = connectedPeers.find((p) => p.name === defaultPartner);
      if (matchedPeer) {
        setSessionType('1:1 Exchange');
        setSelectedId(matchedPeer.id);
        return;
      }
    }
    if (connectedPeers.length > 0) {
      setSessionType('1:1 Exchange');
      setSelectedId(connectedPeers[0].id);
    } else if (activeCircles.length > 0) {
      setSessionType('Skill Circle');
      setSelectedId(activeCircles[0].id);
    } else {
      setSelectedId('');
    }
  }, [open, defaultPartner, connectedPeers, activeCircles]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setApiError('');
    const nextErrors: ValidationErrors = {};

    if (title.trim().length < 3) {
      nextErrors.title = 'Session topic must be at least 3 characters.';
    }
    if (!selectedId) {
      nextErrors.partnerOrCircle =
        sessionType === 'Skill Circle'
          ? 'Select an active Skill Circle (3+ confirmed members required).'
          : 'Select a connected student peer (accept a connection first).';
    }
    if (!scheduledDate) {
      nextErrors.scheduledDate = 'Choose a future session date.';
    }
    if (computedDuration < 0.25 || computedDuration > 6) {
      nextErrors.timeRange = 'End time must be 15 minutes to 6 hours after start time.';
    }
    if (location.trim().length < 2) {
      nextErrors.location = 'Enter a campus location or meeting link.';
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    const selectedPeer =
      sessionType === '1:1 Exchange' ? connectedPeers.find((p) => p.id === selectedId) : undefined;
    const selectedCircle =
      sessionType === 'Skill Circle' ? activeCircles.find((c) => c.id === selectedId) : undefined;

    setSubmitting(true);
    try {
      await onCreateSession({
        title: title.trim(),
        sessionType,
        partnerOrCircle:
          sessionType === 'Skill Circle'
            ? selectedCircle?.name || ''
            : selectedPeer?.name || '',
        connectionId: selectedPeer?.connectionId,
        circleId: selectedCircle?.id,
        scheduledDate,
        startTime,
        endTime,
        durationHours: computedDuration,
        location: location.trim(),
        agenda: agenda.trim() || 'Collaborative skill practice and Q&A.',
      });
      setTitle('');
      setAgenda('');
      onClose();
    } catch (err) {
      setApiError(
        err instanceof ApiError
          ? err.message
          : err instanceof Error
          ? err.message
          : 'Unable to schedule session.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Schedule Learning Session"
      subtitle="Book a 1:1 peer exchange (connected peers) or an Active Skill Circle session (3+ members)"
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
            disabled={submitting}
            className="px-gutter-md py-gutter-sm rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg hover:opacity-95 disabled:opacity-60 cursor-pointer"
          >
            {submitting ? 'Scheduling…' : 'Schedule Session'}
          </button>
        </>
      }
    >
      <form id="schedule-session-form" onSubmit={handleSubmit} className="flex flex-col gap-gutter-md" noValidate>
        {apiError && (
          <div
            role="alert"
            className="p-gutter-sm rounded border border-light-error/40 dark:border-dark-error/40 bg-light-error-container/50 dark:bg-dark-error-container/40 text-light-on-error-container dark:text-dark-on-error-container font-body text-body-sm"
          >
            {apiError}
          </div>
        )}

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
            placeholder="e.g., React Hooks & State Architecture"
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
                setSelectedId(
                  nextType === 'Skill Circle'
                    ? activeCircles[0]?.id ?? ''
                    : connectedPeers[0]?.id ?? '',
                );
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
              {sessionType === 'Skill Circle' ? 'Active Skill Circle' : 'Connected Peer'}
            </label>
            <select
              id="session-partner"
              value={selectedId}
              onChange={(e) => setSelectedId(e.target.value)}
              className="w-full rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container px-gutter-md py-gutter-sm font-body text-body-md text-light-on-surface dark:text-dark-on-surface"
            >
              {sessionType === 'Skill Circle' ? (
                activeCircles.length === 0 ? (
                  <option value="">No active circles (need 3+ confirmed members)</option>
                ) : (
                  activeCircles.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} ({c.confirmedCount} members)
                    </option>
                  ))
                )
              ) : connectedPeers.length === 0 ? (
                <option value="">No connected peers yet</option>
              ) : (
                connectedPeers.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} ({p.major})
                  </option>
                ))
              )}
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
              type="date"
              min={getTodayIsoDate()}
              value={scheduledDate}
              onChange={(e) => setScheduledDate(e.target.value)}
              className="w-full rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container px-gutter-sm py-gutter-sm font-body text-body-md text-light-on-surface dark:text-dark-on-surface"
            />
            {errors.scheduledDate && (
              <p className="font-body text-body-sm text-light-error dark:text-dark-error mt-1">
                {errors.scheduledDate}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="session-start"
              className="block font-label text-label-md text-light-on-surface dark:text-dark-on-surface mb-1"
            >
              Start Time
            </label>
            <input
              id="session-start"
              type="time"
              value={startTime}
              onChange={(e) => setStartTime(e.target.value)}
              className="w-full rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container px-gutter-sm py-gutter-sm font-mono text-body-md text-light-on-surface dark:text-dark-on-surface"
            />
          </div>

          <div>
            <label
              htmlFor="session-end"
              className="block font-label text-label-md text-light-on-surface dark:text-dark-on-surface mb-1"
            >
              End Time ({computedDuration > 0 ? `${computedDuration}h` : 'invalid'})
            </label>
            <input
              id="session-end"
              type="time"
              value={endTime}
              onChange={(e) => setEndTime(e.target.value)}
              className="w-full rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container px-gutter-sm py-gutter-sm font-mono text-body-md text-light-on-surface dark:text-dark-on-surface"
            />
          </div>
        </div>
        {errors.timeRange && (
          <p className="font-body text-body-sm text-light-error dark:text-dark-error -mt-2">
            {errors.timeRange}
          </p>
        )}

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
