import { FormEvent, useState } from 'react';
import { Modal } from '../components/Modal';
import { EmptyState } from '../components/StateViews';
import { Proficiency, SkillItem } from '../types';
import { validateSkillForm, ValidationErrors } from '../utils/campusLogic';

interface MySkillsViewProps {
  teachSkills: SkillItem[];
  learnSkills: SkillItem[];
  onAddSkill: (list: 'teach' | 'learn', item: Omit<SkillItem, 'id'>) => Promise<void> | void;
  onUpdateSkill: (list: 'teach' | 'learn', item: SkillItem) => Promise<void> | void;
  onDeleteSkill: (list: 'teach' | 'learn', skillId: string) => Promise<void> | void;
}

const CATEGORIES = [
  'Programming',
  'Frontend',
  'Data & Databases',
  'Design',
  'Developer Tools',
  'Communication',
  'Research & Writing',
];

export function MySkillsView({
  teachSkills,
  learnSkills,
  onAddSkill,
  onUpdateSkill,
  onDeleteSkill,
}: MySkillsViewProps) {
  const [search, setSearch] = useState('');
  const [levelFilter, setLevelFilter] = useState<Proficiency | 'All'>('All');
  const [modalOpen, setModalOpen] = useState(false);
  const [targetList, setTargetList] = useState<'teach' | 'learn'>('teach');
  const [editingSkill, setEditingSkill] = useState<SkillItem | null>(null);

  const [name, setName] = useState('');
  const [level, setLevel] = useState<Proficiency>('Intermediate');
  const [category, setCategory] = useState(CATEGORIES[0]);
  const [description, setDescription] = useState('');
  const [errors, setErrors] = useState<ValidationErrors>({});
  const [saving, setSaving] = useState(false);

  const openAddModal = (list: 'teach' | 'learn') => {
    setTargetList(list);
    setEditingSkill(null);
    setName('');
    setLevel(list === 'teach' ? 'Intermediate' : 'Beginner');
    setCategory(CATEGORIES[0]);
    setDescription('');
    setErrors({});
    setModalOpen(true);
  };

  const openEditModal = (list: 'teach' | 'learn', skill: SkillItem) => {
    setTargetList(list);
    setEditingSkill(skill);
    setName(skill.name);
    setLevel(skill.level);
    setCategory(skill.category);
    setDescription(skill.description ?? '');
    setErrors({});
    setModalOpen(true);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const listItems = targetList === 'teach' ? teachSkills : learnSkills;
    const validation = validateSkillForm({ name, category }, listItems, editingSkill?.id);
    if (Object.keys(validation).length > 0) {
      setErrors(validation);
      return;
    }

    setSaving(true);
    try {
      if (editingSkill) {
        await onUpdateSkill(targetList, {
          ...editingSkill,
          name: name.trim(),
          level,
          category,
          description: description.trim(),
        });
      } else {
        await onAddSkill(targetList, {
          name: name.trim(),
          level,
          category,
          description: description.trim(),
        });
      }
      setModalOpen(false);
    } catch (err) {
      setErrors({
        name: err instanceof Error ? err.message : 'Unable to save skill.',
      });
    } finally {
      setSaving(false);
    }
  };

  const filterList = (items: SkillItem[]) =>
    items.filter((item) => {
      const q = search.trim().toLowerCase();
      if (q) {
        const hay = `${item.name} ${item.category} ${item.description ?? ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      if (levelFilter !== 'All' && item.level !== levelFilter) return false;
      return true;
    });

  const filteredTeach = filterList(teachSkills);
  const filteredLearn = filterList(learnSkills);

  return (
    <div className="flex flex-col gap-gutter-lg">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-md">
        <div>
          <h1 className="font-headline text-headline-lg text-light-on-surface dark:text-dark-on-surface">
            My Skills
          </h1>
          <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Manage what you can mentor peers on and the skills you are actively building.
          </p>
        </div>

        <div className="flex items-center gap-gutter-sm">
          <button
            type="button"
            onClick={() => openAddModal('teach')}
            className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-sm rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg hover:opacity-95 cursor-pointer whitespace-nowrap"
          >
            <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
              add
            </span>
            <span>Add Skill</span>
          </button>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-md p-gutter-md flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-gutter-md">
        <div className="relative flex-1 max-w-md">
          <span
            className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-light-outline dark:text-dark-outline text-title-lg pointer-events-none"
            aria-hidden="true"
          >
            search
          </span>
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            aria-label="Filter your skills"
            placeholder="Filter by skill name or category..."
            className="w-full rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container pl-10 pr-gutter-md py-gutter-sm font-body text-body-md text-light-on-surface dark:text-dark-on-surface"
          />
        </div>

        <div className="flex items-center gap-1 p-1 rounded bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant">
          {(['All', 'Beginner', 'Intermediate', 'Advanced'] as const).map((lvl) => (
            <button
              key={lvl}
              type="button"
              onClick={() => setLevelFilter(lvl)}
              className={`px-gutter-sm py-1.5 rounded font-label text-label-md transition-colors cursor-pointer whitespace-nowrap ${
                levelFilter === lvl
                  ? 'bg-light-surface-container-lowest dark:bg-dark-surface-container-high text-light-primary dark:text-dark-primary shadow-sm'
                  : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface'
              }`}
            >
              {lvl}
            </button>
          ))}
        </div>
      </div>

      {/* Two Columns: Teach & Learn */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-gutter-lg items-start">
        {/* Teach Column */}
        <section className="bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-md p-gutter-lg shadow-sm flex flex-col gap-gutter-md">
          <header className="flex items-center justify-between gap-gutter-sm">
            <div className="flex items-center gap-gutter-sm">
              <span
                className="material-symbols-outlined text-light-tertiary dark:text-dark-tertiary text-headline-md"
                aria-hidden="true"
              >
                school
              </span>
              <h2 className="font-title text-title-lg text-light-on-surface dark:text-dark-on-surface">
                Skills I Can Teach ({teachSkills.length})
              </h2>
            </div>
            <button
              type="button"
              onClick={() => openAddModal('teach')}
              className="font-label text-label-md text-light-primary dark:text-dark-primary hover:underline cursor-pointer"
            >
              + Add teaching skill
            </button>
          </header>

          {filteredTeach.length === 0 ? (
            <EmptyState
              icon="school"
              title="No matching teaching skills"
              description="Add a skill you feel comfortable mentoring classmates on, or clear your active filter."
              actionLabel="Add Teaching Skill"
              onAction={() => openAddModal('teach')}
            />
          ) : (
            <div className="flex flex-col gap-gutter-sm">
              {filteredTeach.map((skill) => (
                <article
                  key={skill.id}
                  className="p-gutter-md rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container flex flex-col gap-gutter-xs"
                >
                  <div className="flex items-start justify-between gap-gutter-sm">
                    <div>
                      <h3 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
                        {skill.name}
                      </h3>
                      <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        {skill.category} ·{' '}
                        <span className="text-light-tertiary dark:text-dark-tertiary font-medium">
                          {skill.level}
                        </span>
                      </p>
                    </div>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => openEditModal('teach', skill)}
                        aria-label={`Edit ${skill.name}`}
                        className="w-8 h-8 rounded inline-flex items-center justify-center text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface-container dark:hover:bg-dark-surface-container-high cursor-pointer"
                      >
                        <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
                          edit
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteSkill('teach', skill.id)}
                        aria-label={`Remove ${skill.name}`}
                        className="w-8 h-8 rounded inline-flex items-center justify-center text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-error-container hover:text-light-on-error-container cursor-pointer"
                      >
                        <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
                          delete
                        </span>
                      </button>
                    </div>
                  </div>
                  {skill.description && (
                    <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      {skill.description}
                    </p>
                  )}
                </article>
              ))}
            </div>
          )}
        </section>

        {/* Learn Column */}
        <section className="bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-md p-gutter-lg shadow-sm flex flex-col gap-gutter-md">
          <header className="flex items-center justify-between gap-gutter-sm">
            <div className="flex items-center gap-gutter-sm">
              <span
                className="material-symbols-outlined text-light-secondary dark:text-dark-secondary text-headline-md"
                aria-hidden="true"
              >
                auto_stories
              </span>
              <h2 className="font-title text-title-lg text-light-on-surface dark:text-dark-on-surface">
                Skills I Want to Learn ({learnSkills.length})
              </h2>
            </div>
            <button
              type="button"
              onClick={() => openAddModal('learn')}
              className="font-label text-label-md text-light-primary dark:text-dark-primary hover:underline cursor-pointer"
            >
              + Add learning goal
            </button>
          </header>

          {filteredLearn.length === 0 ? (
            <EmptyState
              icon="auto_stories"
              title="No matching learning goals"
              description="Add a skill you want to pick up this term to surface better peer matches."
              actionLabel="Add Learning Goal"
              onAction={() => openAddModal('learn')}
            />
          ) : (
            <div className="flex flex-col gap-gutter-sm">
              {filteredLearn.map((skill) => (
                <article
                  key={skill.id}
                  className="p-gutter-md rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container flex flex-col gap-gutter-xs"
                >
                  <div className="flex items-start justify-between gap-gutter-sm">
                    <div>
                      <h3 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
                        {skill.name}
                      </h3>
                      <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        {skill.category} ·{' '}
                        <span className="text-light-secondary dark:text-dark-secondary font-medium">
                          {skill.level}
                        </span>
                      </p>
                    </div>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => openEditModal('learn', skill)}
                        aria-label={`Edit ${skill.name}`}
                        className="w-8 h-8 rounded inline-flex items-center justify-center text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface-container dark:hover:bg-dark-surface-container-high cursor-pointer"
                      >
                        <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
                          edit
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteSkill('learn', skill.id)}
                        aria-label={`Remove ${skill.name}`}
                        className="w-8 h-8 rounded inline-flex items-center justify-center text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-error-container hover:text-light-on-error-container cursor-pointer"
                      >
                        <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
                          delete
                        </span>
                      </button>
                    </div>
                  </div>
                  {skill.description && (
                    <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      {skill.description}
                    </p>
                  )}
                </article>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Add / Edit Skill Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingSkill ? `Edit ${editingSkill.name}` : 'Add a Skill'}
        subtitle="Update your skill profile to refine explainable campus matches"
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
              form="skill-editor-form"
              disabled={saving}
              className="px-gutter-md py-gutter-sm rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg hover:opacity-95 disabled:opacity-60 cursor-pointer"
            >
              {saving ? 'Saving…' : editingSkill ? 'Save Changes' : 'Add Skill'}
            </button>
          </>
        }
      >
        <form id="skill-editor-form" onSubmit={handleSubmit} className="flex flex-col gap-gutter-md" noValidate>
          {!editingSkill && (
            <div>
              <span className="block font-label text-label-md text-light-on-surface dark:text-dark-on-surface mb-1">
                Skill Direction
              </span>
              <div className="grid grid-cols-2 gap-gutter-sm">
                <button
                  type="button"
                  onClick={() => setTargetList('teach')}
                  className={`py-gutter-sm px-gutter-md rounded border font-label text-label-md cursor-pointer ${
                    targetList === 'teach'
                      ? 'bg-light-tertiary-container dark:bg-dark-tertiary-container border-light-tertiary text-light-on-tertiary-container dark:text-dark-on-tertiary-container'
                      : 'border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface-variant dark:text-dark-on-surface-variant'
                  }`}
                >
                  I Can Teach
                </button>
                <button
                  type="button"
                  onClick={() => setTargetList('learn')}
                  className={`py-gutter-sm px-gutter-md rounded border font-label text-label-md cursor-pointer ${
                    targetList === 'learn'
                      ? 'bg-light-secondary-container dark:bg-dark-secondary-container border-light-secondary text-light-on-secondary-container dark:text-dark-on-secondary-container'
                      : 'border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface-variant dark:text-dark-on-surface-variant'
                  }`}
                >
                  I Want to Learn
                </button>
              </div>
            </div>
          )}

          <div>
            <label
              htmlFor="skill-name-input"
              className="block font-label text-label-md text-light-on-surface dark:text-dark-on-surface mb-1"
            >
              Skill Name
            </label>
            <input
              id="skill-name-input"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g., TypeScript, Docker, Technical Writing"
              className="w-full rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container px-gutter-md py-gutter-sm font-body text-body-md text-light-on-surface dark:text-dark-on-surface"
            />
            {errors.name && (
              <p role="alert" className="font-body text-body-sm text-light-error dark:text-dark-error mt-1">
                {errors.name}
              </p>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
            <div>
              <label
                htmlFor="skill-category-select"
                className="block font-label text-label-md text-light-on-surface dark:text-dark-on-surface mb-1"
              >
                Category
              </label>
              <select
                id="skill-category-select"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container px-gutter-sm py-gutter-sm font-body text-body-md text-light-on-surface dark:text-dark-on-surface"
              >
                {CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="skill-level-select"
                className="block font-label text-label-md text-light-on-surface dark:text-dark-on-surface mb-1"
              >
                Proficiency Level
              </label>
              <select
                id="skill-level-select"
                value={level}
                onChange={(e) => setLevel(e.target.value as Proficiency)}
                className="w-full rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container px-gutter-sm py-gutter-sm font-body text-body-md text-light-on-surface dark:text-dark-on-surface"
              >
                <option value="Beginner">Beginner</option>
                <option value="Intermediate">Intermediate</option>
                <option value="Advanced">Advanced</option>
              </select>
            </div>
          </div>

          <div>
            <label
              htmlFor="skill-desc-input"
              className="block font-label text-label-md text-light-on-surface dark:text-dark-on-surface mb-1"
            >
              Topics & Context (Optional)
            </label>
            <textarea
              id="skill-desc-input"
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Briefly describe what you can help with or want to practice"
              className="w-full rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container px-gutter-md py-gutter-sm font-body text-body-md text-light-on-surface dark:text-dark-on-surface"
            />
          </div>
        </form>
      </Modal>
    </div>
  );
}
