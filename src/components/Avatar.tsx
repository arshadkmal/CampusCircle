import { useState } from 'react';

interface AvatarProps {
  name: string;
  src?: string;
  sizeClass?: string;
  borderClass?: string;
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0] ?? ''}${parts[parts.length - 1][0] ?? ''}`.toUpperCase();
}

const AVATAR_TONES = [
  'bg-light-primary-container dark:bg-dark-primary-container text-light-on-primary-container dark:text-dark-on-primary-container',
  'bg-light-tertiary-container dark:bg-dark-tertiary-container text-light-on-tertiary-container dark:text-dark-on-tertiary-container',
  'bg-light-secondary-container dark:bg-dark-secondary-container text-light-on-secondary-container dark:text-dark-on-secondary-container',
];

function getToneForName(name: string): string {
  let hash = 0;
  for (let i = 0; i < name.length; i += 1) {
    hash = (hash * 31 + name.charCodeAt(i)) % AVATAR_TONES.length;
  }
  return AVATAR_TONES[Math.abs(hash) % AVATAR_TONES.length];
}

export function Avatar({
  name,
  src,
  sizeClass = 'w-9 h-9',
  borderClass = 'border border-light-outline-variant dark:border-dark-outline-variant',
}: AvatarProps) {
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);
  const tone = getToneForName(name);

  return (
    <div
      aria-label={name}
      className={`relative ${sizeClass} ${borderClass} ${tone} rounded-full flex items-center justify-center font-label text-label-md font-semibold flex-shrink-0 select-none overflow-hidden`}
    >
      <span aria-hidden="true">{getInitials(name)}</span>
      {src && !failed && (
        <img
          src={src}
          alt={name}
          referrerPolicy="no-referrer"
          onLoad={() => setLoaded(true)}
          onError={() => setFailed(true)}
          className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-150 ${
            loaded ? 'opacity-100' : 'opacity-0'
          }`}
        />
      )}
    </div>
  );
}
