'use client';

import Image from 'next/image';

// Exact on-disk casing: public/Images/AI-logo.png (safe for Linux/Vercel deployments)
export const AI_LOGO_SRC = '/Images/AI-logo.png';

export type AiAvatarSize = 'header' | 'message' | 'launcher';

export interface AiAvatarProps {
  size: AiAvatarSize;
  decorative?: boolean;
  className?: string;
}

const SIZE_CONFIG: Record<
  AiAvatarSize,
  { px: number; classes: string }
> = {
  header: {
    px: 40,
    classes: 'h-10 w-10 rounded-full object-cover shrink-0 shadow-sm',
  },
  message: {
    px: 28,
    classes: 'h-7 w-7 rounded-full object-cover shrink-0 mt-0.5',
  },
  launcher: {
    px: 48,
    classes: 'h-full w-full rounded-full object-cover',
  },
};

export default function AiAvatar({
  size,
  decorative = false,
  className = '',
}: AiAvatarProps) {
  const { px, classes } = SIZE_CONFIG[size];

  return (
    <Image
      src={AI_LOGO_SRC}
      alt={decorative ? '' : 'নাগরিক সাথী AI'}
      width={px}
      height={px}
      sizes={`${px}px`}
      aria-hidden={decorative || undefined}
      className={className ? `${classes} ${className}` : classes}
    />
  );
}
