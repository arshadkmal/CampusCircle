import { NavTab, UserProfile } from '../types';
import { Avatar } from './Avatar';

export interface NavItemConfig {
  id: NavTab;
  label: string;
  mobileLabel?: string;
  icon: string;
}

export const NAV_ITEMS: NavItemConfig[] = [
  { id: 'dashboard', label: 'Dashboard', icon: 'dashboard' },
  { id: 'discover', label: 'Discover Students', mobileLabel: 'Discover', icon: 'person_search' },
  { id: 'skills', label: 'My Skills', icon: 'workspace_premium' },
  { id: 'connections', label: 'Connections', icon: 'group_add' },
  { id: 'circles', label: 'Skill Circles', mobileLabel: 'Circles', icon: 'groups' },
  { id: 'sessions', label: 'Sessions', icon: 'calendar_today' },
  { id: 'progress', label: 'Progress', icon: 'monitoring' },
  { id: 'feedback', label: 'Feedback', icon: 'rate_review' },
  { id: 'profile', label: 'My Profile', icon: 'account_circle' },
  { id: 'settings', label: 'Settings', icon: 'settings' },
];

interface SidebarProps {
  activeTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  collapsed: boolean;
  onToggleCollapse: () => void;
  incomingCount: number;
  profile: UserProfile;
  onLogout: () => void;
}

export function Sidebar({
  activeTab,
  onSelectTab,
  collapsed,
  onToggleCollapse,
  incomingCount,
  profile,
  onLogout,
}: SidebarProps) {
  return (
    <aside
      id="app-sidebar"
      className={`hidden lg:flex flex-col justify-between ${
        collapsed ? 'w-20' : 'w-64'
      } min-h-screen bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border-r border-light-outline-variant dark:border-dark-outline-variant flex-shrink-0 transition-[width] duration-150`}
    >
      <div className="flex flex-col">
        {/* Brand & Collapse Toggle */}
        <div className="h-16 px-gutter-md flex items-center justify-between border-b border-light-outline-variant dark:border-dark-outline-variant">
          <button
            type="button"
            onClick={() => onSelectTab('dashboard')}
            className="flex items-center gap-gutter-sm overflow-hidden cursor-pointer text-left"
          >
            <div className="w-9 h-9 rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary flex items-center justify-center flex-shrink-0">
              <span className="material-symbols-outlined text-headline-md" aria-hidden="true">
                hub
              </span>
            </div>
            {!collapsed && (
              <span className="font-headline text-title-lg text-light-on-surface dark:text-dark-on-surface whitespace-nowrap">
                CampusCircle
              </span>
            )}
          </button>
          <button
            type="button"
            onClick={onToggleCollapse}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className="inline-flex items-center justify-center w-8 h-8 rounded text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-low hover:text-light-on-surface dark:hover:text-dark-on-surface transition-colors duration-150 cursor-pointer flex-shrink-0"
          >
            <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
              {collapsed ? 'chevron_right' : 'chevron_left'}
            </span>
          </button>
        </div>

        {/* Primary Navigation (10 items) */}
        <nav aria-label="Dashboard navigation" className="p-gutter-sm flex flex-col gap-gutter-xs">
          {NAV_ITEMS.map((item) => {
            const isActive = activeTab === item.id;
            const showBadge = item.id === 'connections' && incomingCount > 0;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                aria-current={isActive ? 'page' : undefined}
                title={collapsed ? item.label : undefined}
                className={`w-full flex items-center ${
                  collapsed ? 'justify-center px-gutter-sm' : 'justify-between px-gutter-md'
                } py-gutter-sm rounded font-label text-label-lg transition-colors duration-150 cursor-pointer whitespace-nowrap ${
                  isActive
                    ? 'bg-light-primary-container dark:bg-dark-primary-container text-light-on-primary-container dark:text-dark-on-primary-container'
                    : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-low hover:text-light-on-surface dark:hover:text-dark-on-surface'
                }`}
              >
                <span className="flex items-center gap-gutter-md min-w-0">
                  <span className="material-symbols-outlined text-title-lg flex-shrink-0" aria-hidden="true">
                    {item.icon}
                  </span>
                  {!collapsed && <span className="truncate">{item.label}</span>}
                </span>
                {!collapsed && showBadge && (
                  <span className="inline-flex items-center justify-center min-w-5 h-5 px-gutter-xs rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-mono text-label-sm tabular-nums">
                    {incomingCount}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>

      {/* Student Profile & Logout */}
      <div className="p-gutter-sm border-t border-light-outline-variant dark:border-dark-outline-variant flex flex-col gap-gutter-xs">
        <button
          type="button"
          onClick={() => onSelectTab('profile')}
          className={`flex items-center ${
            collapsed ? 'justify-center px-gutter-xs' : 'gap-gutter-sm px-gutter-sm'
          } py-gutter-sm rounded bg-light-surface-container-low dark:bg-dark-surface-container-low hover:bg-light-surface-container dark:hover:bg-dark-surface-container transition-colors text-left cursor-pointer`}
        >
          <Avatar name={profile.name} src={profile.avatarUrl} sizeClass="w-9 h-9" />
          {!collapsed && (
            <div className="min-w-0">
              <p className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface truncate">
                {profile.name}
              </p>
              <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
                {profile.shortRole}
              </p>
            </div>
          )}
        </button>
        <button
          type="button"
          onClick={onLogout}
          title={collapsed ? 'Log Out' : undefined}
          className={`flex items-center ${
            collapsed ? 'justify-center px-gutter-sm' : 'gap-gutter-md px-gutter-md'
          } py-gutter-sm rounded text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-error-container dark:hover:bg-dark-error-container hover:text-light-on-error-container dark:hover:text-dark-on-error-container font-label text-label-lg transition-colors duration-150 cursor-pointer whitespace-nowrap`}
        >
          <span className="material-symbols-outlined text-title-lg flex-shrink-0" aria-hidden="true">
            logout
          </span>
          {!collapsed && <span>Log Out</span>}
        </button>
      </div>
    </aside>
  );
}
