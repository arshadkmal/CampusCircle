import { ToastMessage } from '../types';

interface ToastContainerProps {
  toasts: ToastMessage[];
  onDismiss: (id: string) => void;
}

const VARIANT_STYLES: Record<
  ToastMessage['variant'],
  { icon: string; container: string; iconColor: string }
> = {
  success: {
    icon: 'check_circle',
    container:
      'bg-light-surface-container-lowest dark:bg-dark-surface-container border-success/40 dark:border-dark-tertiary/40',
    iconColor: 'text-success dark:text-dark-tertiary',
  },
  error: {
    icon: 'error',
    container:
      'bg-light-surface-container-lowest dark:bg-dark-surface-container border-light-error/40 dark:border-dark-error/40',
    iconColor: 'text-light-error dark:text-dark-error',
  },
  warning: {
    icon: 'warning',
    container:
      'bg-light-surface-container-lowest dark:bg-dark-surface-container border-warning/40',
    iconColor: 'text-warning',
  },
  info: {
    icon: 'info',
    container:
      'bg-light-surface-container-lowest dark:bg-dark-surface-container border-light-primary/40 dark:border-dark-primary/40',
    iconColor: 'text-light-primary dark:text-dark-primary',
  },
};

export function ToastContainer({ toasts, onDismiss }: ToastContainerProps) {
  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      aria-label="Notifications"
      className="fixed bottom-20 lg:bottom-6 right-4 sm:right-6 z-50 flex flex-col gap-gutter-sm w-[calc(100vw-2rem)] max-w-sm pointer-events-none"
    >
      {toasts.map((toast) => {
        const style = VARIANT_STYLES[toast.variant];
        return (
          <div
            key={toast.id}
            role="status"
            className={`pointer-events-auto rounded-md border p-gutter-md shadow-md flex items-start gap-gutter-sm ${style.container}`}
          >
            <span
              className={`material-symbols-outlined text-title-lg mt-0.5 flex-shrink-0 ${style.iconColor}`}
              aria-hidden="true"
            >
              {style.icon}
            </span>
            <div className="min-w-0 flex-1">
              <p className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
                {toast.title}
              </p>
              {toast.description && (
                <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant mt-0.5">
                  {toast.description}
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={() => onDismiss(toast.id)}
              aria-label={`Dismiss notification: ${toast.title}`}
              className="w-7 h-7 rounded inline-flex items-center justify-center text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-high cursor-pointer flex-shrink-0"
            >
              <span className="material-symbols-outlined text-body-lg" aria-hidden="true">
                close
              </span>
            </button>
          </div>
        );
      })}
    </div>
  );
}
