import React from 'react';
import { cn } from '@/lib/utils';

/**
 * BIGGY — the BIGGIFT mascot: the red logo gift box with a friendly face.
 * Animations live in index.css under "BIGGY mascot" (all prefixed biggy-).
 *
 * mood:
 *   idle     — gentle bob, blinking eyes, wiggling bow
 *   thinking — eyes glance up, small "o" mouth (while composing a reply)
 *   happy    — closed happy eyes, big smile, little hop
 *   sad      — worried brows and a frown (error screens)
 */
export type BiggyMood = 'idle' | 'thinking' | 'happy' | 'sad';

interface BiggyMascotProps {
  mood?: BiggyMood;
  /** Pixel size of the square mascot. */
  size?: number;
  /** Turn off the idle bob (e.g. when placed inside a moving container). */
  still?: boolean;
  className?: string;
}

const BiggyMascot: React.FC<BiggyMascotProps> = ({ mood = 'idle', size = 40, still = false, className }) => {
  return (
    <svg
      viewBox="0 0 64 64"
      width={size}
      height={size}
      role="img"
      aria-label="BIGGY, the BIGGIFT assistant"
      className={cn('biggy', `biggy--${mood}`, still && 'biggy--still', className)}
    >
      <g className="biggy-body">
        {/* Bow (wiggles) */}
        <g className="biggy-bow">
          <path d="M32 17 C25 6, 13 8, 17 15 C19 19, 27 18, 32 17 Z" fill="#B51E17" />
          <path d="M32 17 C39 6, 51 8, 47 15 C45 19, 37 18, 32 17 Z" fill="#B51E17" />
          <path d="M32 17 C27 9, 18 10, 20 14 C21 16, 27 17, 32 17 Z" fill="#E8463D" />
          <path d="M32 17 C37 9, 46 10, 44 14 C43 16, 37 17, 32 17 Z" fill="#E8463D" />
          <circle cx="32" cy="17" r="3" fill="#8F1712" />
        </g>

        {/* Lid */}
        <rect x="10" y="18" width="44" height="10" rx="3" fill="#C41F17" />
        {/* Box */}
        <rect x="13" y="27" width="38" height="29" rx="5" fill="#DA251C" />
        {/* Ribbon */}
        <rect x="29" y="18" width="6" height="38" fill="#B51E17" opacity="0.55" />
        {/* Shine on the lid */}
        <rect x="14" y="20" width="12" height="2.5" rx="1.25" fill="#fff" opacity="0.35" />

        {/* Face */}
        <g className="biggy-face">
          {/* Cheeks */}
          <ellipse cx="19.5" cy="46" rx="3.2" ry="2" fill="#FF9AA2" opacity="0.75" />
          <ellipse cx="44.5" cy="46" rx="3.2" ry="2" fill="#FF9AA2" opacity="0.75" />

          {mood === 'happy' ? (
            <>
              {/* ^ ^ happy eyes */}
              <path d="M20 39 Q23.5 35 27 39" stroke="#fff" strokeWidth="2.4" fill="none" strokeLinecap="round" />
              <path d="M37 39 Q40.5 35 44 39" stroke="#fff" strokeWidth="2.4" fill="none" strokeLinecap="round" />
              {/* Big open smile */}
              <path d="M24 45 Q32 54 40 45 Z" fill="#fff" />
              <path d="M27.5 48.5 Q32 51.5 36.5 48.5" fill="#FF6F7A" />
            </>
          ) : (
            <>
              {/* Eyes (blink) */}
              <g className="biggy-eyes">
                <ellipse cx="23.5" cy="38.5" rx="3.6" ry="4.2" fill="#fff" />
                <ellipse cx="40.5" cy="38.5" rx="3.6" ry="4.2" fill="#fff" />
                <g className="biggy-pupils">
                  <circle cx="24.2" cy="39.2" r="2" fill="#2B0B09" />
                  <circle cx="41.2" cy="39.2" r="2" fill="#2B0B09" />
                  <circle cx="24.9" cy="38.3" r="0.7" fill="#fff" />
                  <circle cx="41.9" cy="38.3" r="0.7" fill="#fff" />
                </g>
              </g>
              {mood === 'sad' && (
                <path d="M19.5 33.5 L27 31 M44.5 33.5 L37 31" stroke="#fff" strokeWidth="2" strokeLinecap="round" />
              )}
              {mood === 'sad' ? (
                <path d="M26.5 50 Q32 45 37.5 50" stroke="#fff" strokeWidth="2.4" fill="none" strokeLinecap="round" />
              ) : mood === 'thinking' ? (
                <ellipse cx="32" cy="48" rx="2.4" ry="2" fill="#fff" />
              ) : (
                <path d="M26 46 Q32 51.5 38 46" stroke="#fff" strokeWidth="2.4" fill="none" strokeLinecap="round" />
              )}
            </>
          )}
        </g>
      </g>
    </svg>
  );
};

export default BiggyMascot;
