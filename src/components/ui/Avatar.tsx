import { useState } from 'react'

interface AvatarProps {
  src: string
  name: string
  /** Pixel size of the square avatar. Default 36 (YouTube's card avatar size). */
  size?: number
  className?: string
}

/** Circular avatar with a graceful initial fallback when the image fails. */
export function Avatar({ src, name, size = 36, className = '' }: AvatarProps) {
  const [failed, setFailed] = useState(false)
  const initial = (name.trim().replace(/^@/, '').charAt(0) || 'M').toUpperCase()
  return (
    <span
      className={`bg-chip text-text relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full select-none ${className}`}
      style={{ width: size, height: size, fontSize: Math.round(size * 0.42) }}
    >
      {failed || !src ? (
        <span aria-hidden="true" className="font-medium">
          {initial}
        </span>
      ) : (
        <img
          src={src}
          alt=""
          width={size}
          height={size}
          loading="lazy"
          decoding="async"
          draggable={false}
          onError={() => setFailed(true)}
          className="h-full w-full object-cover"
        />
      )}
    </span>
  )
}
