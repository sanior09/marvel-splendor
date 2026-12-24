// ============================================================
//  HeroRecruitVFX.tsx — 3-Act AAA Ultimate Hero Reveal
//  Act 1 (0–360ms):   Cut-In Typography + Energy Implosion
//  Act 2 (360ms):     Hit-Stop Flash + Chromatic Recoil + Slam
//  Act 3 (360ms–end): 3D Perspective Card + Foreground VFX
// ============================================================

import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import type { HeroSignature } from '../data/heroSignatures';
import type { Card } from '@shared/types/game.types';
import { HeroVFXCanvas } from './HeroVFXCanvas';
import { soundManager } from '../utils/soundManager';

interface HeroRecruitVFXProps {
  signature: HeroSignature;
  card: Card;
  playerName: string;
  isMyPlayer: boolean;
  onDismiss: () => void;
}

export const HeroRecruitVFX: React.FC<HeroRecruitVFXProps> = ({
  signature,
  card,
  playerName,
  isMyPlayer,
  onDismiss,
}) => {
  const [phase, setPhase] = useState<'charge' | 'impact' | 'exit'>('charge');

  useEffect(() => {
    const totalMs = signature.durationMs ?? 3780;
    const exitMs = Math.max(1200, totalMs - 380);

    const tImpact = setTimeout(() => setPhase('impact'), 360);
    const tExit = setTimeout(() => setPhase('exit'), exitMs);
    const tDone = setTimeout(() => onDismiss(), totalMs);

    return () => {
      clearTimeout(tImpact);
      clearTimeout(tExit);
      clearTimeout(tDone);
    };
  }, [signature.durationMs, onDismiss]);

  const handleManualDismiss = () => {
    soundManager.stopHeroAudio();
    onDismiss();
  };

  const isCharge = phase === 'charge';
  const isImpact = phase === 'impact';
  const isExit = phase === 'exit';
  const glow = signature.glowColor;
  const accent = signature.accentColor;

  const avengersCount =
    typeof card.avengersCount === 'number'
      ? card.avengersCount
      : typeof card.avengersSymbol === 'number'
      ? card.avengersSymbol
      : card.avengersSymbol
      ? 1
      : 0;

  const content = (
    <div
      onClick={handleManualDismiss}
      className={`fixed inset-0 flex items-center justify-center overflow-hidden select-none cursor-pointer ${
        isImpact ? 'hero-screen-shake-anim' : ''
      }`}
      style={{
        zIndex: 9999,
        opacity: isExit ? 0 : 1,
        transition: isExit ? 'opacity 0.36s ease-in' : 'opacity 0.14s ease-out',
      }}
    >
      {/* 1. Deep Atmospheric Film Backdrop */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background: `radial-gradient(ellipse at 50% 50%, ${glow.replace(/[\d.]+\)$/, isCharge ? '0.16)' : '0.36)')} 0%, rgba(4,6,12,0.94) 55%, #010205 100%)`,
          transition: 'background 0.25s ease-out',
        }}
      />

      {/* 2. Colossal Kinetic Hero Name Cut-In Watermark (Act 1 Slam -> Act 3 Drift) */}
      <div
        className="absolute inset-0 flex items-center justify-center pointer-events-none overflow-hidden z-[5]"
        aria-hidden="true"
      >
        <div
          className="font-['Bebas_Neue',Impact,sans-serif] whitespace-nowrap uppercase tracking-[0.14em] font-black leading-none select-none"
          style={{
            fontSize: 'clamp(5.5rem, 22vw, 18rem)',
            color: 'transparent',
            WebkitTextStroke: `2px ${accent}${isCharge ? 'bb' : '28'}`,
            textShadow: isCharge ? `0 0 40px ${glow}` : 'none',
            transform: isCharge ? 'scale(1.55) skewX(-8deg)' : 'scale(1.04) skewX(-8deg)',
            opacity: isCharge ? 0.92 : 0.4,
            transition: 'transform 0.42s cubic-bezier(0.12, 1, 0.22, 1), opacity 0.45s ease-out',
          }}
        >
          {signature.name}
        </div>
      </div>

      {/* 3. Background 60fps Canvas VFX Engine */}
      <HeroVFXCanvas signature={signature} layer="back" />

      {/* 4. Act 2 Hit-Stop Whiteout & Chromatic Impact Flash */}
      {!isCharge && (
        <div
          className="absolute inset-0 pointer-events-none hero-impact-flash z-20"
          style={{
            background: `radial-gradient(circle at 50% 50%, #ffffff 0%, ${accent}aa 32%, rgba(255,255,255,0.2) 60%, transparent 82%)`,
          }}
        />
      )}

      {/* 5. Cinema Scope Letterbox Bars */}
      <div
        className="hero-vfx-letterbox absolute top-0 left-0 right-0 pointer-events-none z-30"
        style={{
          height: '8vh',
          background: 'linear-gradient(to bottom, #000000 0%, rgba(0,0,0,0.92) 72%, transparent 100%)',
          borderBottom: `1px solid ${accent}55`,
          transform: isCharge ? 'translateY(-100%)' : 'translateY(0)',
          transition: 'transform 0.3s cubic-bezier(0.16, 1, 0.3, 1)',
        }}
      />
      <div
        className="hero-vfx-letterbox absolute bottom-0 left-0 right-0 pointer-events-none z-30"
        style={{
          height: '8vh',
          background: 'linear-gradient(to top, #000000 0%, rgba(0,0,0,0.92) 72%, transparent 100%)',
          borderTop: `1px solid ${accent}55`,
          transform: isCharge ? 'translateY(100%)' : 'translateY(0)',
          transition: 'transform 0.3s cubic-bezier(0.16, 1, 0.3, 1)',
        }}
      />

      {/* 6. Central 3D Perspective Title-Card (Slams in on Act 2 Detonation) */}
      <div
        className="hero-vfx-wrapper relative z-30 flex flex-col items-center max-w-xs w-full mx-4"
        style={{
          perspective: '1100px',
          opacity: isCharge ? 0 : 1,
          transform: isCharge ? 'scale(1.65) translateY(32px)' : 'scale(1) translateY(0)',
          transition: 'transform 0.34s cubic-bezier(0.14, 1.12, 0.28, 1), opacity 0.12s ease-out',
        }}
      >
        {/* Top Eyebrow */}
        <div
          className="hero-vfx-top-tag mb-2.5 px-4 py-1 rounded text-[10.5px] sm:text-[11px] font-extrabold tracking-[0.26em] uppercase flex items-center gap-2 shrink-0"
          style={{
            background: 'rgba(6, 8, 14, 0.94)',
            borderLeft: `3px solid ${accent}`,
            borderRight: `3px solid ${accent}`,
            color: '#f4f4f5',
            boxShadow: `0 6px 24px rgba(0,0,0,0.85)`,
          }}
        >
          <span style={{ color: accent }}>{isMyPlayer ? '★' : '▸'}</span>
          <span>{isMyPlayer ? 'RECRUITED' : `${playerName.toUpperCase()} RECRUITED`}</span>
        </div>

        {/* 3D Floating Metallic Card Container */}
        <div
          className={`hero-vfx-card relative p-3 sm:p-3.5 rounded-xl flex flex-col items-center overflow-hidden ${
            isImpact ? 'hero-card-3d-float' : ''
          }`}
          style={{
            background: 'rgba(8, 10, 16, 0.95)',
            border: `1.5px solid ${accent}88`,
            boxShadow: `0 28px 80px rgba(0,0,0,0.95), 0 0 48px -4px ${glow.replace(/[\d.]+\)$/, '0.7)')}`,
            backdropFilter: 'blur(18px)',
          }}
        >
          {/* 4 Precision Metallic Corner Brackets */}
          <span className="pointer-events-none absolute top-0 left-0 w-4 h-4 border-t-2 border-l-2" style={{ borderColor: accent }} />
          <span className="pointer-events-none absolute top-0 right-0 w-4 h-4 border-t-2 border-r-2" style={{ borderColor: accent }} />
          <span className="pointer-events-none absolute bottom-0 left-0 w-4 h-4 border-b-2 border-l-2" style={{ borderColor: accent }} />
          <span className="pointer-events-none absolute bottom-0 right-0 w-4 h-4 border-b-2 border-r-2" style={{ borderColor: accent }} />

          {/* Foil Sweep on Slam */}
          {!isCharge && (
            <div
              className="absolute inset-0 pointer-events-none hero-sheen-once z-20"
              style={{
                background: 'linear-gradient(115deg, transparent 28%, rgba(255,255,255,0.42) 50%, transparent 72%)',
              }}
            />
          )}

          {/* Hero Artwork Portrait */}
          <div className="hero-vfx-portrait relative rounded-lg overflow-hidden border border-white/20 bg-black shrink-0">
            <img
              src={`/images/cards/${card.id}.jpg`}
              onError={(e) => {
                (e.currentTarget as HTMLImageElement).src = `/images/avatars/${signature.id}.jpg`;
              }}
              alt={card.name}
              className="w-full h-full object-cover object-top"
              style={{
                filter: 'contrast(1.08) saturate(1.18)',
                transform: isImpact ? 'scale(1.05)' : 'scale(1.18)',
                transition: 'transform 2.6s cubic-bezier(0.16, 1, 0.3, 1)',
              }}
            />
            <div
              className="absolute inset-0 pointer-events-none"
              style={{
                background: 'linear-gradient(180deg, rgba(0,0,0,0.08) 0%, transparent 45%, rgba(0,0,0,0.72) 100%)',
                boxShadow: `inset 0 0 32px ${glow.replace(/[\d.]+\)$/, '0.45)')}`,
              }}
            />

            {/* Avengers Crest */}
            {avengersCount > 0 && (
              <div className="absolute top-1.5 right-1.5 flex items-center -space-x-1.5 z-10">
                {Array.from({ length: avengersCount }).map((_, idx) => (
                  <div
                    key={idx}
                    className="w-6 h-6 sm:w-7 sm:h-7 rounded-full bg-gradient-to-br from-red-600 to-red-900 border border-yellow-300 flex items-center justify-center font-black text-yellow-300 shadow-lg text-xs"
                  >
                    A
                  </div>
                ))}
              </div>
            )}

            {/* Victory Points */}
            {card.points > 0 && (
              <div className="absolute top-1.5 left-1.5 px-2 py-0.5 rounded bg-black/90 border border-white/30 font-num font-black text-yellow-300 text-xs sm:text-sm z-10">
                {card.points} PTS
              </div>
            )}
          </div>

          {/* Editorial Title & Quote */}
          <div className="hero-vfx-info mt-3 text-center px-1 z-10 w-full">
            <div
              className="hero-vfx-side-tag hidden mb-1.5 px-2.5 py-0.5 rounded text-[10px] font-bold tracking-[0.2em] uppercase items-center gap-1.5 shrink-0"
              style={{
                background: 'rgba(8, 10, 16, 0.9)',
                borderLeft: `2px solid ${accent}`,
                color: '#f4f4f5',
              }}
            >
              <span style={{ color: accent }}>{isMyPlayer ? '★' : '▸'}</span>
              <span>{isMyPlayer ? 'RECRUITED' : `${playerName.toUpperCase()} RECRUITED`}</span>
            </div>

            <div
              className="hero-vfx-title font-['Montserrat',sans-serif] font-black text-base sm:text-xl tracking-[0.08em] uppercase leading-tight text-white"
              style={{
                textShadow: `0 2px 22px ${glow.replace(/[\d.]+\)$/, '0.8)')}`,
              }}
            >
              {signature.titleEn}
            </div>

            <div
              className="w-20 h-[2px] mx-auto my-1.5 rounded-full"
              style={{
                background: `linear-gradient(90deg, transparent, ${accent}, transparent)`,
              }}
            />

            <div className="hero-vfx-th font-['Prompt',sans-serif] text-zinc-100 text-[11px] sm:text-xs font-semibold tracking-wide">
              {signature.titleTh}
            </div>

            <div
              className="hero-vfx-tagline font-['Prompt',sans-serif] mt-2 px-2.5 py-1.5 rounded bg-white/[0.05] border-l-2 text-[10.5px] sm:text-xs text-zinc-200 italic leading-snug"
              style={{ borderColor: accent }}
            >
              “{signature.tagline}”
            </div>

            <div className="hero-vfx-side-dismiss hidden mt-2 text-[10px] text-white/40 tracking-widest">
              แตะเพื่อปิด
            </div>
          </div>
        </div>

        <div className="hero-vfx-bottom-dismiss mt-2.5 text-[10.5px] text-white/45 tracking-widest">
          แตะที่ใดก็ได้เพื่อปิด
        </div>
      </div>

      {/* 7. Foreground Depth 60fps Canvas VFX Layer (Sparks, Claw Slashes & Shards OVER the Card!) */}
      <HeroVFXCanvas signature={signature} layer="front" />

      <style>{`
        @keyframes hero-impact-flash {
          0%   { opacity: 1; }
          18%  { opacity: 0.92; }
          100% { opacity: 0; }
        }
        .hero-impact-flash {
          animation: hero-impact-flash 0.45s cubic-bezier(0.16, 1, 0.3, 1) forwards;
        }

        @keyframes hero-screen-shake {
          0%   { transform: translate(0, 0) scale(1); }
          10%  { transform: translate(-10px, 8px) scale(1.025); }
          22%  { transform: translate(11px, -7px) scale(0.99); }
          36%  { transform: translate(-7px, 6px) scale(1.015); }
          52%  { transform: translate(6px, -4px) scale(1.005); }
          70%  { transform: translate(-3px, 2px) scale(1); }
          100% { transform: translate(0, 0) scale(1); }
        }
        .hero-screen-shake-anim {
          animation: hero-screen-shake 0.48s cubic-bezier(0.36, 0.07, 0.19, 0.97) both;
        }

        @keyframes hero-card-3d-float {
          0%   { transform: rotateX(14deg) rotateY(-10deg); }
          35%  { transform: rotateX(-3deg) rotateY(4deg); }
          70%  { transform: rotateX(2deg) rotateY(-3deg); }
          100% { transform: rotateX(0deg) rotateY(0deg); }
        }
        .hero-card-3d-float {
          animation: hero-card-3d-float 2.8s ease-out both;
          transform-style: preserve-3d;
        }

        @keyframes hero-sheen-single {
          0%   { transform: translateX(-140%) skewX(-20deg); opacity: 0; }
          18%  { opacity: 1; }
          100% { transform: translateX(230%) skewX(-20deg); opacity: 0; }
        }
        .hero-sheen-once {
          animation: hero-sheen-single 0.85s cubic-bezier(0.22, 1, 0.36, 1) 0.06s both;
        }

        .hero-vfx-portrait {
          width: 11.5rem;
          height: 15.5rem;
        }
        @media (min-width: 640px) and (min-height: 561px) {
          .hero-vfx-portrait {
            width: 13.5rem;
            height: 18.5rem;
          }
        }

        @media (max-height: 560px) {
          .hero-vfx-letterbox { height: 3.5vh !important; }
          .hero-vfx-wrapper {
            max-width: min(94vw, 580px) !important;
            margin-left: auto !important;
            margin-right: auto !important;
          }
          .hero-vfx-top-tag,
          .hero-vfx-bottom-dismiss { display: none !important; }
          .hero-vfx-side-tag { display: inline-flex !important; }
          .hero-vfx-side-dismiss { display: block !important; }
          .hero-vfx-card {
            flex-direction: row !important;
            align-items: center !important;
            gap: 1.2rem !important;
            padding: 0.7rem 1.15rem !important;
            width: 100% !important;
          }
          .hero-vfx-portrait {
            width: auto !important;
            height: min(68vh, 215px) !important;
            aspect-ratio: 3 / 4.1 !important;
          }
          .hero-vfx-info {
            display: flex !important;
            flex-direction: column !important;
            align-items: flex-start !important;
            text-align: left !important;
            margin-top: 0 !important;
            flex: 1 1 0% !important;
            min-width: 0 !important;
          }
          .hero-vfx-info > div.mx-auto {
            margin-left: 0 !important;
          }
          .hero-vfx-title {
            text-align: left !important;
            font-size: clamp(0.95rem, 3.2vw, 1.25rem) !important;
          }
        }
      `}</style>
    </div>
  );

  return createPortal(content, document.body);
};
