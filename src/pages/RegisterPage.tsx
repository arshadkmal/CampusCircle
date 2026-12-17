import { FormEvent, useState } from 'react';
import { ApiError } from '../services/api';
import { AcademicYear, CourseName } from '../types';
import { validateRegisterForm, ValidationErrors } from '../utils/campusLogic';

export interface RegisterPayload {
  name: string;
  email: string;
  password: string;
  major: CourseName;
  year: AcademicYear;
  university: string;
  initialTeachSkill: string;
  initialLearnSkill: string;
}

interface RegisterPageProps {
  onRegister: (payload: RegisterPayload) => Promise<void>;
  onGoLogin: () => void;
  onGoLanding: () => void;
}

export function RegisterPage({ onRegister, onGoLogin, onGoLanding }: RegisterPageProps) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [university, setUniversity] = useState('Microtek College');
  const [major, setMajor] = useState<CourseName>('BCA');
  const [year, setYear] = useState<AcademicYear>('2nd Year');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [initialTeachSkill, setInitialTeachSkill] = useState('');
  const [initialLearnSkill, setInitialLearnSkill] = useState('');
  const [errors, setErrors] = useState<ValidationErrors>({});
  const [apiError, setApiError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setApiError('');
    const validation = validateRegisterForm({
      name,
      email,
      major,
      year,
      password,
      confirmPassword,
    });
    const trimmedTeach = initialTeachSkill.trim();
    const trimmedLearn = initialLearnSkill.trim();
    if (trimmedTeach && (trimmedTeach.length < 2 || trimmedTeach.length > 80)) {
      validation.initialTeachSkill = 'Skill name must be between 2 and 80 characters.';
    }
    if (trimmedLearn && (trimmedLearn.length < 2 || trimmedLearn.length > 80)) {
      validation.initialLearnSkill = 'Skill name must be between 2 and 80 characters.';
    }
    if (Object.keys(validation).length > 0) {
      setErrors(validation);
      return;
    }
    setErrors({});
    setSubmitting(true);
    try {
      await onRegister({
        name: name.trim(),
        email: email.trim(),
        password,
        major,
        year,
        university: university.trim() || 'Microtek College',
        initialTeachSkill: trimmedTeach,
        initialLearnSkill: trimmedLearn,
      });
    } catch (err) {
      const message =
        err instanceof ApiError
          ? err.message
          : 'Unable to create your account right now. Please try again.';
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
          onClick={onGoLogin}
          className="font-label text-label-md text-light-primary dark:text-dark-primary hover:underline cursor-pointer"
        >
          Already have an account? Sign in
        </button>
      </header>

      <main className="flex-1 flex items-center justify-center px-gutter-md py-gutter-xl">
        <div className="w-full max-w-xl bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-md p-gutter-xl shadow-sm flex flex-col gap-gutter-lg">
          <div>
            <h1 className="font-headline text-headline-lg text-light-on-surface dark:text-dark-on-surface">
              Create your Microtek College profile
            </h1>
            <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant mt-1">
              Set up your course details and starter skills to match with BCA, MCA, and BSc IT classmates.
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
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
              <div>
                <label
                  htmlFor="reg-name"
                  className="block font-label text-label-md text-light-on-surface dark:text-dark-on-surface mb-1"
                >
                  Full Name
                </label>
                <input
                  id="reg-name"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Karan Verma"
                  className="w-full rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container px-gutter-md py-gutter-sm font-body text-body-md text-light-on-surface dark:text-dark-on-surface focus:outline-none focus:border-light-primary dark:focus:border-dark-primary"
                />
                {errors.name && (
                  <p role="alert" className="font-body text-body-sm text-light-error dark:text-dark-error mt-1">
                    {errors.name}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="reg-email"
                  className="block font-label text-label-md text-light-on-surface dark:text-dark-on-surface mb-1"
                >
                  College Email
                </label>
                <input
                  id="reg-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="karan.verma@microtek.edu.in"
                  className="w-full rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container px-gutter-md py-gutter-sm font-body text-body-md text-light-on-surface dark:text-dark-on-surface focus:outline-none focus:border-light-primary dark:focus:border-dark-primary"
                />
                {errors.email && (
                  <p role="alert" className="font-body text-body-sm text-light-error dark:text-dark-error mt-1">
                    {errors.email}
                  </p>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-gutter-md">
              <div className="sm:col-span-2">
                <label
                  htmlFor="reg-major"
                  className="block font-label text-label-md text-light-on-surface dark:text-dark-on-surface mb-1"
                >
                  Course
                </label>
                <select
                  id="reg-major"
                  value={major}
                  onChange={(e) => setMajor(e.target.value as CourseName)}
                  className="w-full rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container px-gutter-md py-gutter-sm font-body text-body-md text-light-on-surface dark:text-dark-on-surface focus:outline-none focus:border-light-primary dark:focus:border-dark-primary"
                >
                  <option value="BCA">BCA (Bachelor of Computer Applications)</option>
                  <option value="MCA">MCA (Master of Computer Applications)</option>
                  <option value="BSc IT">BSc IT (B.Sc. Information Technology)</option>
                </select>
                {errors.major && (
                  <p role="alert" className="font-body text-body-sm text-light-error dark:text-dark-error mt-1">
                    {errors.major}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="reg-year"
                  className="block font-label text-label-md text-light-on-surface dark:text-dark-on-surface mb-1"
                >
                  Academic Year
                </label>
                <select
                  id="reg-year"
                  value={year}
                  onChange={(e) => setYear(e.target.value as AcademicYear)}
                  className="w-full rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container px-gutter-sm py-gutter-sm font-body text-body-md text-light-on-surface dark:text-dark-on-surface"
                >
                  <option value="1st Year">1st Year</option>
                  <option value="2nd Year">2nd Year</option>
                  <option value="3rd Year">3rd Year</option>
                </select>
              </div>
            </div>

            <div>
              <label
                htmlFor="reg-university"
                className="block font-label text-label-md text-light-on-surface dark:text-dark-on-surface mb-1"
              >
                College Name
              </label>
              <input
                id="reg-university"
                type="text"
                value={university}
                onChange={(e) => setUniversity(e.target.value)}
                className="w-full rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container px-gutter-md py-gutter-sm font-body text-body-md text-light-on-surface dark:text-dark-on-surface"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
              <div>
                <label
                  htmlFor="reg-password"
                  className="block font-label text-label-md text-light-on-surface dark:text-dark-on-surface mb-1"
                >
                  Password
                </label>
                <input
                  id="reg-password"
                  type="password"
                  autoComplete="new-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="At least 8 characters"
                  className="w-full rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container px-gutter-md py-gutter-sm font-body text-body-md text-light-on-surface dark:text-dark-on-surface"
                />
                {errors.password && (
                  <p role="alert" className="font-body text-body-sm text-light-error dark:text-dark-error mt-1">
                    {errors.password}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="reg-confirm-password"
                  className="block font-label text-label-md text-light-on-surface dark:text-dark-on-surface mb-1"
                >
                  Confirm Password
                </label>
                <input
                  id="reg-confirm-password"
                  type="password"
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter password"
                  className="w-full rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container px-gutter-md py-gutter-sm font-body text-body-md text-light-on-surface dark:text-dark-on-surface"
                />
                {errors.confirmPassword && (
                  <p role="alert" className="font-body text-body-sm text-light-error dark:text-dark-error mt-1">
                    {errors.confirmPassword}
                  </p>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md pt-gutter-sm border-t border-light-outline-variant dark:border-dark-outline-variant">
              <div>
                <label
                  htmlFor="reg-teach"
                  className="block font-label text-label-md text-light-on-surface dark:text-dark-on-surface mb-1"
                >
                  Skill You Can Teach (Optional)
                </label>
                <input
                  id="reg-teach"
                  type="text"
                  value={initialTeachSkill}
                  onChange={(e) => setInitialTeachSkill(e.target.value)}
                  placeholder="e.g., C++, Python"
                  className="w-full rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container px-gutter-md py-gutter-sm font-body text-body-md text-light-on-surface dark:text-dark-on-surface"
                />
                {errors.initialTeachSkill && (
                  <p role="alert" className="font-body text-body-sm text-light-error dark:text-dark-error mt-1">
                    {errors.initialTeachSkill}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="reg-learn"
                  className="block font-label text-label-md text-light-on-surface dark:text-dark-on-surface mb-1"
                >
                  Skill You Want to Learn (Optional)
                </label>
                <input
                  id="reg-learn"
                  type="text"
                  value={initialLearnSkill}
                  onChange={(e) => setInitialLearnSkill(e.target.value)}
                  placeholder="e.g., React, TypeScript"
                  className="w-full rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container px-gutter-md py-gutter-sm font-body text-body-md text-light-on-surface dark:text-dark-on-surface"
                />
                {errors.initialLearnSkill && (
                  <p role="alert" className="font-body text-body-sm text-light-error dark:text-dark-error mt-1">
                    {errors.initialLearnSkill}
                  </p>
                )}
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-2.5 px-gutter-md rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg hover:opacity-95 disabled:opacity-60 transition-opacity cursor-pointer"
            >
              {submitting ? 'Creating student account…' : 'Create Student Account'}
            </button>
          </form>

          <p className="text-center font-body text-body-sm text-light-outline dark:text-dark-outline">
            Your account and starter skills are saved directly to CampusCircle&apos;s MongoDB database.
          </p>
        </div>
      </main>
    </div>
  );
}
