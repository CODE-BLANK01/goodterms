import { profileOf } from './profiles.ts'

import { useId } from 'react'
export function Avatar({ name, size = 24 }: { name?: string; size?: number }) {
  if (!name) return <span className="avatar manager" aria-hidden style={{ width: size, height: size }} />
  const profile = profileOf(name)
  if (!profile) {
    const initials = name
      .split(/\s+/)
      .slice(0, 2)
      .map((w) => w[0])
      .join('')
      .toUpperCase()
    const hue = Array.from(name).reduce((sum, ch) => sum + ch.charCodeAt(0) * 13, 0) % 360
    return (
      <span
        className="avatar monogram"
        aria-hidden
        style={{
          width: size,
          height: size,
          fontSize: size * 0.37,
          background: 'hsl(' + hue + ' 55% 88%)',
          color: 'hsl(' + hue + ' 45% 25%)',
        }}
      >
        {initials}
      </span>
    )
  }
  return <img className="avatar" width={size} height={size} alt="" src={profile.portrait} />
}
export function Logo() {
  return (
    <span className="logo">
      <img src="/icon.svg" width="34" height="34" alt="" />
      <span>
        Good <em>Terms</em>
      </span>
    </span>
  )
}
const brands: Record<string, string[]> = {
  Solra: ['#ff6426', '#ffebd4', '#ff8b31', '#d73416'],
  Forma: ['#422871', '#e2d9fb', '#c6a6ff', '#51299d'],
  'Arc Studio': ['#f3ff8c', '#20251c', '#acc999', '#213028'],
  Muse: ['#a62956', '#f9d2e0', '#faacc1', '#b22666'],
  Fieldwork: ['#154e3d', '#d3e9d5', '#9dcfa4', '#175643'],
  'Nova Labs': ['#1946b9', '#dce7ff', '#688be0', '#113884'],
  Rove: ['#282520', '#fbe28c', '#efbe29', '#a54813'],
  Upstart: ['#77716c', '#ebe9e4', '#ababab', '#565651'],
}
function palette(name: string) {
  if (Object.hasOwn(brands, name)) return brands[name]
  const hue = Array.from(name).reduce((sum, char) => (sum * 31 + char.charCodeAt(0)) % 360, 0)
  return [
    'hsl(' + hue + ' 50% 25%)',
    'hsl(' + hue + ' 75% 87%)',
    'hsl(' + ((hue + 40) % 360) + ' 78% 65%)',
    'hsl(' + hue + ' 48% 29%)',
  ]
}
function Glyph({ brand }: { brand: string }) {
  if (brand === 'Solra')
    return (
      <svg viewBox="0 0 40 40" fill="currentColor" aria-hidden>
        {Array.from({ length: 18 }, (_, i) => (
          <path key={i} d="M18.7 1h2.6l-.4 14h-1.8Z" transform={'rotate(' + 20 * i + ' 20 20)'} />
        ))}
      </svg>
    )
  if (brand === 'Forma')
    return (
      <svg viewBox="0 0 32 32" fill="currentColor" aria-hidden>
        <path d="M5 6h24l-6 6H5zm0 8h17l-6 6H5zm0 8h9l-9 7Z" />
      </svg>
    )
  if (brand === 'Arc Studio')
    return (
      <svg viewBox="0 0 32 32" fill="currentColor" aria-hidden>
        <path d="M1 26 14 5h7L8 26zm10 0L23 7l8 19h-7l-2-6-4 6Z" />
      </svg>
    )
  if (brand === 'Fieldwork')
    return (
      <svg viewBox="0 0 32 32" fill="currentColor" aria-hidden>
        {[0, 90, 180, 270].map((n) => (
          <path key={n} d="M15 15Q1 16 3 3Q16 1 15 15" transform={'rotate(' + n + ' 16 16)'} />
        ))}
      </svg>
    )
  if (brand === 'Nova Labs')
    return (
      <svg viewBox="0 0 32 32" fill="currentColor" aria-hidden>
        <path d="m16 0 3 11 10-6-6 10 9 1-10 3 5 9-9-6-2 10-3-10-9 6 6-10-10-2 10-3-6-9 10 7Z" />
      </svg>
    )
  return <i>{brand[0].toUpperCase()}</i>
}
export function Brand({ name, size = 40 }: { name: string; size?: number }) {
  const [color, background] = palette(name)
  return (
    <span
      className="brand"
      style={{ width: size, height: size, color, background, fontSize: 0.67 * size }}
    >
      <Glyph brand={name} />
    </span>
  )
}
export function Cover({ name }: { name: string }) {
  const [, , sun, ground] = palette(name)
  const id = useId().replaceAll(':', '')
  return (
    <div className="cover" style={{ background: ground }}>
      <svg viewBox="0 0 320 145" preserveAspectRatio="none" width="100%" height="100%" aria-hidden>
        <defs>
          <linearGradient id={id + 'sky'} x2="0" y2="1">
            <stop stopColor={sun} />
            <stop offset="1" stopColor="#ffe8b7" />
          </linearGradient>
          <linearGradient id={id + 'base'} x2=".5" y2="1">
            <stop stopColor={ground} />
            <stop offset="1" stopColor="#281608" />
          </linearGradient>
          <filter id={id + 'grain'}>
            <feTurbulence baseFrequency=".71" numOctaves="3" stitchTiles="stitch" />
          </filter>
        </defs>
        <path fill={'url(#' + id + 'sky)'} d="M0 0H320V145H0Z" />
        {name === 'Solra' ? (
          <>
            {' '}
            <circle cx="244" cy="49" r="29" fill="#fff5cf" />
            <path fill={sun} d="M0 46 Q70 60 190 91 Q280 62 320 64V145H0Z" />
            <path fill={ground} opacity=".43" d="M0 52C121 129 244 45 320 61V145H0Z" />
            <path fill={ground} d="M0 68 C60 54 139 120 205 88 S310 72 320 75 V145 H0Z" />
            <path fill={'url(#' + id + 'base)'} opacity=".73" d="M0 85 Q83 123 178 94T320 108V145H0Z" />
            <path fill={ground} d="M0 132 Q80 84 189 113T320 115V145H0Z" />
            <path fill={'url(#' + id + 'base)'} d="M0 120C100 150 221 117 320 94V145H0Z" />
          </>
        ) : (
          <Artwork name={name} ground={ground} sun={sun} id={id} />
        )}
        <rect
          filter={'url(#' + id + 'grain)'}
          width="100%"
          height="100%"
          opacity=".33"
          style={{ mixBlendMode: 'overlay' }}
        />
      </svg>
      <strong>
        <Glyph brand={name} />
        {name}
      </strong>
    </div>
  )
}

