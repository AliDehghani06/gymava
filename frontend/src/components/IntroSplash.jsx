import React, { useEffect, useState } from 'react'
import './IntroSplash.css'

export default function IntroSplash({ onFinish }) {
  const [fading, setFading] = useState(false)

  useEffect(() => {
    // Total animation runtime: ~1.45s before clean unmount
    const timer = setTimeout(() => {
      setFading(true)
      setTimeout(onFinish, 280)
    }, 1250)

    return () => clearTimeout(timer)
  }, [onFinish])

  const handleSkip = () => {
    setFading(true)
    setTimeout(onFinish, 120)
  }

  return (
    <div
      className={`gymava-intro-splash ${fading ? 'fading' : ''}`}
      onClick={handleSkip}
      onTouchStart={handleSkip}
      role="presentation"
      aria-hidden="true"
    >
      <div className="gymava-intro-ambient-glow" />

      <div className="gymava-intro-content">
        <svg
          className="gymava-intro-svg"
          viewBox="0 0 240 240"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <defs>
            {/* Specular Steel Gradient for Dumbbell Shaft */}
            <linearGradient id="steelBarGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#ffffff" />
              <stop offset="28%" stopColor="#d2d8e0" />
              <stop offset="55%" stopColor="#7c8491" />
              <stop offset="80%" stopColor="#9da6b4" />
              <stop offset="100%" stopColor="#363c46" />
            </linearGradient>

            {/* Heavy Beveled Metallic Plates */}
            <linearGradient id="plateMetalGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#f3f6f9" />
              <stop offset="22%" stopColor="#c5ccd6" />
              <stop offset="48%" stopColor="#626975" />
              <stop offset="74%" stopColor="#87919f" />
              <stop offset="100%" stopColor="#22262e" />
            </linearGradient>

            {/* Neon Glow Filter for Arc */}
            <filter id="neonLimeFilter" x="-40%" y="-40%" width="180%" height="180%">
              <feGaussianBlur in="SourceGraphic" stdDeviation="4.5" result="blur1" />
              <feGaussianBlur in="SourceGraphic" stdDeviation="11" result="blur2" />
              <feMerge>
                <feMergeNode in="blur2" />
                <feMergeNode in="blur1" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>

            {/* Subtle knurled grip pattern on the central handle */}
            <pattern id="barKnurl" width="4" height="4" patternUnits="userSpaceOnUse">
              <path d="M0 4 L4 0 M0 0 L4 4" stroke="#222730" strokeWidth="0.8" opacity="0.6" />
            </pattern>
          </defs>

          {/* Radial Shockwave Ring */}
          <circle
            className="intro-shockwave"
            cx="120"
            cy="120"
            r="54"
            fill="none"
            stroke="#a3e635"
            strokeWidth="2.5"
          />

          {/* Dumbbell Assembly (rotated 42 degrees) */}
          <g transform="translate(120, 120) rotate(-42)">
            {/* Center Bar Handle */}
            <g className="intro-bar">
              <rect x="-38" y="-4.5" width="76" height="9" rx="2.5" fill="url(#steelBarGrad)" />
              <rect x="-24" y="-4.5" width="48" height="9" fill="url(#barKnurl)" />
              {/* Highlight specular line */}
              <line x1="-37" y1="-1.5" x2="37" y2="-1.5" stroke="#ffffff" strokeWidth="0.8" opacity="0.75" />
            </g>

            {/* Left Weight Plates (Snapping In from -80px) */}
            <g className="intro-plates-left">
              {/* Inner Collar Ring */}
              <rect x="-43" y="-7.5" width="5" height="15" rx="2" fill="url(#steelBarGrad)" />
              {/* Inner Heavy Plate */}
              <rect x="-53.5" y="-23" width="9" height="46" rx="3.5" fill="url(#plateMetalGrad)" stroke="#1a1e24" strokeWidth="0.5" />
              <line x1="-51.5" y1="-21" x2="-51.5" y2="21" stroke="#ffffff" strokeWidth="0.8" opacity="0.65" />
              {/* Outer Weight Plate */}
              <rect x="-64.5" y="-19" width="9" height="38" rx="3" fill="url(#plateMetalGrad)" stroke="#1a1e24" strokeWidth="0.5" />
              <line x1="-62.5" y1="-17" x2="-62.5" y2="17" stroke="#ffffff" strokeWidth="0.8" opacity="0.65" />
              {/* Cap Nut */}
              <rect x="-69" y="-6" width="3.5" height="12" rx="1.5" fill="url(#steelBarGrad)" />
            </g>

            {/* Right Weight Plates (Snapping In from +80px) */}
            <g className="intro-plates-right">
              {/* Inner Collar Ring */}
              <rect x="38" y="-7.5" width="5" height="15" rx="2" fill="url(#steelBarGrad)" />
              {/* Inner Heavy Plate */}
              <rect x="44.5" y="-23" width="9" height="46" rx="3.5" fill="url(#plateMetalGrad)" stroke="#1a1e24" strokeWidth="0.5" />
              <line x1="46.5" y1="-21" x2="46.5" y2="21" stroke="#ffffff" strokeWidth="0.8" opacity="0.65" />
              {/* Outer Weight Plate */}
              <rect x="55.5" y="-19" width="9" height="38" rx="3" fill="url(#plateMetalGrad)" stroke="#1a1e24" strokeWidth="0.5" />
              <line x1="57.5" y1="-17" x2="57.5" y2="17" stroke="#ffffff" strokeWidth="0.8" opacity="0.65" />
              {/* Cap Nut */}
              <rect x="65.5" y="-6" width="3.5" height="12" rx="1.5" fill="url(#steelBarGrad)" />
            </g>
          </g>

          {/* Neon "G" Outer Energy Arc (Top Arc) */}
          <path
            className="intro-neon-arc"
            d="M 68 84 A 64 64 0 0 1 172 84"
            fill="none"
            stroke="#a3e635"
            strokeWidth="14"
            strokeLinecap="round"
            filter="url(#neonLimeFilter)"
          />
          <path
            className="intro-neon-core"
            d="M 68 84 A 64 64 0 0 1 172 84"
            fill="none"
            stroke="#ffffff"
            strokeWidth="3.2"
            strokeLinecap="round"
            opacity="0.85"
          />

          {/* Neon "G" Bottom Arc & Inward Spur */}
          <path
            className="intro-neon-arc"
            d="M 68 157 A 64 64 0 0 0 184 120 L 138 120"
            fill="none"
            stroke="#a3e635"
            strokeWidth="14"
            strokeLinecap="round"
            strokeLinejoin="round"
            filter="url(#neonLimeFilter)"
          />
          <path
            className="intro-neon-core"
            d="M 68 157 A 64 64 0 0 0 184 120 L 138 120"
            fill="none"
            stroke="#ffffff"
            strokeWidth="3.2"
            strokeLinecap="round"
            strokeLinejoin="round"
            opacity="0.85"
          />

          {/* Contact Spark Flash Points */}
          <circle className="intro-spark" cx="80" cy="155" r="5" fill="#a3e635" />
          <circle className="intro-spark" cx="160" cy="85" r="5" fill="#ffffff" />
        </svg>

        {/* Wordmark */}
        <div className="gymava-intro-wordmark">
          <h1 className="gymava-intro-title">
            <span className="white-part">GYM</span>
            <span className="lime-part">AVA</span>
          </h1>
          <span className="gymava-intro-tagline">Fitness Tracker</span>
        </div>
      </div>
    </div>
  )
}
