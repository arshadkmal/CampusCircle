import { FormEvent, useState } from 'react';
import { AppSettings } from '../types';

interface SettingsViewProps {
  settings: AppSettings;
  simulateError: boolean;
  onUpdateSettings: (partial: Partial<AppSettings>) => void;
  onToggleSimulateError: () => void;
  onResetDemoData: () => void;
  onPasswordUpdated: () => void;
}

export function SettingsView({
  settings,
  simulateError,
  onUpdateSettings,
  onToggleSimulateError,
  onResetDemoData,
  onPasswordUpdated,
}: SettingsViewProps) {
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [pwError, setPwError] = useState('');

  const handlePasswordSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (currentPassword.length < 6) {
      setPwError('Enter your current password (at least 6 characters).');
      return;
    }
    if (newPassword.length < 6) {
      setPwError('New password must be at least 6 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setPwError('New password and confirmation do not match.');
      return;
    }
    setPwError('');
    setCurrentPassword('');
    setNewPassword('');
    setConfirmPassword('');
    onPasswordUpdated();
  };

  return (
    <div className="flex flex-col gap-gutter-lg max-w-4xl">
      <div>
        <h1 className="font-headline text-headline-lg text-light-on-surface dark:text-dark-on-surface">
          Settings
        </h1>
        <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
          Customize theme, notification preferences, campus directory privacy, and local preview state.
        </p>
      </div>

      {/* Appearance & Preferences */}
      <section className="bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-md p-gutter-lg shadow-sm flex flex-col gap-gutter-md">
        <h2 className="font-title text-title-lg text-light-on-surface dark:text-dark-on-surface">
          Appearance & Notifications
        </h2>

        <div className="flex flex-col divide-y divide-light-outline-variant dark:divide-dark-outline-variant">
          {[
            {
              key: 'darkMode' as const,
              title: 'Dark Mode',
              description: 'Switch the workspace to CampusCircle dark surfaces for evening study sessions.',
            },
            {
              key: 'sessionReminders' as const,
              title: 'Session Reminders',
              description: 'Show reminders 30 minutes before upcoming 1:1 exchanges and Skill Circles.',
            },
            {
              key: 'matchAlerts' as const,
              title: 'New Skill Match Alerts',
              description: 'Notify when a classmate lists a skill you want to learn.',
            },
            {
              key: 'emailDigest' as const,
              title: 'Weekly Campus Digest',
              description: 'Receive a summary of newly forming Skill Circles in your major.',
            },
            {
              key: 'publicDirectory' as const,
              title: 'Visible in Campus Directory',
              description: 'Allow verified classmates to discover your skills and availability.',
            },
          ].map((item) => {
            const enabled = settings[item.key];
            return (
              <div
                key={item.key}
                className="py-gutter-md first:pt-0 last:pb-0 flex items-center justify-between gap-gutter-md"
              >
                <div>
                  <p className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
                    {item.title}
                  </p>
                  <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    {item.description}
                  </p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={enabled}
                  aria-label={`Toggle ${item.title}`}
                  onClick={() => onUpdateSettings({ [item.key]: !enabled })}
                  className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors cursor-pointer flex-shrink-0 ${
                    enabled
                      ? 'bg-light-primary dark:bg-dark-primary-container'
                      : 'bg-light-surface-container-highest dark:bg-dark-surface-container-highest'
                  }`}
                >
                  <span
                    className={`inline-block h-4 w-4 transform rounded-full bg-white shadow-sm transition-transform ${
                      enabled ? 'translate-x-6' : 'translate-x-1'
                    }`}
                  />
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {/* Password Update Form */}
      <section className="bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-md p-gutter-lg shadow-sm flex flex-col gap-gutter-md">
        <div>
          <h2 className="font-title text-title-lg text-light-on-surface dark:text-dark-on-surface">
            Account Security
          </h2>
          <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Frontend validation preview — password changes will connect to the authentication API once integrated.
          </p>
        </div>

        <form onSubmit={handlePasswordSubmit} className="grid grid-cols-1 sm:grid-cols-3 gap-gutter-md" noValidate>
          <div>
            <label
              htmlFor="settings-cur-pw"
              className="block font-label text-label-md text-light-on-surface dark:text-dark-on-surface mb-1"
            >
              Current Password
            </label>
            <input
              id="settings-cur-pw"
              type="password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              className="w-full rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container px-gutter-md py-gutter-sm font-body text-body-md text-light-on-surface dark:text-dark-on-surface"
            />
          </div>

          <div>
            <label
              htmlFor="settings-new-pw"
              className="block font-label text-label-md text-light-on-surface dark:text-dark-on-surface mb-1"
            >
              New Password
            </label>
            <input
              id="settings-new-pw"
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="w-full rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container px-gutter-md py-gutter-sm font-body text-body-md text-light-on-surface dark:text-dark-on-surface"
            />
          </div>

          <div>
            <label
              htmlFor="settings-confirm-pw"
              className="block font-label text-label-md text-light-on-surface dark:text-dark-on-surface mb-1"
            >
              Confirm New Password
            </label>
            <input
              id="settings-confirm-pw"
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className="w-full rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container px-gutter-md py-gutter-sm font-body text-body-md text-light-on-surface dark:text-dark-on-surface"
            />
          </div>

          {pwError && (
            <p role="alert" className="sm:col-span-3 font-body text-body-sm text-light-error dark:text-dark-error">
              {pwError}
            </p>
          )}

          <div className="sm:col-span-3 flex justify-end">
            <button
              type="submit"
              className="px-gutter-md py-gutter-sm rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-md hover:opacity-95 cursor-pointer"
            >
              Update Password
            </button>
          </div>
        </form>
      </section>

      {/* Frontend Preview State Controls */}
      <section className="bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-md p-gutter-lg shadow-sm flex flex-col gap-gutter-md">
        <h2 className="font-title text-title-lg text-light-on-surface dark:text-dark-on-surface">
          Frontend Preview Controls
        </h2>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-md">
          <div>
            <p className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
              Simulate Error State
            </p>
            <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Preview error banners and retry actions in Discover Students and Skill Circles.
            </p>
          </div>
          <button
            type="button"
            onClick={onToggleSimulateError}
            className="px-gutter-md py-gutter-sm rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface font-label text-label-md hover:bg-light-surface-container cursor-pointer shrink-0"
          >
            {simulateError ? 'Disable Error Preview' : 'Enable Error Preview'}
          </button>
        </div>

        <div className="pt-gutter-md border-t border-light-outline-variant dark:border-dark-outline-variant flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-md">
          <div>
            <p className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
              Reset Sample Data
            </p>
            <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Restore the initial CampusCircle student profile, matches, circles, and sessions.
            </p>
          </div>
          <button
            type="button"
            onClick={onResetDemoData}
            className="px-gutter-md py-gutter-sm rounded border border-light-error/40 dark:border-dark-error/40 text-light-error dark:text-dark-error font-label text-label-md hover:bg-light-error-container/50 cursor-pointer shrink-0"
          >
            Reset Demo Data
          </button>
        </div>
      </section>
    </div>
  );
}
