interface EmptyStateProps {
  icon: string;
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
}

export function EmptyState({
  icon,
  title,
  description,
  actionLabel,
  onAction,
}: EmptyStateProps) {
  return (
    <div className="bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-md p-gutter-xl text-center flex flex-col items-center justify-center gap-gutter-sm">
      <div className="w-12 h-12 rounded-md bg-light-surface-container-low dark:bg-dark-surface-container text-light-on-surface-variant dark:text-dark-on-surface-variant flex items-center justify-center">
        <span className="material-symbols-outlined text-headline-lg" aria-hidden="true">
          {icon}
        </span>
      </div>
      <h3 className="font-title text-title-lg text-light-on-surface dark:text-dark-on-surface">
        {title}
      </h3>
      <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant max-w-md">
        {description}
      </p>
      {actionLabel && onAction && (
        <button
          type="button"
          onClick={onAction}
          className="mt-gutter-xs inline-flex items-center justify-center px-gutter-md py-gutter-sm rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg hover:opacity-95 transition-opacity cursor-pointer"
        >
          {actionLabel}
        </button>
      )}
    </div>
  );
}

interface LoadingStateProps {
  cards?: number;
  columns?: 2 | 3;
  label?: string;
}

export function LoadingState({
  cards = 3,
  columns = 3,
  label = 'Loading campus data…',
}: LoadingStateProps) {
  return (
    <div aria-busy="true" aria-label={label} className="flex flex-col gap-gutter-md">
      <div
        className={`grid grid-cols-1 ${
          columns === 3 ? 'md:grid-cols-3' : 'md:grid-cols-2'
        } gap-gutter-lg`}
      >
        {Array.from({ length: cards }).map((_, idx) => (
          <div
            key={idx}
            className="bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-md p-gutter-lg flex flex-col gap-gutter-md animate-pulse"
          >
            <div className="flex items-center gap-gutter-sm">
              <div className="w-11 h-11 rounded-full bg-light-surface-container-high dark:bg-dark-surface-container-high" />
              <div className="flex-1 flex flex-col gap-2">
                <div className="h-4 w-2/3 rounded bg-light-surface-container-high dark:bg-dark-surface-container-high" />
                <div className="h-3 w-1/2 rounded bg-light-surface-container dark:bg-dark-surface-container" />
              </div>
            </div>
            <div className="h-14 rounded bg-light-surface-container-low dark:bg-dark-surface-container" />
            <div className="flex gap-gutter-sm pt-gutter-xs">
              <div className="h-9 flex-1 rounded bg-light-surface-container-high dark:bg-dark-surface-container-high" />
              <div className="h-9 w-24 rounded bg-light-surface-container dark:bg-dark-surface-container" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

interface ErrorStateProps {
  title?: string;
  message: string;
  onRetry: () => void;
}

export function ErrorState({
  title = 'Unable to load this section',
  message,
  onRetry,
}: ErrorStateProps) {
  return (
    <div
      role="alert"
      className="bg-light-error-container/60 dark:bg-dark-error-container/40 border border-light-error/30 dark:border-dark-error/40 rounded-md p-gutter-lg flex flex-col sm:flex-row items-start sm:items-center justify-between gap-gutter-md"
    >
      <div className="flex items-start gap-gutter-sm">
        <span
          className="material-symbols-outlined text-light-error dark:text-dark-error text-headline-md mt-0.5 flex-shrink-0"
          aria-hidden="true"
        >
          error_outline
        </span>
        <div>
          <h3 className="font-title text-title-lg text-light-on-error-container dark:text-dark-on-error-container">
            {title}
          </h3>
          <p className="font-body text-body-md text-light-on-error-container/90 dark:text-dark-on-error-container/90 mt-0.5">
            {message}
          </p>
        </div>
      </div>
      <button
        type="button"
        onClick={onRetry}
        className="inline-flex items-center justify-center gap-gutter-xs px-gutter-md py-gutter-sm rounded bg-light-error dark:bg-dark-error text-light-on-error dark:text-dark-on-error font-label text-label-lg hover:opacity-95 transition-opacity cursor-pointer whitespace-nowrap flex-shrink-0"
      >
        <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
          refresh
        </span>
        <span>Try Again</span>
      </button>
    </div>
  );
}
