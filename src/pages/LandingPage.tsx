import { useState } from 'react';
import { Avatar } from '../components/Avatar';
import { AVATAR_URLS } from '../data/initialData';

interface LandingPageProps {
  onNavigateLogin: () => void;
  onNavigateRegister: () => void;
  onEnterDemoDashboard: () => void;
  darkMode: boolean;
  onToggleDarkMode: () => void;
}

const HERO_IMAGE_SRC = '/src/assets/images/hero_microtek_students_1797356335584.jpg';

export function LandingPage({
  onNavigateLogin,
  onNavigateRegister,
  onEnterDemoDashboard,
  darkMode,
  onToggleDarkMode,
}: LandingPageProps) {
  const [heroImgError, setHeroImgError] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <div className="min-h-screen bg-light-background dark:bg-dark-background text-light-on-background dark:text-dark-on-background flex flex-col">
      {/* 3-Zone Top Navigation Bar */}
      <header className="sticky top-0 z-30 bg-light-surface-container-lowest/95 dark:bg-dark-surface-container-lowest/95 backdrop-blur-sm border-b border-light-outline-variant dark:border-dark-outline-variant">
        <div className="max-w-7xl mx-auto px-gutter-md lg:px-gutter-lg h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Brand Wordmark */}
          <a
            href="#top"
            className="flex items-center gap-gutter-sm whitespace-nowrap shrink-0"
          >
            <span className="w-8 h-8 rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary inline-flex items-center justify-center flex-shrink-0">
              <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
                hub
              </span>
            </span>
            <span className="font-headline text-title-lg text-light-on-surface dark:text-dark-on-surface">
              CampusCircle
            </span>
          </a>

          {/* Zone 2: 4 Single-line Nav Links */}
          <nav
            aria-label="Primary landing navigation"
            className="hidden md:flex items-center gap-gutter-lg font-label text-label-lg text-light-on-surface-variant dark:text-dark-on-surface-variant"
          >
            <a
              href="#how-it-works"
              className="hover:text-light-on-surface dark:hover:text-dark-on-surface hover:underline underline-offset-4 whitespace-nowrap shrink-0 transition-colors"
            >
              How It Works
            </a>
            <a
              href="#skill-circles"
              className="hover:text-light-on-surface dark:hover:text-dark-on-surface hover:underline underline-offset-4 whitespace-nowrap shrink-0 transition-colors"
            >
              Skill Circles
            </a>
            <a
              href="#stories"
              className="hover:text-light-on-surface dark:hover:text-dark-on-surface hover:underline underline-offset-4 whitespace-nowrap shrink-0 transition-colors"
            >
              Student Stories
            </a>
            <button
              type="button"
              onClick={onNavigateLogin}
              className="hover:text-light-on-surface dark:hover:text-dark-on-surface hover:underline underline-offset-4 whitespace-nowrap shrink-0 transition-colors cursor-pointer"
            >
              Log In
            </button>
          </nav>

          {/* Zone 3: 1 Primary CTA */}
          <div className="flex items-center gap-gutter-sm shrink-0">
            <button
              type="button"
              onClick={onNavigateRegister}
              className="hidden sm:inline-flex items-center justify-center px-gutter-md py-gutter-sm rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg hover:opacity-95 transition-opacity whitespace-nowrap shrink-0 cursor-pointer"
            >
              Get Started
            </button>
            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-label="Toggle navigation menu"
              aria-expanded={mobileMenuOpen}
              className="md:hidden inline-flex items-center justify-center w-10 h-10 rounded border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface cursor-pointer"
            >
              <span className="material-symbols-outlined text-headline-md" aria-hidden="true">
                {mobileMenuOpen ? 'close' : 'menu'}
              </span>
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <div className="md:hidden border-t border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest px-gutter-md py-gutter-md flex flex-col gap-gutter-sm">
            <a
              href="#how-it-works"
              onClick={() => setMobileMenuOpen(false)}
              className="py-gutter-xs font-label text-label-lg text-light-on-surface dark:text-dark-on-surface"
            >
              How It Works
            </a>
            <a
              href="#skill-circles"
              onClick={() => setMobileMenuOpen(false)}
              className="py-gutter-xs font-label text-label-lg text-light-on-surface dark:text-dark-on-surface"
            >
              Skill Circles
            </a>
            <a
              href="#stories"
              onClick={() => setMobileMenuOpen(false)}
              className="py-gutter-xs font-label text-label-lg text-light-on-surface dark:text-dark-on-surface"
            >
              Student Stories
            </a>
            <div className="pt-gutter-sm border-t border-light-outline-variant dark:border-dark-outline-variant flex gap-gutter-sm">
              <button
                type="button"
                onClick={onNavigateLogin}
                className="flex-1 py-gutter-sm px-gutter-md rounded border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-lg text-light-on-surface dark:text-dark-on-surface cursor-pointer"
              >
                Log In
              </button>
              <button
                type="button"
                onClick={onNavigateRegister}
                className="flex-1 py-gutter-sm px-gutter-md rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg cursor-pointer"
              >
                Get Started
              </button>
            </div>
          </div>
        )}
      </header>

      <main id="top" className="flex-1">
        {/* Hero Split */}
        <section className="max-w-7xl mx-auto px-gutter-md lg:px-gutter-lg pt-10 lg:pt-16 pb-gutter-xl">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-center gap-gutter-md">
              <p className="font-label text-label-md text-light-tertiary dark:text-dark-tertiary">
                Peer-to-peer college skill exchange · Microtek College (BCA, MCA & BSc IT)
              </p>
              <h1 className="font-display text-[32px] leading-[38px] lg:text-display-lg text-light-on-surface dark:text-dark-on-surface text-balance">
                Learn practical skills from classmates who already know them.
              </h1>
              <p className="font-body text-body-lg text-light-on-surface-variant dark:text-dark-on-surface-variant max-w-xl">
                Trade Python for Figma, SQL for React, or Git workflows for project viva coaching.
                Match with verified Microtek College peers across BCA, MCA, and BSc IT batches.
              </p>

              <div className="flex flex-wrap items-center gap-gutter-md pt-gutter-xs">
                <button
                  type="button"
                  onClick={onNavigateRegister}
                  className="inline-flex items-center justify-center gap-gutter-sm px-6 py-3 rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg hover:opacity-95 transition-opacity cursor-pointer whitespace-nowrap"
                >
                  <span>Create Student Account</span>
                  <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
                    arrow_forward
                  </span>
                </button>
                <button
                  type="button"
                  onClick={onEnterDemoDashboard}
                  className="inline-flex items-center justify-center px-5 py-3 rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low text-light-on-surface dark:text-dark-on-surface font-label text-label-lg hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container transition-colors cursor-pointer whitespace-nowrap"
                >
                  Explore Demo Dashboard
                </button>
              </div>

              <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant pt-gutter-xs">
                No tutoring fees · Explainable peer matching · Built for 1:1 exchanges & small Skill Circles
              </p>
            </div>

            <div className="lg:col-span-6">
              <div className="h-full min-h-[280px] rounded-md overflow-hidden border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container">
                {!heroImgError ? (
                  <img
                    src={HERO_IMAGE_SRC}
                    alt="Four Indian college students at Microtek College collaborating around laptops and notebooks in a bright computer lab"
                    referrerPolicy="no-referrer"
                    onError={() => setHeroImgError(true)}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full p-gutter-xl flex flex-col items-center justify-center text-center gap-gutter-sm">
                    <span
                      className="material-symbols-outlined text-display-md text-light-primary dark:text-dark-primary"
                      aria-hidden="true"
                    >
                      groups
                    </span>
                    <p className="font-title text-title-lg text-light-on-surface dark:text-dark-on-surface">
                      Microtek College Collaborative Labs
                    </p>
                    <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant max-w-sm">
                      Meet in Computer Lab 2, IT Innovation Lab, or hybrid sessions with BCA, MCA, and BSc IT classmates.
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* 4-Column Quantified Campus Proof Strip */}
          <div className="mt-gutter-xl grid grid-cols-2 lg:grid-cols-4 gap-gutter-md">
            {[
              { value: '1,420+', label: 'Active BCA, MCA & BSc IT students' },
              { value: '380', label: 'Peer sessions completed this semester' },
              { value: '42', label: 'Active Microtek Skill Circles' },
              { value: '4.9 / 5', label: 'Average verified peer rating' },
            ].map((stat) => (
              <div
                key={stat.label}
                className="bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-md p-gutter-lg"
              >
                <p className="font-mono text-headline-lg text-light-primary dark:text-dark-primary tabular-nums">
                  {stat.value}
                </p>
                <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant mt-1">
                  {stat.label}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* How It Works */}
        <section
          id="how-it-works"
          className="border-t border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low/50 py-section"
        >
          <div className="max-w-7xl mx-auto px-gutter-md lg:px-gutter-lg flex flex-col gap-gutter-xl">
            <div className="max-w-2xl">
              <h2 className="font-headline text-display-md text-light-on-surface dark:text-dark-on-surface text-balance">
                Structured peer learning without awkward cold outreach
              </h2>
              <p className="font-body text-body-lg text-light-on-surface-variant dark:text-dark-on-surface-variant mt-gutter-sm">
                Every recommendation shows the exact skill overlap and shared campus availability before you send a request.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-gutter-lg">
              {[
                {
                  num: '01.',
                  title: 'List what you teach and want to learn',
                  body: 'Add your proficiency in tools like Python, SQL, Figma, or React alongside your weekly campus availability blocks.',
                  meta: 'Takes under 2 minutes',
                },
                {
                  num: '02.',
                  title: 'Review explainable student matches',
                  body: 'See why a classmate fits your goals—for example, you want React and Ananya (MCA) teaches Advanced React while learning SQL.',
                  meta: 'Transparent match scores',
                },
                {
                  num: '03.',
                  title: 'Meet 1:1 or join a Skill Circle',
                  body: 'Book structured sessions in campus buildings, track milestone progress, and exchange constructive peer feedback.',
                  meta: '1:1 exchanges & 3–6 peer circles',
                },
              ].map((step) => (
                <article
                  key={step.num}
                  className="bg-light-background dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-md p-gutter-lg flex flex-col justify-between gap-gutter-md"
                >
                  <div className="flex flex-col gap-gutter-sm">
                    <span className="font-mono text-title-lg text-light-primary dark:text-dark-primary tabular-nums">
                      {step.num}
                    </span>
                    <h3 className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface">
                      {step.title}
                    </h3>
                    <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      {step.body}
                    </p>
                  </div>
                  <p className="font-label text-label-md text-light-tertiary dark:text-dark-tertiary pt-gutter-sm border-t border-light-outline-variant dark:border-dark-outline-variant">
                    {step.meta}
                  </p>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* Featured Skill Circles (Asymmetric Bento) */}
        <section id="skill-circles" className="max-w-7xl mx-auto px-gutter-md lg:px-gutter-lg py-section">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-gutter-md mb-gutter-xl">
            <div className="max-w-2xl">
              <h2 className="font-headline text-display-md text-light-on-surface dark:text-dark-on-surface text-balance">
                Active Skill Circles on campus this week
              </h2>
              <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant mt-gutter-xs">
                Small peer cohorts capped at 3–6 students so everyone writes code, critiques designs, or presents live.
              </p>
            </div>
            <button
              type="button"
              onClick={onEnterDemoDashboard}
              className="font-label text-label-lg text-light-primary dark:text-dark-primary hover:underline cursor-pointer self-start sm:self-auto"
            >
              Browse all Skill Circles
            </button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg">
            <article className="lg:col-span-7 bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-md p-gutter-lg flex flex-col justify-between gap-gutter-md">
              <div className="flex flex-col gap-gutter-sm">
                <div className="flex items-center justify-between gap-gutter-sm">
                  <span className="font-label text-label-md text-success dark:text-dark-tertiary">
                    Active · 4/6 confirmed members
                  </span>
                  <span className="font-mono text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                    Thu, Dec 14 · 4:00 PM
                  </span>
                </div>
                <h3 className="font-headline text-headline-lg text-light-on-surface dark:text-dark-on-surface">
                  React & TypeScript Lab
                </h3>
                <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Build a reusable, keyboard-accessible component library across 4 weekly sessions in Computer Lab 2. Open to BCA, MCA, and BSc IT students comfortable with JavaScript basics.
                </p>
                <p className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Focus: React · TypeScript · Component Architecture
                </p>
              </div>
              <div className="flex items-center justify-between pt-gutter-md border-t border-light-outline-variant dark:border-dark-outline-variant">
                <div className="flex -space-x-2">
                  <Avatar name="Aarav Sharma" src={AVATAR_URLS.aarav} sizeClass="w-8 h-8" />
                  <Avatar name="Ananya Verma" src={AVATAR_URLS.ananya} sizeClass="w-8 h-8" />
                  <Avatar name="Rohan Gupta" src={AVATAR_URLS.rohan} sizeClass="w-8 h-8" />
                  <Avatar name="Priya Singh" src={AVATAR_URLS.priya} sizeClass="w-8 h-8" />
                </div>
                <button
                  type="button"
                  onClick={onEnterDemoDashboard}
                  className="px-gutter-md py-gutter-sm rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-md hover:opacity-95 cursor-pointer"
                >
                  View in Dashboard
                </button>
              </div>
            </article>

            <div className="lg:col-span-5 flex flex-col gap-gutter-lg">
              <article className="flex-1 bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-md p-gutter-lg flex flex-col justify-between gap-gutter-sm">
                <div>
                  <p className="font-label text-label-md text-warning">
                    Forming · 2/3 confirmed · IT Innovation Lab
                  </p>
                  <h3 className="font-title text-title-lg text-light-on-surface dark:text-dark-on-surface mt-1">
                    UI/UX Portfolio Critique
                  </h3>
                  <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant mt-1">
                    Structured case study reviews and Figma auto-layout workshops ahead of campus placements.
                  </p>
                </div>
                <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Needs 1 more peer to activate
                </p>
              </article>

              <article className="flex-1 bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-md p-gutter-lg flex flex-col justify-between gap-gutter-sm">
                <div>
                  <p className="font-label text-label-md text-success dark:text-dark-tertiary">
                    Active · 5/6 confirmed · Computer Lab 4
                  </p>
                  <h3 className="font-title text-title-lg text-light-on-surface dark:text-dark-on-surface mt-1">
                    Applied SQL & DBMS Guild
                  </h3>
                  <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant mt-1">
                    Weekly PostgreSQL & MySQL window functions, normalization, and schema design sprints.
                  </p>
                </div>
                <p className="font-mono text-label-sm text-light-primary dark:text-dark-primary tabular-nums">
                  Next session: Mon, Dec 18 · 5:00 PM
                </p>
              </article>
            </div>
          </div>
        </section>

        {/* Attributable Student Stories */}
        <section
          id="stories"
          className="border-t border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low/50 py-section"
        >
          <div className="max-w-7xl mx-auto px-gutter-md lg:px-gutter-lg flex flex-col gap-gutter-xl">
            <h2 className="font-headline text-display-md text-light-on-surface dark:text-dark-on-surface">
              Real exchanges across BCA, MCA & BSc IT
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-gutter-lg">
              {[
                {
                  name: 'Ananya Verma',
                  role: 'MCA · 2nd Year · Microtek College',
                  avatar: AVATAR_URLS.ananya,
                  quote:
                    'I knew React well from college hackathons but kept getting stuck on analytical SQL queries. Three 1:1 sessions with Aarav helped me cut our semester project query time in half.',
                  exchange: 'Taught React · Learned SQL',
                },
                {
                  name: 'Rohan Gupta',
                  role: 'BSc IT · 3rd Year · Microtek College',
                  avatar: AVATAR_URLS.rohan,
                  quote:
                    'Teaching Figma component systems to BCA and MCA classmates sharpened how I document specs—and I finally wrote my first Python automation script.',
                  exchange: 'Taught Figma · Learned Python',
                },
                {
                  name: 'Priya Singh',
                  role: 'BCA · 3rd Year · Microtek College',
                  avatar: AVATAR_URLS.priya,
                  quote:
                    'CampusCircle turned intimidating technical skills into friendly lab sessions. I coached project viva pacing and picked up Git rebasing in the same week.',
                  exchange: 'Taught Public Speaking · Learned Git',
                },
              ].map((story) => (
                <article
                  key={story.name}
                  className="bg-light-background dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-md p-gutter-lg flex flex-col justify-between gap-gutter-md"
                >
                  <p className="font-body text-body-md text-light-on-surface dark:text-dark-on-surface">
                    “{story.quote}”
                  </p>
                  <div className="flex items-center gap-gutter-sm pt-gutter-md border-t border-light-outline-variant dark:border-dark-outline-variant">
                    <Avatar name={story.name} src={story.avatar} sizeClass="w-10 h-10" />
                    <div className="min-w-0">
                      <p className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface truncate">
                        {story.name}
                      </p>
                      <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
                        {story.role} · {story.exchange}
                      </p>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* Final CTA */}
        <section className="max-w-7xl mx-auto px-gutter-md lg:px-gutter-lg py-section">
          <div className="bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-md p-gutter-xl flex flex-col md:flex-row md:items-center justify-between gap-gutter-lg">
            <div className="max-w-xl">
              <h2 className="font-headline text-headline-lg text-light-on-surface dark:text-dark-on-surface">
                Ready to start your first campus skill exchange?
              </h2>
              <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant mt-gutter-xs">
                Create a student profile in two minutes or inspect the live student dashboard with realistic sample data.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-gutter-sm shrink-0">
              <button
                type="button"
                onClick={onNavigateRegister}
                className="px-5 py-3 rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg hover:opacity-95 cursor-pointer whitespace-nowrap"
              >
                Join CampusCircle
              </button>
              <button
                type="button"
                onClick={onNavigateLogin}
                className="px-5 py-3 rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface font-label text-label-lg hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-high cursor-pointer whitespace-nowrap"
              >
                Student Sign In
              </button>
            </div>
          </div>
        </section>
      </main>

      {/* Quiet Footer */}
      <footer className="border-t border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest">
        <div className="max-w-7xl mx-auto px-gutter-md lg:px-gutter-lg py-gutter-lg flex flex-col sm:flex-row items-center justify-between gap-gutter-md">
          <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
            © 2026 CampusCircle · Microtek College Peer Skill Exchange (Interactive Frontend Preview)
          </p>
          <div className="flex items-center gap-gutter-md">
            <button
              type="button"
              onClick={onToggleDarkMode}
              className="inline-flex items-center gap-gutter-xs font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface cursor-pointer"
            >
              <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
                {darkMode ? 'light_mode' : 'dark_mode'}
              </span>
              <span>{darkMode ? 'Light Theme' : 'Dark Theme'}</span>
            </button>
            <button
              type="button"
              onClick={onEnterDemoDashboard}
              className="font-label text-label-md text-light-primary dark:text-dark-primary hover:underline cursor-pointer"
            >
              Open Student Dashboard
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
