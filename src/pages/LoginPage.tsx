import { FormEvent, useState } from 'react';
import { ApiError } from '../services/api';
import { validateLoginForm, ValidationErrors } from '../utils/campusLogic';

interface LoginPageProps {
  onLogin: (email: string, password: string) => Promise<void>;
  onDemoSignIn: () => void;
  onGoRegister: () => void;
  onGoLanding: () => void;
}

export function LoginPage({
  onLogin,
  onDemoSignIn,
  onGoRegister,
  onGoLanding,
}: LoginPageProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState<ValidationErrors>({});
  const [apiError, setApiError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setApiError('');
    const validation = validateLoginForm(email, password);
    if (Object.keys(validation).length > 0) {
      setErrors(validation);
      return;
    }
    setErrors({});
    setSubmitting(true);
    try {
      await onLogin(email.trim(), password);
    } catch (err) {
      const message =
        err instanceof ApiError
          ? err.message
          : 'Unable to sign in right now. Please try again.';
      setApiError(message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-light-background dark:bg-dark-background text-light-on-background dark:text-dark-on-background flex flex-col">
      <header className="h-16 px-gutter-md lg:px-gutter-lg border-b border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest flex items-center justify-between">
        <button
          type="button"
          onClick={onGoLanding}
          className="flex items-center gap-gutter-sm cursor-pointer"
        >
          <span className="w-8 h-8 rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary inline-flex items-center justify-center">
            <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
              hub
            </span>
          </span>
          <span className="font-headline text-title-lg text-light-on-surface dark:text-dark-on-surface">
            CampusCircle
          </span>
        </button>

        <button
          type="button"
          onClick={onGoLanding}
          className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface cursor-pointer"
        >
          Back to home
        </button>
      </header>

      <main className="flex-1 flex items-center justify-center px-gutter-md py-gutter-xl">
        <div className="w-full max-w-md bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-md p-gutter-xl shadow-sm flex flex-col gap-gutter-lg">
          <div>
            <h1 className="font-headline text-headline-lg text-light-on-surface dark:text-dark-on-surface">
              Sign in to CampusCircle
            </h1>
            <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant mt-1">
              Access your student skill matches, Skill Circles, and upcoming sessions.
            </p>
          </div>

          {apiError && (
            <div
              role="alert"
              className="p-gutter-md rounded border border-light-error/40 dark:border-dark-error/40 bg-light-error-container/50 dark:bg-dark-error-container/40 text-light-on-error-container dark:text-dark-on-error-container font-body text-body-sm"
            >
              {apiError}
            </div>
          )}

          <form onSubmit={handleSubmit} className="flex flex-col gap-gutter-md" noValidate>
            <div>
              <label
                htmlFor="login-email"
                className="block font-label text-label-md text-light-on-surface dark:text-dark-on-surface mb-1"
              >
                College Email
              </label>
              <input
                id="login-email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (errors.email) setErrors((prev) => ({ ...prev, email: '' }));
                }}
                placeholder="aarav.sharma@microtek.edu.in"
                className="w-full rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container px-gutter-md py-gutter-sm font-body text-body-md text-light-on-surface dark:text-dark-on-surface focus:bg-light-surface-container-lowest dark:focus:bg-dark-surface-container-high focus:border-light-primary dark:focus:border-dark-primary focus:outline-none"
              />
              {errors.email && (
                <p role="alert" className="font-body text-body-sm text-light-error dark:text-dark-error mt-1">
                  {errors.email}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="login-password"
                className="block font-label text-label-md text-light-on-surface dark:text-dark-on-surface mb-1"
              >
                Password
              </label>
              <div className="relative">
                <input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (errors.password) setErrors((prev) => ({ ...prev, password: '' }));
                  }}
                  placeholder="Enter your password"
                  className="w-full rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container pl-gutter-md pr-10 py-gutter-sm font-body text-body-md text-light-on-surface dark:text-dark-on-surface focus:bg-light-surface-container-lowest dark:focus:bg-dark-surface-container-high focus:border-light-primary dark:focus:border-dark-primary focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded inline-flex items-center justify-center text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface cursor-pointer"
                >
                  <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
                    {showPassword ? 'visibility_off' : 'visibility'}
                  </span>
                </button>
              </div>
              {errors.password && (
                <p role="alert" className="font-body text-body-sm text-light-error dark:text-dark-error mt-1">
                  {errors.password}
                </p>
              )}
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-2.5 px-gutter-md rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg hover:opacity-95 disabled:opacity-60 transition-opacity cursor-pointer"
            >
              {submitting ? 'Signing in…' : 'Sign In'}
            </button>
          </form>

          <div className="relative flex items-center justify-center">
            <div className="border-t border-light-outline-variant dark:border-dark-outline-variant w-full" />
            <span className="px-gutter-sm bg-light-surface-container-lowest dark:bg-dark-surface-container-low font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant whitespace-nowrap">
              or explore offline UI demo
            </span>
            <div className="border-t border-light-outline-variant dark:border-dark-outline-variant w-full" />
          </div>

          <button
            type="button"
            onClick={onDemoSignIn}
            className="w-full py-2.5 px-gutter-md rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface font-label text-label-lg hover:bg-light-surface-container dark:hover:bg-dark-surface-container-high transition-colors cursor-pointer"
          >
            Open Demo Mode (Offline Sample Data)
          </button>

          <p className="text-center font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
            New to CampusCircle?{' '}
            <button
              type="button"
              onClick={onGoRegister}
              className="font-label text-light-primary dark:text-dark-primary hover:underline cursor-pointer"
            >
              Create a student account
            </button>
          </p>

          <p className="text-center font-body text-body-sm text-light-outline dark:text-dark-outline border-t border-light-outline-variant dark:border-dark-outline-variant pt-gutter-md">
            Secured with JWT &amp; HttpOnly session cookies against Microtek College&apos;s MongoDB student database.
          </p>
        </div>
      </main>
    </div>
  );
}
