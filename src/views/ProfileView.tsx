import { FormEvent, useEffect, useState } from 'react';
import { Avatar } from '../components/Avatar';
import { AvailabilitySlot, SkillItem, UserProfile } from '../types';
import {
  calculateProfileCompletion,
  validateProfileForm,
  ValidationErrors,
} from '../utils/campusLogic';

interface ProfileViewProps {
  profile: UserProfile;
  teachSkills: SkillItem[];
  learnSkills: SkillItem[];
  onSaveProfile: (updated: UserProfile) => Promise<void> | void;
  onNavigateSkills: () => void;
}

export function ProfileView({
  profile,
  teachSkills,
  learnSkills,
  onSaveProfile,
  onNavigateSkills,
}: ProfileViewProps) {
  const [form, setForm] = useState<UserProfile>(profile);
  const [errors, setErrors] = useState<ValidationErrors>({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setForm(profile);
  }, [profile]);

  const completion = calculateProfileCompletion(form, teachSkills, learnSkills);

  const toggleSlot = (day: AvailabilitySlot['day'], period: 'morning' | 'afternoon' | 'evening') => {
    setForm((prev) => ({
      ...prev,
      availability: prev.availability.map((slot) =>
        slot.day === day ? { ...slot, [period]: !slot[period] } : slot,
      ),
    }));
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const validation = validateProfileForm({
      name: form.name,
      major: form.major,
      university: form.university,
      email: form.email,
      bio: form.bio,
    });
    if (Object.keys(validation).length > 0) {
      setErrors(validation);
      return;
    }
    setErrors({});
    setSaving(true);
    try {
      await onSaveProfile({
        ...form,
        name: form.name.trim(),
        major: form.major.trim(),
        university: form.university.trim(),
        email: form.email.trim(),
        avatarUrl: form.avatarUrl.trim(),
        bio: form.bio.trim(),
        shortRole: `${form.major.trim()} · ${form.year}`,
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="flex flex-col gap-gutter-lg">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-md">
        <div>
          <h1 className="font-headline text-headline-lg text-light-on-surface dark:text-dark-on-surface">
            My Student Profile
          </h1>
          <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Keep your academic background and weekly availability updated for better peer matches.
          </p>
        </div>

        <div className="flex items-center gap-gutter-sm px-gutter-md py-gutter-sm rounded bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant">
          <span className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Completion
          </span>
          <span className="font-mono text-title-md text-light-primary dark:text-dark-primary tabular-nums">
            {completion.percent}%
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-start">
        <form
          onSubmit={handleSubmit}
          noValidate
          className="lg:col-span-8 bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-md p-gutter-lg shadow-sm flex flex-col gap-gutter-lg"
        >
          <div className="flex items-center gap-gutter-md pb-gutter-md border-b border-light-outline-variant dark:border-dark-outline-variant">
            <Avatar name={form.name} src={form.avatarUrl} sizeClass="w-16 h-16" />
            <div>
              <h2 className="font-title text-title-lg text-light-on-surface dark:text-dark-on-surface">
                {form.name || 'Student Name'}
              </h2>
              <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {form.major} · {form.year} · {form.university}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
            <div>
              <label
                htmlFor="profile-name"
                className="block font-label text-label-md text-light-on-surface dark:text-dark-on-surface mb-1"
              >
                Full Name
              </label>
              <input
                id="profile-name"
                type="text"
                value={form.name}
                onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                className="w-full rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container px-gutter-md py-gutter-sm font-body text-body-md text-light-on-surface dark:text-dark-on-surface"
              />
              {errors.name && (
                <p role="alert" className="font-body text-body-sm text-light-error dark:text-dark-error mt-1">
                  {errors.name}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="profile-email"
                className="block font-label text-label-md text-light-on-surface dark:text-dark-on-surface mb-1"
              >
                College Email
              </label>
              <input
                id="profile-email"
                type="email"
                value={form.email}
                readOnly
                className="w-full rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container dark:bg-dark-surface-container-high px-gutter-md py-gutter-sm font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant cursor-not-allowed"
              />
              <p className="font-body text-body-sm text-light-outline dark:text-dark-outline mt-1">
                Registered college email (read-only)
              </p>
            </div>

            <div>
              <label
                htmlFor="profile-major"
                className="block font-label text-label-md text-light-on-surface dark:text-dark-on-surface mb-1"
              >
                Course
              </label>
              <select
                id="profile-major"
                value={form.major}
                onChange={(e) => setForm((p) => ({ ...p, major: e.target.value }))}
                className="w-full rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container px-gutter-md py-gutter-sm font-body text-body-md text-light-on-surface dark:text-dark-on-surface"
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
                htmlFor="profile-year"
                className="block font-label text-label-md text-light-on-surface dark:text-dark-on-surface mb-1"
              >
                Academic Year
              </label>
              <select
                id="profile-year"
                value={form.year}
                onChange={(e) => setForm((p) => ({ ...p, year: e.target.value }))}
                className="w-full rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container px-gutter-md py-gutter-sm font-body text-body-md text-light-on-surface dark:text-dark-on-surface"
              >
                <option value="1st Year">1st Year</option>
                <option value="2nd Year">2nd Year</option>
                <option value="3rd Year">3rd Year</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="profile-university"
                className="block font-label text-label-md text-light-on-surface dark:text-dark-on-surface mb-1"
              >
                College
              </label>
              <input
                id="profile-university"
                type="text"
                value={form.university}
                onChange={(e) => setForm((p) => ({ ...p, university: e.target.value }))}
                className="w-full rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container px-gutter-md py-gutter-sm font-body text-body-md text-light-on-surface dark:text-dark-on-surface"
              />
              {errors.university && (
                <p role="alert" className="font-body text-body-sm text-light-error dark:text-dark-error mt-1">
                  {errors.university}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="profile-mode"
                className="block font-label text-label-md text-light-on-surface dark:text-dark-on-surface mb-1"
              >
                Preferred Session Format
              </label>
              <select
                id="profile-mode"
                value={form.preferredMode}
                onChange={(e) =>
                  setForm((p) => ({
                    ...p,
                    preferredMode: e.target.value as UserProfile['preferredMode'],
                  }))
                }
                className="w-full rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container px-gutter-md py-gutter-sm font-body text-body-md text-light-on-surface dark:text-dark-on-surface"
              >
                <option value="In-person & Hybrid">In-person & Hybrid</option>
                <option value="In-person Only">In-person Only</option>
                <option value="Online Only">Online Only</option>
              </select>
            </div>

            <div className="sm:col-span-2">
              <label
                htmlFor="profile-avatar-url"
                className="block font-label text-label-md text-light-on-surface dark:text-dark-on-surface mb-1"
              >
                Profile Image URL (Optional)
              </label>
              <input
                id="profile-avatar-url"
                type="text"
                value={form.avatarUrl}
                onChange={(e) => setForm((p) => ({ ...p, avatarUrl: e.target.value }))}
                placeholder="/images/aarav.jpg or https://..."
                className="w-full rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container px-gutter-md py-gutter-sm font-body text-body-md text-light-on-surface dark:text-dark-on-surface"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="profile-bio"
              className="block font-label text-label-md text-light-on-surface dark:text-dark-on-surface mb-1"
            >
              Student Bio & Learning Goals
            </label>
            <textarea
              id="profile-bio"
              rows={3}
              value={form.bio}
              onChange={(e) => setForm((p) => ({ ...p, bio: e.target.value }))}
              className="w-full rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container px-gutter-md py-gutter-sm font-body text-body-md text-light-on-surface dark:text-dark-on-surface"
            />
            {errors.bio && (
              <p role="alert" className="font-body text-body-sm text-light-error dark:text-dark-error mt-1">
                {errors.bio}
              </p>
            )}
          </div>

          {/* Weekly Availability Matrix */}
          <div className="flex flex-col gap-gutter-sm pt-gutter-sm border-t border-light-outline-variant dark:border-dark-outline-variant">
            <div className="flex items-center justify-between gap-gutter-sm">
              <div>
                <h3 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
                  Weekly Campus Availability
                </h3>
                <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {completion.nextPrompt}
                </p>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left">
                <thead>
                  <tr className="border-b border-light-outline-variant dark:border-dark-outline-variant">
                    <th className="py-2 pr-gutter-md font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      Day
                    </th>
                    <th className="py-2 px-gutter-sm font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      Morning
                    </th>
                    <th className="py-2 px-gutter-sm font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      Afternoon
                    </th>
                    <th className="py-2 px-gutter-sm font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      Evening
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {form.availability.map((slot) => (
                    <tr
                      key={slot.day}
                      className="border-b border-light-outline-variant/60 dark:border-dark-outline-variant/60 last:border-b-0"
                    >
                      <td className="py-2.5 pr-gutter-md font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
                        {slot.day}
                      </td>
                      {(['morning', 'afternoon', 'evening'] as const).map((period) => {
                        const active = slot[period];
                        return (
                          <td key={period} className="py-2 px-gutter-sm">
                            <button
                              type="button"
                              aria-pressed={active}
                              aria-label={`${slot.day} ${period} availability`}
                              onClick={() => toggleSlot(slot.day, period)}
                              className={`px-gutter-sm py-1.5 rounded font-label text-label-md border transition-colors cursor-pointer whitespace-nowrap ${
                                active
                                  ? 'bg-light-primary-container dark:bg-dark-primary-container border-light-primary/40 dark:border-dark-primary/40 text-light-on-primary-container dark:text-dark-on-primary-container'
                                  : 'bg-light-surface-container-low dark:bg-dark-surface-container border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface'
                              }`}
                            >
                              {active ? 'Available' : 'Unavailable'}
                            </button>
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="flex justify-end gap-gutter-sm pt-gutter-sm border-t border-light-outline-variant dark:border-dark-outline-variant">
            <button
              type="button"
              onClick={() => {
                setForm(profile);
                setErrors({});
              }}
              className="px-gutter-md py-gutter-sm rounded border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface font-label text-label-lg hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container cursor-pointer"
            >
              Reset Changes
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-gutter-md py-gutter-sm rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg hover:opacity-95 disabled:opacity-60 cursor-pointer"
            >
              {saving ? 'Saving…' : 'Save Profile'}
            </button>
          </div>
        </form>

        {/* Public Peer Preview Card */}
        <aside className="lg:col-span-4 bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-md p-gutter-lg shadow-sm flex flex-col gap-gutter-md">
          <h2 className="font-title text-title-lg text-light-on-surface dark:text-dark-on-surface">
            Peer Directory Preview
          </h2>
          <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
            This is how classmates see your card in Discover Students.
          </p>

          <div className="p-gutter-md rounded bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant flex flex-col gap-gutter-md">
            <div className="flex items-center gap-gutter-sm">
              <Avatar name={form.name} src={form.avatarUrl} sizeClass="w-11 h-11" />
              <div className="min-w-0">
                <p className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface truncate">
                  {form.name}
                </p>
                <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
                  {form.major} · {form.year}
                </p>
              </div>
            </div>

            <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {form.bio}
            </p>

            <div className="flex flex-col gap-gutter-xs">
              <p className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface">
                Teaches ({teachSkills.length})
              </p>
              <div className="flex flex-wrap gap-gutter-xs">
                {teachSkills.map((s) => (
                  <span
                    key={s.id}
                    className="px-gutter-sm py-gutter-xs rounded-full bg-light-tertiary-container dark:bg-dark-tertiary-container text-light-on-tertiary-container dark:text-dark-on-tertiary-container font-label text-label-sm"
                  >
                    {s.name}
                  </span>
                ))}
              </div>
            </div>

            <div className="flex flex-col gap-gutter-xs">
              <p className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface">
                Wants to learn ({learnSkills.length})
              </p>
              <div className="flex flex-wrap gap-gutter-xs">
                {learnSkills.map((s) => (
                  <span
                    key={s.id}
                    className="px-gutter-sm py-gutter-xs rounded-full bg-light-secondary-container dark:bg-dark-secondary-container text-light-on-secondary-container dark:text-dark-on-secondary-container font-label text-label-sm"
                  >
                    {s.name}
                  </span>
                ))}
              </div>
            </div>

            <button
              type="button"
              onClick={onNavigateSkills}
              className="w-full py-gutter-sm px-gutter-md rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low font-label text-label-md text-light-primary dark:text-dark-primary hover:bg-light-surface-container cursor-pointer"
            >
              Manage Skills
            </button>
          </div>
        </aside>
      </div>
    </div>
  );
}