function Artwork({ name, ground, sun, id }: { name: string; ground: string; sun: string; id: string }) {
  const base = 'url(#' + id + 'base)'
  const sky = 'url(#' + id + 'sky)'
  if (name === 'Forma')
    return (
      <>
        <rect width="320" height="145" fill="#241437" />
        <g transform="rotate(-28 180 70)">
          {Array.from({ length: 12 }, (_, i) => (
            <rect
              key={i}
              x={-16 + i * 37}
              y={-85 + Math.sin(i * 0.66) * 56}
              width={64}
              height={220}
              rx={32}
              fill={base}
              stroke={sun}
              strokeWidth={2}
            />
          ))}
        </g>
        <path fill={base} opacity=".5" d="M0 0h320v145H0z" />
      </>
    )
  if (name === 'Arc Studio')
    return (
      <>
        <rect width="320" height="145" fill="#141e16" />
        {Array.from({ length: 13 }, (_, i) => (
          <path
            key={i}
            d="M-18 64Q155 -122 255 45T399 68"
            stroke={i % 3 === 0 ? '#dbfa71' : sun}
            strokeWidth={i % 3 === 0 ? 6 : 1.5}
            fill="none"
            transform={'translate(' + -i * 7 + ' ' + i * 6 + ')'}
            opacity={1 - i * 0.057}
          />
        ))}
      </>
    )
  if (name === 'Muse')
    return (
      <>
        <rect width="320" height="145" fill="#731132" />
        {Array.from({ length: 12 }, (_, i) => (
          <ellipse
            key={i}
            cx="260"
            cy="99"
            rx="42"
            ry="84"
            transform={'rotate(' + 30 * i + ' 230 25)'}
            fill={sky}
            stroke={ground}
          />
        ))}
        <path fill={base} opacity=".4" d="M0 0h320v145H0z" />
      </>
    )
  if (name === 'Fieldwork')
    return (
      <>
        <path d="M0 0h320v145H0z" fill={ground} />
        {Array.from({ length: 22 }, (_, i) => (
          <path
            key={i}
            d="M-15 106C50 -30 126 122 207 35S305 51 345 2"
            transform={'translate(0 ' + (i * 7 - 53) + ')'}
            fill="none"
            stroke={sun}
            strokeWidth={i % 5 === 0 ? 2 : 0.65}
          />
        ))}
        <path fill={base} opacity=".45" d="M0 0h320v145H0z" />
      </>
    )
  if (name === 'Rove')
    return (
      <>
        <path d="M0 0h320v145H0z" fill="#7c320a" />
        {Array.from({ length: 45 }, (_, i) => (
          <path
            key={i}
            d="M243 18l-18 -340h36z"
            transform={'rotate(' + i * 8 + ' 243 18)'}
            fill={i % 2 === 0 ? sun : ground}
          />
        ))}
        <circle cx="243" cy="18" r="46" fill="#ffe6af" />
        <path fill={base} opacity=".48" d="M0 0h320v145H0z" />
      </>
    )
  return (
    <>
      <path fill={base} d="M0 0h320v145H0z" />
      {Array.from({ length: 14 }, (_, i) => (
        <ellipse
          key={i}
          cx="255"
          cy="15"
          rx={80 + i * 4}
          ry="58"
          fill="none"
          stroke={sun}
          transform={'rotate(' + i * 11 + ' 249 20)'}
        />
      ))}
    </>
  )
}
