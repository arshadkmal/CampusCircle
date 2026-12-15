import { NavTab } from '../types';
import { NAV_ITEMS } from './Sidebar';

interface MobileNavProps {
  activeTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  drawerOpen: boolean;
  onCloseDrawer: () => void;
  incomingCount: number;
  onLogout: () => void;
}

const MOBILE_BOTTOM_TABS: NavTab[] = ['dashboard', 'discover', 'circles', 'sessions'];

export function MobileNav({
  activeTab,
  onSelectTab,
  drawerOpen,
  onCloseDrawer,
  incomingCount,
  onLogout,
}: MobileNavProps) {
  return (
    <>
      {drawerOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex" role="dialog" aria-modal="true" aria-label="Navigation menu">
          <div
            className="fixed inset-0 bg-light-inverse-surface/40 dark:bg-black/60"
            onClick={onCloseDrawer}
            aria-hidden="true"
          />
          <div className="relative w-72 max-w-full bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest min-h-screen flex flex-col justify-between border-r border-light-outline-variant dark:border-dark-outline-variant z-10 overflow-y-auto">
            <div>
              <div className="h-16 px-gutter-md flex items-center justify-between border-b border-light-outline-variant dark:border-dark-outline-variant">
                <div className="flex items-center gap-gutter-sm">
                  <div className="w-8 h-8 rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary flex items-center justify-center">
                    <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
                      hub
                    </span>
                  </div>
                  <span className="font-headline text-title-lg text-light-on-surface dark:text-dark-on-surface">
                    CampusCircle
                  </span>
                </div>
                <button
                  type="button"
                  onClick={onCloseDrawer}
                  aria-label="Close navigation menu"
                  className="w-9 h-9 rounded flex items-center justify-center text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container cursor-pointer"
                >
                  <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
                    close
                  </span>
                </button>
              </div>
              <nav aria-label="Mobile navigation" className="p-gutter-sm flex flex-col gap-gutter-xs">
                {NAV_ITEMS.map((item) => {
                  const isActive = activeTab === item.id;
                  const showBadge = item.id === 'connections' && incomingCount > 0;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        onSelectTab(item.id);
                        onCloseDrawer();
                      }}
                      aria-current={isActive ? 'page' : undefined}
                      className={`w-full flex items-center justify-between px-gutter-md py-gutter-sm rounded font-label text-label-lg cursor-pointer ${
                        isActive
                          ? 'bg-light-primary-container dark:bg-dark-primary-container text-light-on-primary-container dark:text-dark-on-primary-container'
                          : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-low'
                      }`}
                    >
                      <span className="flex items-center gap-gutter-md">
                        <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
                          {item.icon}
                        </span>
                        <span>{item.label}</span>
                      </span>
                      {showBadge && (
                        <span className="inline-flex items-center justify-center min-w-5 h-5 px-gutter-xs rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-mono text-label-sm tabular-nums">
                          {incomingCount}
                        </span>
                      )}
                    </button>
                  );
                })}
              </nav>
            </div>
            <div className="p-gutter-sm border-t border-light-outline-variant dark:border-dark-outline-variant">
              <button
                type="button"
                onClick={() => {
                  onCloseDrawer();
                  onLogout();
                }}
                className="w-full flex items-center gap-gutter-md px-gutter-md py-gutter-sm rounded text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-error-container dark:hover:bg-dark-error-container hover:text-light-on-error-container dark:hover:text-dark-on-error-container font-label text-label-lg cursor-pointer"
              >
                <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
                  logout
                </span>
                <span>Log Out</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Mobile Bottom Navigation Bar */}
      <nav
        aria-label="Quick mobile navigation"
        className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border-t border-light-outline-variant dark:border-dark-outline-variant px-gutter-sm py-gutter-xs grid grid-cols-4 gap-gutter-xs"
      >
        {MOBILE_BOTTOM_TABS.map((tabId) => {
          const item = NAV_ITEMS.find((i) => i.id === tabId)!;
          const isActive = activeTab === tabId;
          return (
            <button
              key={tabId}
              type="button"
              onClick={() => onSelectTab(tabId)}
              aria-current={isActive ? 'page' : undefined}
              className={`flex flex-col items-center justify-center py-gutter-xs rounded cursor-pointer ${
                isActive
                  ? 'text-light-primary dark:text-dark-primary'
                  : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
              }`}
            >
              <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
                {item.icon}
              </span>
              <span className="font-label text-label-sm">
                {item.mobileLabel ?? item.label}
              </span>
            </button>
          );
        })}
      </nav>
    </>
  );
}
