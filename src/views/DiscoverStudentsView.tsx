import { useState } from 'react';
import { EmptyState, ErrorState, LoadingState } from '../components/StateViews';
import { StudentPeerCard } from '../components/StudentPeerCard';
import { Proficiency, StudentPeer } from '../types';
import { filterAndSortPeers } from '../utils/campusLogic';

interface DiscoverStudentsViewProps {
  peers: StudentPeer[];
  initialSearch: string;
  simulateError: boolean;
  onClearSimulatedError: () => void;
  onRefresh?: () => Promise<void> | void;
  onOpenStudent: (peer: StudentPeer) => void;
  onSendRequest: (peerId: string) => void;
  onAcceptRequest: (peerId: string) => void;
  onScheduleWithPeer: (peerName: string) => void;
}

export function DiscoverStudentsView({
  peers,
  initialSearch,
  simulateError,
  onClearSimulatedError,
  onRefresh,
  onOpenStudent,
  onSendRequest,
  onAcceptRequest,
  onScheduleWithPeer,
}: DiscoverStudentsViewProps) {
  const [query, setQuery] = useState(initialSearch);
  const [courseFilter, setCourseFilter] = useState('All');
  const [skillFilter, setSkillFilter] = useState('All');
  const [levelFilter, setLevelFilter] = useState<Proficiency | 'All'>('All');
  const [dayFilter, setDayFilter] = useState('All');
  const [sortBy, setSortBy] = useState<'match' | 'rating' | 'sessions'>('match');
  const [isRefreshing, setIsRefreshing] = useState(false);

  const uniqueSkills = Array.from(
    new Set(peers.flatMap((p) => p.teaches.map((t) => t.name))),
  ).sort();

  const filteredPeers = filterAndSortPeers(peers, {
    query,
    courseFilter,
    skillFilter,
    levelFilter,
    dayFilter,
    sortBy,
  });

  const resetFilters = () => {
    setQuery('');
    setCourseFilter('All');
    setSkillFilter('All');
    setLevelFilter('All');
    setDayFilter('All');
    setSortBy('match');
  };

  const handleRefresh = async () => {
    setIsRefreshing(true);
    try {
      await onRefresh?.();
    } finally {
      setIsRefreshing(false);
    }
  };

  return (
    <div className="flex flex-col gap-gutter-lg">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-md">
        <div>
          <h1 className="font-headline text-headline-lg text-light-on-surface dark:text-dark-on-surface">
            Discover Students
          </h1>
          <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Find classmates by complementary skills, proficiency level, course, and campus availability.
          </p>
        </div>
        <button
          type="button"
          onClick={handleRefresh}
          disabled={isRefreshing}
          className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-sm rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low text-light-on-surface dark:text-dark-on-surface font-label text-label-md hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container disabled:opacity-60 cursor-pointer self-start sm:self-auto"
        >
          <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
            refresh
          </span>
          <span>{isRefreshing ? 'Refreshing…' : 'Refresh Matches'}</span>
        </button>
      </div>

      {/* Filters Toolbar */}
      <section className="bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-md p-gutter-md grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-gutter-sm">
        <div className="relative lg:col-span-2">
          <span
            className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-light-outline dark:text-dark-outline text-title-lg pointer-events-none"
            aria-hidden="true"
          >
            search
          </span>
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            aria-label="Search students by name, major, or skill"
            placeholder="Search by name, course, or skill..."
            className="w-full rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container pl-10 pr-gutter-md py-gutter-sm font-body text-body-md text-light-on-surface dark:text-dark-on-surface"
          />
        </div>

        <select
          aria-label="Filter by course"
          value={courseFilter}
          onChange={(e) => setCourseFilter(e.target.value)}
          className="rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container px-gutter-sm py-gutter-sm font-body text-body-md text-light-on-surface dark:text-dark-on-surface"
        >
          <option value="All">All Courses</option>
          <option value="BCA">BCA</option>
          <option value="MCA">MCA</option>
          <option value="BSc IT">BSc IT</option>
        </select>

        <select
          aria-label="Filter by skill taught"
          value={skillFilter}
          onChange={(e) => setSkillFilter(e.target.value)}
          className="rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container px-gutter-sm py-gutter-sm font-body text-body-md text-light-on-surface dark:text-dark-on-surface"
        >
          <option value="All">All Skills Taught</option>
          {uniqueSkills.map((skill) => (
            <option key={skill} value={skill}>
              Teaches: {skill}
            </option>
          ))}
        </select>

        <select
          aria-label="Filter by availability day"
          value={dayFilter}
          onChange={(e) => setDayFilter(e.target.value)}
          className="rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container px-gutter-sm py-gutter-sm font-body text-body-md text-light-on-surface dark:text-dark-on-surface"
        >
          <option value="All">Any Day</option>
          <option value="Mon">Monday</option>
          <option value="Tue">Tuesday</option>
          <option value="Wed">Wednesday</option>
          <option value="Thu">Thursday</option>
          <option value="Fri">Friday</option>
        </select>

        <select
          aria-label="Sort students"
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value as 'match' | 'rating' | 'sessions')}
          className="rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container px-gutter-sm py-gutter-sm font-body text-body-md text-light-on-surface dark:text-dark-on-surface"
        >
          <option value="match">Sort: Best Match</option>
          <option value="rating">Sort: Highest Rating</option>
          <option value="sessions">Sort: Most Sessions</option>
        </select>

        <div className="sm:col-span-2 lg:col-span-6 flex flex-wrap items-center justify-between gap-gutter-sm pt-gutter-xs border-t border-light-outline-variant/60 dark:border-dark-outline-variant/60">
          <div className="flex items-center gap-gutter-xs">
            <span className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant mr-1">
              Proficiency:
            </span>
            {(['All', 'Beginner', 'Intermediate', 'Advanced'] as const).map((lvl) => (
              <button
                key={lvl}
                type="button"
                onClick={() => setLevelFilter(lvl)}
                className={`px-gutter-sm py-1 rounded font-label text-label-md cursor-pointer transition-colors ${
                  levelFilter === lvl
                    ? 'bg-light-primary-container dark:bg-dark-primary-container text-light-on-primary-container dark:text-dark-on-primary-container'
                    : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container'
                }`}
              >
                {lvl}
              </button>
            ))}
          </div>

          <p className="font-mono text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
            Showing {filteredPeers.length} of {peers.length} students
          </p>
        </div>
      </section>

      {/* States: Error / Loading / Empty / Results */}
      {simulateError ? (
        <ErrorState
          title="Could not load student directory"
          message="Simulated network interruption is enabled in Settings. Retry to restore the campus directory."
          onRetry={onClearSimulatedError}
        />
      ) : isRefreshing ? (
        <LoadingState cards={6} columns={3} label="Refreshing student matches" />
      ) : filteredPeers.length === 0 ? (
        <EmptyState
          icon="person_search"
          title="No students match your filters"
          description="Try broadening your search query, course, proficiency level, or campus availability day."
          actionLabel="Reset All Filters"
          onAction={resetFilters}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-gutter-lg items-stretch">
          {filteredPeers.map((peer) => (
            <StudentPeerCard
              key={peer.id}
              peer={peer}
              onOpenStudent={onOpenStudent}
              onSendRequest={onSendRequest}
              onAcceptRequest={onAcceptRequest}
              onOpenScheduleModal={onScheduleWithPeer}
              showStatsRow
            />
          ))}
        </div>
      )}
    </div>
  );
}
