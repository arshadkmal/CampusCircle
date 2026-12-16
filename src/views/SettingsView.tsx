import { FormEvent, useState } from 'react';
import { ApiError } from '../services/api';
import { AppSettings } from '../types';

interface SettingsViewProps {
  settings: AppSettings;
  isDemoMode?: boolean;
  simulateError: boolean;
  onUpdateSettings: (partial: Partial<AppSettings>) => Promise<void> | void;
  onToggleSimulateError: () => void;
  onResetDemoData: () => void;
  onChangePassword: (currentPassword: string, newPassword: string) => Promise<void>;
}

export function SettingsView({
  settings,
  isDemoMode = false,
  simulateError,
  onUpdateSettings,
  onToggleSimulateError,
  onResetDemoData,
  onChangePassword,
}: SettingsViewProps) {
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [pwError, setPwError] = useState('');
  const [pwSaving, setPwSaving] = useState(false);

  const handlePasswordSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!currentPassword.trim()) {
      setPwError('Enter your current password.');
      return;
    }
    if (newPassword.length < 8) {
      setPwError('New password must be at least 8 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setPwError('New password and confirmation do not match.');
      return;
    }

    setPwError('');
    setPwSaving(true);
    try {
      await onChangePassword(currentPassword, newPassword);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (err) {
      setPwError(
        err instanceof ApiError
          ? err.message
          : err instanceof Error
            ? err.message
            : 'Unable to update password.',
      );
    } finally {
      setPwSaving(false);
    }
  };

  return (
    <div className="flex flex-col gap-gutter-lg max-w-4xl">
      <div>
        <h1 className="font-headline text-headline-lg text-light-on-surface dark:text-dark-on-surface">
          Settings
        </h1>
        <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
          Manage your CampusCircle directory visibility, password security, and workspace preferences.
        </p>
      </div>

      {/* Appearance & Preferences */}
      <section className="bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-md p-gutter-lg shadow-sm flex flex-col gap-gutter-md">
        <h2 className="font-title text-title-lg text-light-on-surface dark:text-dark-on-surface">
          Directory Privacy & Workspace Preferences
        </h2>

        <div className="flex flex-col divide-y divide-light-outline-variant dark:divide-dark-outline-variant">
          {[
            {
              key: 'publicDirectory' as const,
              title: 'Visible in Campus Directory',
              description:
                'Saved to your profile — allow classmates to discover your skills and match with you.',
            },
            {
              key: 'darkMode' as const,
              title: 'Dark Mode',
              description:
                'Browser preference — switch the workspace to dark surfaces for evening study sessions.',
            },
            {
              key: 'sessionReminders' as const,
              title: 'In-App Session Reminders',
              description:
                'Browser preference — highlight upcoming 1:1 exchanges and Skill Circles in notifications.',
            },
            {
              key: 'matchAlerts' as const,
              title: 'In-App Skill Match Alerts',
              description:
                'Browser preference — highlight new classmates whose skills complement yours.',
            },
            {
              key: 'emailDigest' as const,
              title: 'Show Forming Circles Summary',
              description:
                'Browser preference — surface forming Skill Circles in your workspace highlights.',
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
            {isDemoMode
              ? 'Demo mode preview — sign in with a real student account to update your password on the server.'
              : 'Update your account password (minimum 8 characters). Changing your password refreshes your active session and invalidates older tokens.'}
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
              New Password (min 8 chars)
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
              disabled={pwSaving}
              className="px-gutter-md py-gutter-sm rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-md hover:opacity-95 cursor-pointer disabled:opacity-60"
            >
              {pwSaving ? 'Updating…' : 'Update Password'}
            </button>
          </div>
        </form>
      </section>

      {/* Demo Preview Controls — strictly hidden in live authenticated mode */}
      {isDemoMode && (
        <section className="bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-md p-gutter-lg shadow-sm flex flex-col gap-gutter-md">
          <h2 className="font-title text-title-lg text-light-on-surface dark:text-dark-on-surface">
            Demo Preview Controls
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
                Restore the offline demo student profile, matches, circles, and sessions.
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
      )}
    </div>
  );
}
