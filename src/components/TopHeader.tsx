import { useEffect, useRef, useState } from 'react';
import { NavTab, NotificationItem, UserProfile } from '../types';
import { Avatar } from './Avatar';

interface TopHeaderProps {
  searchQuery: string;
  onSearchChange: (value: string) => void;
  onSearchSubmit: () => void;
  notifications: NotificationItem[];
  onMarkAllRead: () => void;
  onNotificationClick: (item: NotificationItem) => void;
  onOpenMobileDrawer: () => void;
  onOpenProfile: () => void;
  profile: UserProfile;
}

export function TopHeader({
  searchQuery,
  onSearchChange,
  onSearchSubmit,
  notifications,
  onMarkAllRead,
  onNotificationClick,
  onOpenMobileDrawer,
  onOpenProfile,
  profile,
}: TopHeaderProps) {
  const [notifOpen, setNotifOpen] = useState(false);
  const popoverRef = useRef<HTMLDivElement>(null);

  const unreadCount = notifications.filter((n) => n.unread).length;

  useEffect(() => {
    if (!notifOpen) return;
    const handleClickOutside = (event: MouseEvent) => {
      if (popoverRef.current && !popoverRef.current.contains(event.target as Node)) {
        setNotifOpen(false);
      }
    };
    const handleEsc = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setNotifOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    window.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      window.removeEventListener('keydown', handleEsc);
    };
  }, [notifOpen]);

  return (
    <header className="sticky top-0 z-20 h-16 bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border-b border-light-outline-variant dark:border-dark-outline-variant px-gutter-md lg:px-gutter-lg flex items-center justify-between gap-gutter-md">
      <div className="flex items-center gap-gutter-sm flex-1 max-w-md">
        <button
          type="button"
          onClick={onOpenMobileDrawer}
          aria-label="Open navigation menu"
          className="lg:hidden inline-flex items-center justify-center w-10 h-10 rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low text-light-on-surface dark:text-dark-on-surface cursor-pointer flex-shrink-0"
        >
          <span className="material-symbols-outlined text-headline-md" aria-hidden="true">
            menu
          </span>
        </button>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            onSearchSubmit();
          }}
          className="relative flex items-center w-full"
        >
          <span
            className="material-symbols-outlined absolute left-3 text-light-outline dark:text-dark-outline text-title-lg pointer-events-none"
            aria-hidden="true"
          >
            search
          </span>
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            aria-label="Search skills, students, or Skill Circles"
            placeholder="Search skills, students, or Skill Circles..."
            className="w-full rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container pl-10 pr-gutter-md py-gutter-sm font-body text-body-md text-light-on-surface dark:text-dark-on-surface placeholder:text-light-outline dark:placeholder:text-dark-outline focus:bg-light-surface-container-lowest dark:focus:bg-dark-surface-container-high focus:border-light-primary dark:focus:border-dark-primary focus:ring-2 focus:ring-light-primary-container dark:focus:ring-dark-primary-container/40 focus:outline-none transition-colors duration-150"
          />
        </form>
      </div>

      <div className="flex items-center gap-gutter-sm">
        <div className="relative" ref={popoverRef}>
          <button
            type="button"
            onClick={() => setNotifOpen((prev) => !prev)}
            aria-expanded={notifOpen}
            aria-label={`Notifications (${unreadCount} unread)`}
            className="relative inline-flex items-center justify-center w-10 h-10 rounded bg-light-surface-container-lowest dark:bg-dark-surface-container-low text-light-on-surface-variant dark:text-dark-on-surface-variant border border-light-outline-variant dark:border-dark-outline-variant hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container hover:text-light-on-surface dark:hover:text-dark-on-surface transition-colors duration-150 cursor-pointer"
          >
            <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
              notifications
            </span>
            {unreadCount > 0 && (
              <span className="absolute -top-1 -right-1 min-w-4 h-4 px-1 rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-mono text-[10px] leading-4 text-center tabular-nums">
                {unreadCount}
              </span>
            )}
          </button>

          {notifOpen && (
            <div className="absolute right-0 mt-2 w-80 bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-md shadow-md p-gutter-md z-30 flex flex-col gap-gutter-sm">
              <div className="flex items-center justify-between pb-gutter-xs border-b border-light-outline-variant dark:border-dark-outline-variant">
                <span className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
                  Notifications
                </span>
                {unreadCount > 0 ? (
                  <button
                    type="button"
                    onClick={onMarkAllRead}
                    className="font-label text-label-md text-light-primary dark:text-dark-primary hover:underline cursor-pointer"
                  >
                    Mark all read ({unreadCount})
                  </button>
                ) : (
                  <span className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    All caught up
                  </span>
                )}
              </div>

              <div className="flex flex-col gap-gutter-sm max-h-72 overflow-y-auto">
                {notifications.length === 0 ? (
                  <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant py-gutter-sm text-center">
                    No notifications yet.
                  </p>
                ) : (
                  notifications.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        onNotificationClick(item);
                        setNotifOpen(false);
                      }}
                      className={`w-full text-left p-gutter-sm rounded transition-colors cursor-pointer border ${
                        item.unread
                          ? 'bg-light-primary-container/40 dark:bg-dark-primary-container/25 border-light-primary/20 dark:border-dark-primary/30'
                          : 'bg-light-surface-container-low dark:bg-dark-surface-container border-transparent hover:border-light-outline-variant dark:hover:border-dark-outline-variant'
                      }`}
                    >
                      <p className="font-body text-body-sm text-light-on-surface dark:text-dark-on-surface">
                        {item.text}
                      </p>
                      <p className="font-body text-body-sm text-light-outline dark:text-dark-outline mt-0.5">
                        {item.time}
                      </p>
                    </button>
                  ))
                )}
              </div>
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={onOpenProfile}
          className="hidden sm:flex items-center gap-gutter-sm pl-gutter-sm border-l border-light-outline-variant dark:border-dark-outline-variant text-left cursor-pointer hover:opacity-90 transition-opacity"
        >
          <Avatar name={profile.name} src={profile.avatarUrl} sizeClass="w-9 h-9" />
          <div className="hidden md:block">
            <p className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
              {profile.name}
            </p>
            <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {profile.university}
            </p>
          </div>
        </button>
      </div>
    </header>
  );
}
