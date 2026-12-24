// ============================================================
//  HeroVFXCanvas.tsx — 3-Act 60fps AAA Ultimate VFX Engine
//  Act 1 (0.00–0.38s): Charge / Cut-In Implosion / Ricochet
//  Act 2 (0.38s):      Impact Detonation & Shockwave
//  Act 3 (0.38–3.80s): Sustained Spectacle + Foreground Depth
// ============================================================

import React, { useEffect, useRef } from 'react';
import type { HeroSignature } from '../data/heroSignatures';

interface HeroVFXCanvasProps {
  signature: HeroSignature;
  /** 'back' renders full spectacle behind card; 'front' renders high-depth foreground sparks/shards over card */
  layer?: 'back' | 'front';
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  life: number;
  maxLife: number;
  color: string;
  shape: 'spark' | 'shard' | 'ember' | 'streak';
  rot: number;
  vrot: number;
  gravity: number;
  drag: number;
}

interface BoltSegment {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  width: number;
}

const IMPACT_TIME = 0.36; // Act 2 detonation moment (seconds)

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean;
  const num = parseInt(full, 16);
  if (Number.isNaN(num)) return [255, 215, 0];
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

function rgba(rgb: [number, number, number], a: number): string {
  return `rgba(${rgb[0]},${rgb[1]},${rgb[2]},${Math.max(0, Math.min(1, a))})`;
}

function generateBolt(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  displace: number,
  width: number,
  out: BoltSegment[],
  depth = 0,
): void {
  if (displace < 9 || depth > 5) {
    out.push({ x1, y1, x2, y2, width });
    return;
  }
  const mx = (x1 + x2) * 0.5 + (Math.random() - 0.5) * displace;
  const my = (y1 + y2) * 0.5 + (Math.random() - 0.5) * displace;
  generateBolt(x1, y1, mx, my, displace * 0.54, width, out, depth + 1);
  generateBolt(mx, my, x2, y2, displace * 0.54, width, out, depth + 1);
  if (depth <= 2 && Math.random() < 0.45) {
    const angle = Math.atan2(y2 - y1, x2 - x1) + (Math.random() - 0.5) * 1.15;
    const len = Math.hypot(x2 - x1, y2 - y1) * (0.32 + Math.random() * 0.3);
    generateBolt(
      mx,
      my,
      mx + Math.cos(angle) * len,
      my + Math.sin(angle) * len,
      displace * 0.45,
      Math.max(1, width * 0.52),
      out,
      depth + 2,
    );
  }
}

export const HeroVFXCanvas: React.FC<HeroVFXCanvasProps> = ({ signature, layer = 'back' }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    let w = window.innerWidth;
    let h = window.innerHeight;

    const resize = () => {
      w = window.innerWidth;
      h = window.innerHeight;
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    const accentRgb = hexToRgb(signature.accentColor);
    const vfx = signature.vfxType;
    const heroId = signature.id;

    const secondaryRgb: [number, number, number] =
      vfx === 'god_doom'
        ? [254, 240, 138]
        : vfx === 'doom'
        ? [203, 213, 225]
        : vfx === 'shield'
        ? [239, 68, 68]
        : vfx === 'repulsor'
        ? [56, 189, 248]
        : heroId === 'scarlet_witch'
        ? [251, 113, 133]
        : heroId === 'loki'
        ? [250, 204, 21]
        : heroId === 'wolverine'
        ? [226, 232, 240]
        : [255, 255, 255];

    const cx = () => w * 0.5;
    const cy = () => h * 0.5;
    const minDim = () => Math.min(w, h);

    const particles: Particle[] = [];
    let hasDetonated = false;

    const spawnExplosion = (
      count: number,
      speedMin: number,
      speedMax: number,
      shape: Particle['shape'],
      opts?: { gravity?: number; drag?: number; color?: string; sizeMin?: number; sizeMax?: number; lifeMin?: number; lifeMax?: number },
    ) => {
      const ox = cx();
      const oy = cy();
      for (let i = 0; i < count; i++) {
        const a = Math.random() * Math.PI * 2;
        const spd = speedMin + Math.random() * (speedMax - speedMin);
        particles.push({
          x: ox + (Math.random() - 0.5) * 30,
          y: oy + (Math.random() - 0.5) * 30,
          vx: Math.cos(a) * spd,
          vy: Math.sin(a) * spd,
          size: (opts?.sizeMin ?? 2.5) + Math.random() * ((opts?.sizeMax ?? 7) - (opts?.sizeMin ?? 2.5)),
          life: 0,
          maxLife: (opts?.lifeMin ?? 0.65) + Math.random() * ((opts?.lifeMax ?? 1.65) - (opts?.lifeMin ?? 0.65)),
          color: opts?.color ?? (i % 3 === 0 ? '#ffffff' : signature.accentColor),
          shape,
          rot: Math.random() * Math.PI * 2,
          vrot: (Math.random() - 0.5) * 14,
          gravity: opts?.gravity ?? 0,
          drag: opts?.drag ?? 0.96,
        });
      }
    };

    // Pre-generate speed-lines for Act 1 buildup & explosive background energy
    const speedLines = Array.from({ length: 44 }, (_, i) => ({
      angle: (i / 44) * Math.PI * 2 + (Math.random() - 0.5) * 0.08,
      inner: 0.25 + Math.random() * 0.28,
      outer: 0.8 + Math.random() * 0.45,
      width: 1 + Math.random() * 2.5,
      alpha: 0.2 + Math.random() * 0.45,
    }));

    // Pre-generate shatter cracks & 3D floating glass shards (God Emperor Doom / Smash)
    const crackRays = Array.from({ length: vfx === 'god_doom' ? 12 : 9 }, (_, i) => {
      const base = (i / (vfx === 'god_doom' ? 12 : 9)) * Math.PI * 2 + (Math.random() - 0.5) * 0.22;
      const pts: Array<{ dx: number; dy: number }> = [{ dx: 0, dy: 0 }];
      let r = 0;
      const maxR = Math.hypot(w, h) * 0.7;
      while (r < maxR) {
        r += 40 + Math.random() * 70;
        pts.push({
          dx: Math.cos(base + (Math.random() - 0.5) * 0.16) * r,
          dy: Math.sin(base + (Math.random() - 0.5) * 0.16) * r,
        });
      }
      return pts;
    });

    const realityShards = Array.from({ length: 22 }, () => {
      const angle = Math.random() * Math.PI * 2;
      const dist = 0.22 + Math.random() * 0.55;
      return {
        angle,
        dist,
        size: 16 + Math.random() * 38,
        spin: (Math.random() - 0.5) * 1.4,
        phase: Math.random() * Math.PI * 2,
        drift: 18 + Math.random() * 35,
      };
    });

    const webAngles = Array.from({ length: 14 }, (_, i) => (i / 14) * Math.PI * 2 + (Math.random() - 0.5) * 0.06);

    let activeBolts: BoltSegment[] = [];
    let lastBoltRefresh = -1;

    const refreshBolts = () => {
      activeBolts = [];
      const centerX = cx();
      const centerY = cy();
      if (vfx === 'lightning') {
        // Massive central sky-to-earth thunderbolt + 4 flanking forks
        generateBolt(centerX + (Math.random() - 0.5) * 40, 0, centerX, centerY, 70, 7.5, activeBolts);
        generateBolt(centerX, centerY, centerX + (Math.random() - 0.5) * 140, h, 85, 4.5, activeBolts);
        generateBolt(w * (0.1 + Math.random() * 0.14), 0, centerX - 40, centerY, 95, 4.0, activeBolts);
        generateBolt(w * (0.76 + Math.random() * 0.14), 0, centerX + 40, centerY, 95, 4.0, activeBolts);
      } else if (vfx === 'doom') {
        generateBolt(w * (0.08 + Math.random() * 0.12), 0, centerX - 70, centerY, 90, 4.6, activeBolts);
        generateBolt(w * (0.8 + Math.random() * 0.12), 0, centerX + 70, centerY, 90, 4.6, activeBolts);
        generateBolt(centerX - 60, centerY, w * 0.12, h, 75, 2.8, activeBolts);
        generateBolt(centerX + 60, centerY, w * 0.88, h, 75, 2.8, activeBolts);
      }
    };

    const drawSacredRing = (radius: number, rot: number, sides: number, color: string, lw: number, alpha: number) => {
      ctx.save();
      ctx.translate(cx(), cy());
      ctx.rotate(rot);
      ctx.strokeStyle = color;
      ctx.globalAlpha = alpha;
      ctx.lineWidth = lw;
      ctx.beginPath();
      ctx.arc(0, 0, radius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, 0, radius * 0.89, 0, Math.PI * 2);
      ctx.stroke();

      const ticks = sides * 8;
      for (let i = 0; i < ticks; i++) {
        const a = (i / ticks) * Math.PI * 2;
        const inner = i % 4 === 0 ? radius * 0.84 : radius * 0.93;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * inner, Math.sin(a) * inner);
        ctx.lineTo(Math.cos(a) * radius, Math.sin(a) * radius);
        ctx.stroke();
      }
      for (let p = 0; p < 2; p++) {
        ctx.beginPath();
        const off = (p * Math.PI) / sides;
        for (let i = 0; i <= sides; i++) {
          const a = off + (i / sides) * Math.PI * 2;
          const px = Math.cos(a) * radius * 0.89;
          const py = Math.sin(a) * radius * 0.89;
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.stroke();
      }
      ctx.restore();
    };

    const startTime = performance.now();
    let prevTime = startTime;
    let rafId = 0;

    const render = (now: number) => {
      const t = (now - startTime) / 1000;
      const dt = Math.min((now - prevTime) / 1000, 0.05);
      prevTime = now;

      ctx.clearRect(0, 0, w, h);

      const centerX = cx();
      const centerY = cy();
      const R = minDim() * 0.44;
      const fadeStartSec = ((signature.durationMs ?? 3780) - 680) / 1000;
      const masterAlpha = t > fadeStartSec ? Math.max(0, 1 - (t - fadeStartSec) / 0.65) : 1;

      // Trigger Act 2 Detonation Bursts right at IMPACT_TIME
      if (!hasDetonated && t >= IMPACT_TIME) {
        hasDetonated = true;
        if (layer === 'front') {
          // High-speed foreground depth sparks/shards flying OVER the card
          if (vfx === 'god_doom') {
            spawnExplosion(28, 160, 720, 'shard', { gravity: -30, drag: 0.975, sizeMin: 5, sizeMax: 14, color: '#fef9c3' });
            spawnExplosion(24, 240, 880, 'streak', { gravity: 0, drag: 0.94, color: '#ffffff' });
          } else if (vfx === 'smash') {
            spawnExplosion(36, 260, 960, 'shard', { gravity: 720, drag: 0.97, sizeMin: 5, sizeMax: 15 });
          } else {
            spawnExplosion(32, 260, 980, 'streak', { gravity: 110, drag: 0.94 });
          }
        } else {
          // Massive background detonation burst
          if (vfx === 'smash') {
            spawnExplosion(95, 220, 980, 'shard', { gravity: 680, drag: 0.97, sizeMin: 5, sizeMax: 16 });
            spawnExplosion(70, 200, 840, 'streak', { gravity: 160, drag: 0.95 });
          } else if (vfx === 'god_doom') {
            spawnExplosion(90, 120, 680, 'shard', { gravity: -40, drag: 0.985, sizeMin: 5, sizeMax: 15, color: '#fef9c3' });
            spawnExplosion(80, 90, 520, 'ember', { gravity: -70, drag: 0.985, color: '#ffffff' });
          } else if (vfx === 'doom') {
            spawnExplosion(110, 180, 880, 'streak', { gravity: -55, drag: 0.955, color: '#34d399' });
            spawnExplosion(60, 90, 460, 'ember', { gravity: -120, drag: 0.98, color: '#a7f3d0' });
          } else if (vfx === 'infinity') {
            const cols = ['#3b82f6', '#facc15', '#ef4444', '#a855f7', '#10b981', '#f97316'];
            cols.forEach((col) =>
              spawnExplosion(20, 220, 920, 'ember', { gravity: 0, drag: 0.96, color: col, sizeMin: 2, sizeMax: 6 }),
            );
          } else {
            spawnExplosion(105, 220, 940, 'streak', { gravity: 130, drag: 0.945 });
            spawnExplosion(45, 110, 520, 'ember', { gravity: -30, drag: 0.975 });
          }
        }
      }

      ctx.save();
      ctx.globalCompositeOperation = 'lighter';

      // ================================================================
      //  FOREGROUND LAYER ('front'): High-depth sparks, slashes, arcs
      // ================================================================
      if (layer === 'front') {
        const dtImpact = t - IMPACT_TIME;

        // Foreground claw slashes ripping RIGHT OVER the card for Vibranium / Wolverine
        if (vfx === 'vibranium' && dtImpact >= -0.22 && dtImpact < 1.8) {
          const slashes = [
            { delay: -0.20, offset: -64, len: 1.5 },
            { delay: -0.10, offset: 0, len: 1.75 },
            { delay: 0.00, offset: 64, len: 1.5 },
          ];
          ctx.save();
          ctx.translate(centerX, centerY);
          ctx.rotate(-0.56);
          for (const sl of slashes) {
            const localT = dtImpact - sl.delay;
            if (localT <= 0) continue;
            const grow = Math.min(1, localT / 0.14);
            const fade = localT > 0.18 ? Math.max(0, 1 - (localT - 0.18) / 1.15) : 1;
            const half = R * sl.len * grow;
            const grad = ctx.createLinearGradient(-half, sl.offset, half, sl.offset);
            grad.addColorStop(0, 'rgba(0,0,0,0)');
            grad.addColorStop(0.25, rgba(accentRgb, 0.9 * fade * masterAlpha));
            grad.addColorStop(0.5, `rgba(255,255,255,${fade * masterAlpha})`);
            grad.addColorStop(0.75, rgba(accentRgb, 0.9 * fade * masterAlpha));
            grad.addColorStop(1, 'rgba(0,0,0,0)');
            ctx.fillStyle = grad;
            ctx.beginPath();
            ctx.ellipse(0, sl.offset, half, sl.offset === 0 ? 7 : 4.5, 0, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.restore();
        }

        // Foreground anamorphic lens flare flash on detonation
        if (dtImpact >= 0 && dtImpact < 0.75) {
          const p = dtImpact / 0.75;
          const intensity = (1 - p) * (1 - p) * masterAlpha;
          const fh = Math.max(8, R * 0.28 * (1 - p));
          const fg = ctx.createLinearGradient(0, centerY, w, centerY);
          fg.addColorStop(0, 'rgba(0,0,0,0)');
          fg.addColorStop(0.3, rgba(accentRgb, intensity * 0.45));
          fg.addColorStop(0.5, `rgba(255,255,255,${intensity * 0.95})`);
          fg.addColorStop(0.7, rgba(accentRgb, intensity * 0.45));
          fg.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = fg;
          ctx.fillRect(0, centerY - fh * 0.5, w, fh);
        }

        // Foreground ambient embers drifting across the card for 3D depth
        if (t > IMPACT_TIME && t < fadeStartSec && Math.random() < 0.35) {
          particles.push({
            x: Math.random() * w,
            y: h + 10,
            vx: (Math.random() - 0.5) * 60,
            vy: -(120 + Math.random() * 190),
            size: 2.2 + Math.random() * 4,
            life: 0,
            maxLife: 1.2 + Math.random() * 1.1,
            color: Math.random() < 0.4 ? '#ffffff' : signature.accentColor,
            shape: 'ember',
            rot: 0,
            vrot: 0,
            gravity: 0,
            drag: 0.99,
          });
        }
      } else {
        // ================================================================
        //  BACKGROUND LAYER ('back'): Full 3-Act Epic Spectacle
        // ================================================================

        // ── ACT 1 (0 → 0.36s): Charge Implosion / Build-Up ───────────
        if (t < IMPACT_TIME) {
          const p = t / IMPACT_TIME;
          const inv = 1 - p;

          // Kinetic radial anime/comic speed-lines pulling INWARD
          for (const sl of speedLines) {
            const r1 = R * (sl.inner + inv * 0.95);
            const r2 = R * (sl.outer + inv * 1.1);
            ctx.strokeStyle = rgba(accentRgb, sl.alpha * p * 1.1);
            ctx.lineWidth = sl.width;
            ctx.beginPath();
            ctx.moveTo(centerX + Math.cos(sl.angle) * r1, centerY + Math.sin(sl.angle) * r1);
            ctx.lineTo(centerX + Math.cos(sl.angle) * r2, centerY + Math.sin(sl.angle) * r2);
            ctx.stroke();
          }

          // Imploding charge ring collapsing to center
          const chargeR = R * 1.65 * Math.pow(inv, 1.4) + 12;
          ctx.strokeStyle = rgba(accentRgb, 0.85);
          ctx.lineWidth = 3 + p * 6;
          ctx.beginPath();
          ctx.arc(centerX, centerY, chargeR, 0, Math.PI * 2);
          ctx.stroke();

          // Special Act 1: Thanos 6 Stones spiraling inward to SNAP!
          if (vfx === 'infinity') {
            const cols: [number, number, number][] = [
              [59, 130, 246], [250, 204, 21], [239, 68, 68],
              [168, 85, 247], [16, 185, 129], [249, 115, 22],
            ];
            cols.forEach((rgb, i) => {
              const ang = p * 5.2 + (i / 6) * Math.PI * 2;
              const dist = Math.hypot(w, h) * 0.55 * Math.pow(inv, 1.3);
              const sx = centerX + Math.cos(ang) * dist;
              const sy = centerY + Math.sin(ang) * dist;
              const g = ctx.createRadialGradient(sx, sy, 2, sx, sy, 26);
              g.addColorStop(0, '#ffffff');
              g.addColorStop(0.4, rgba(rgb, 0.95));
              g.addColorStop(1, 'rgba(0,0,0,0)');
              ctx.fillStyle = g;
              ctx.beginPath();
              ctx.arc(sx, sy, 26, 0, Math.PI * 2);
              ctx.fill();
            });
          }

          // Special Act 1: Captain America 3-bounce shield ricochet!
          if (vfx === 'shield') {
            const pts = [
              [0, h * 0.2],
              [w * 0.88, h * 0.14],
              [w * 0.14, h * 0.82],
              [centerX, centerY],
            ];
            const seg = Math.min(2, Math.floor(p * 3));
            const segP = p * 3 - seg;
            ctx.strokeStyle = '#ffffff';
            ctx.lineWidth = 7;
            ctx.beginPath();
            ctx.moveTo(pts[0][0], pts[0][1]);
            for (let s = 0; s < seg; s++) {
              ctx.lineTo(pts[s + 1][0], pts[s + 1][1]);
            }
            const nx = pts[seg][0] + (pts[seg + 1][0] - pts[seg][0]) * segP;
            const ny = pts[seg][1] + (pts[seg + 1][1] - pts[seg][1]) * segP;
            ctx.lineTo(nx, ny);
            ctx.stroke();
          }

          // Brightening core singularity
          const core = ctx.createRadialGradient(centerX, centerY, 2, centerX, centerY, R * (0.2 + p * 0.7));
          core.addColorStop(0, `rgba(255,255,255,${p})`);
          core.addColorStop(0.45, rgba(accentRgb, p * 0.7));
          core.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = core;
          ctx.fillRect(0, 0, w, h);
        }

        // ── ACT 2 & 3 (t >= 0.36s): Massive Detonation + Sustained Ultimate ──
        if (t >= IMPACT_TIME) {
          const dtI = t - IMPACT_TIME;

          // Triple expanding blastwave shockwaves
          if (dtI < 1.25) {
            const p = dtI / 1.25;
            const ease = 1 - Math.pow(1 - p, 3);
            const maxR = Math.hypot(w, h) * 0.65;
            ctx.strokeStyle = rgba(accentRgb, (1 - p) * 0.9 * masterAlpha);
            ctx.lineWidth = Math.max(1.5, (1 - p) * 18);
            ctx.beginPath();
            ctx.arc(centerX, centerY, R * 0.15 + ease * maxR, 0, Math.PI * 2);
            ctx.stroke();

            if (dtI > 0.07) {
              const p2 = Math.min(1, (dtI - 0.07) / 1.0);
              const e2 = 1 - Math.pow(1 - p2, 3);
              ctx.strokeStyle = `rgba(255,255,255,${(1 - p2) * 0.65 * masterAlpha})`;
              ctx.lineWidth = Math.max(1, (1 - p2) * 7);
              ctx.beginPath();
              ctx.arc(centerX, centerY, R * 0.1 + e2 * maxR * 0.82, 0, Math.PI * 2);
              ctx.stroke();
            }
          }

          // Subtle rotating volumetric god-rays behind the card
          ctx.save();
          ctx.translate(centerX, centerY);
          ctx.rotate(dtI * 0.14);
          const rayCount = vfx === 'god_doom' ? 14 : 10;
          for (let i = 0; i < rayCount; i++) {
            const a = (i / rayCount) * Math.PI * 2;
            const rayLen = Math.hypot(w, h) * 0.72;
            const spread = 0.06 + (i % 2) * 0.035;
            const g = ctx.createRadialGradient(0, 0, R * 0.15, 0, 0, rayLen);
            g.addColorStop(0, rgba(vfx === 'god_doom' ? [255, 255, 255] : accentRgb, 0.16 * masterAlpha));
            g.addColorStop(0.55, rgba(accentRgb, 0.06 * masterAlpha));
            g.addColorStop(1, 'rgba(0,0,0,0)');
            ctx.fillStyle = g;
            ctx.beginPath();
            ctx.moveTo(0, 0);
            ctx.arc(0, 0, rayLen, a - spread, a + spread);
            ctx.closePath();
            ctx.fill();
          }
          ctx.restore();

          // ── Per-Archetype Epic Centerpiece ──────────────────────────
          if (vfx === 'lightning') {
            if (dtI - lastBoltRefresh > 0.075 || lastBoltRefresh < 0) {
              refreshBolts();
              lastBoltRefresh = dtI;
            }
            // Sky-to-earth thunder column on impact
            if (dtI < 0.65) {
              const colA = (1 - dtI / 0.65) * masterAlpha;
              const colW = R * 0.55 * (1 - dtI * 0.6);
              const cg = ctx.createLinearGradient(centerX - colW, 0, centerX + colW, 0);
              cg.addColorStop(0, 'rgba(0,0,0,0)');
              cg.addColorStop(0.35, rgba(accentRgb, colA * 0.65));
              cg.addColorStop(0.5, `rgba(255,255,255,${colA})`);
              cg.addColorStop(0.65, rgba(accentRgb, colA * 0.65));
              cg.addColorStop(1, 'rgba(0,0,0,0)');
              ctx.fillStyle = cg;
              ctx.fillRect(centerX - colW, 0, colW * 2, h);
            }
            for (const seg of activeBolts) {
              ctx.strokeStyle = rgba(accentRgb, 0.45 * masterAlpha);
              ctx.lineWidth = seg.width * 3.8;
              ctx.lineCap = 'round';
              ctx.beginPath();
              ctx.moveTo(seg.x1, seg.y1);
              ctx.lineTo(seg.x2, seg.y2);
              ctx.stroke();
              ctx.strokeStyle = `rgba(240,249,255,${0.95 * masterAlpha})`;
              ctx.lineWidth = Math.max(1.2, seg.width);
              ctx.beginPath();
              ctx.moveTo(seg.x1, seg.y1);
              ctx.lineTo(seg.x2, seg.y2);
              ctx.stroke();
            }
          } else if (vfx === 'repulsor') {
            // Precision Stark Telemetry Arcs + Blinding Cross Anamorphic Beams
            ctx.save();
            ctx.translate(centerX, centerY);
            for (let ring = 0; ring < 4; ring++) {
              const rad = R * (0.55 + ring * 0.22);
              ctx.save();
              ctx.rotate(dtI * (0.7 - ring * 0.14) * (ring % 2 === 0 ? 1 : -1));
              ctx.strokeStyle = ring % 2 === 1 ? rgba(secondaryRgb, 0.72 * masterAlpha) : rgba(accentRgb, 0.75 * masterAlpha);
              ctx.lineWidth = ring === 0 ? 3 : 1.6;
              const segs = 5 + ring * 2;
              for (let s = 0; s < segs; s++) {
                const st = (s / segs) * Math.PI * 2;
                ctx.beginPath();
                ctx.arc(0, 0, rad, st, st + (Math.PI * 2) / segs * 0.66);
                ctx.stroke();
              }
              ctx.restore();
            }
            ctx.restore();

            // Sustained anamorphic horizontal & diagonal beams
            const fA = (0.45 + 0.25 * Math.sin(dtI * 8)) * masterAlpha;
            const fg = ctx.createLinearGradient(0, centerY, w, centerY);
            fg.addColorStop(0, 'rgba(0,0,0,0)');
            fg.addColorStop(0.25, rgba(accentRgb, fA * 0.5));
            fg.addColorStop(0.5, `rgba(255,255,255,${fA})`);
            fg.addColorStop(0.75, rgba(accentRgb, fA * 0.5));
            fg.addColorStop(1, 'rgba(0,0,0,0)');
            ctx.fillStyle = fg;
            ctx.fillRect(0, centerY - 14, w, 28);
          } else if (vfx === 'shield') {
            const pulse = 1 + Math.sin(dtI * 5) * 0.035;
            const bands: Array<[number, string, number]> = [
              [R * 1.12 * pulse, `rgba(220,38,38,${0.55 * masterAlpha})`, 14],
              [R * 0.92 * pulse, `rgba(248,250,252,${0.65 * masterAlpha})`, 9],
              [R * 0.74 * pulse, rgba(accentRgb, 0.7 * masterAlpha), 14],
            ];
            for (const [rad, col, lw] of bands) {
              ctx.strokeStyle = col;
              ctx.lineWidth = lw;
              ctx.beginPath();
              ctx.arc(centerX, centerY, rad, 0, Math.PI * 2);
              ctx.stroke();
            }
          } else if (vfx === 'smash') {
            const cp = Math.min(1, dtI / 0.22);
            for (const ray of crackRays) {
              const maxIdx = Math.max(1, Math.floor(ray.length * cp));
              ctx.strokeStyle = rgba(accentRgb, 0.8 * masterAlpha);
              ctx.lineWidth = 6;
              ctx.beginPath();
              ctx.moveTo(centerX, centerY);
              for (let i = 1; i < maxIdx; i++) ctx.lineTo(centerX + ray[i].dx, centerY + ray[i].dy);
              ctx.stroke();
              ctx.strokeStyle = `rgba(255,255,255,${0.85 * masterAlpha})`;
              ctx.lineWidth = 1.6;
              ctx.stroke();
            }
          } else if (vfx === 'mystic') {
            // Authentic MCU Kamar-Taj Sling-Ring Portal spraying tangent sparks!
            const ease = 1 - Math.pow(1 - Math.min(1, dtI / 0.28), 3);
            const portalR = R * 1.02 * ease;
            drawSacredRing(portalR, dtI * 0.55, 4, rgba(accentRgb, 0.9), 2.5, masterAlpha);
            drawSacredRing(portalR * 0.72, -dtI * 0.85, 3, rgba(secondaryRgb, 0.85), 2, masterAlpha);

            // Emit tangent sparks spinning off the fiery portal rim!
            if (dtI < 2.5) {
              for (let s = 0; s < 3; s++) {
                const a = Math.random() * Math.PI * 2;
                const tangent = a + Math.PI * 0.5;
                const spd = 240 + Math.random() * 340;
                particles.push({
                  x: centerX + Math.cos(a) * portalR,
                  y: centerY + Math.sin(a) * portalR,
                  vx: Math.cos(tangent) * spd + Math.cos(a) * 60,
                  vy: Math.sin(tangent) * spd + Math.sin(a) * 60,
                  size: 2.2 + Math.random() * 3,
                  life: 0,
                  maxLife: 0.35 + Math.random() * 0.45,
                  color: s === 0 ? '#ffffff' : signature.accentColor,
                  shape: 'streak',
                  rot: 0,
                  vrot: 0,
                  gravity: 160,
                  drag: 0.96,
                });
              }
            }
          } else if (vfx === 'web') {
            const maxLen = Math.hypot(w, h) * 0.65;
            ctx.strokeStyle = `rgba(248,250,252,${0.82 * masterAlpha})`;
            ctx.lineWidth = 2;
            webAngles.forEach((angle, idx) => {
              const lp = Math.max(0, Math.min(1, (dtI - idx * 0.015) / 0.18));
              if (lp <= 0) return;
              const len = maxLen * (1 - Math.pow(1 - lp, 3));
              ctx.beginPath();
              ctx.moveTo(centerX, centerY);
              ctx.lineTo(centerX + Math.cos(angle) * len, centerY + Math.sin(angle) * len);
              ctx.stroke();
            });
            [0.2, 0.38, 0.58, 0.8, 1.02].forEach((ratio, rIdx) => {
              const rp = Math.max(0, Math.min(1, (dtI - 0.12 - rIdx * 0.07) / 0.2));
              if (rp <= 0) return;
              const rad = R * 1.25 * ratio;
              ctx.strokeStyle = `rgba(255,255,255,${0.58 * rp * masterAlpha})`;
              ctx.lineWidth = 1.4;
              ctx.beginPath();
              webAngles.forEach((a, i) => {
                const nextA = webAngles[(i + 1) % webAngles.length];
                const mx = centerX + Math.cos((a + nextA) * 0.5) * rad * 0.88;
                const my = centerY + Math.sin((a + nextA) * 0.5) * rad * 0.88;
                ctx.moveTo(centerX + Math.cos(a) * rad, centerY + Math.sin(a) * rad);
                ctx.quadraticCurveTo(mx, my, centerX + Math.cos(nextA) * rad, centerY + Math.sin(nextA) * rad);
              });
              ctx.stroke();
            });
          } else if (vfx === 'vibranium') {
            const pulseR = R * (0.85 + 0.1 * Math.sin(dtI * 6));
            ctx.strokeStyle = rgba(accentRgb, 0.7 * masterAlpha);
            ctx.lineWidth = 4;
            ctx.beginPath();
            ctx.arc(centerX, centerY, pulseR, 0, Math.PI * 2);
            ctx.stroke();
          } else if (vfx === 'infinity') {
            const cols: [number, number, number][] = [
              [59, 130, 246], [250, 204, 21], [239, 68, 68],
              [168, 85, 247], [16, 185, 129], [249, 115, 22],
            ];
            const orbitR = R * (0.98 + Math.sin(dtI * 3) * 0.06);
            cols.forEach((rgb, i) => {
              const a = dtI * 1.9 + (i / 6) * Math.PI * 2;
              const sx = centerX + Math.cos(a) * orbitR;
              const sy = centerY + Math.sin(a) * orbitR;
              ctx.strokeStyle = rgba(rgb, 0.55 * masterAlpha);
              ctx.lineWidth = 4;
              ctx.beginPath();
              ctx.arc(centerX, centerY, orbitR, a - 0.7, a);
              ctx.stroke();
              const g = ctx.createRadialGradient(sx, sy, 2, sx, sy, 32);
              g.addColorStop(0, `rgba(255,255,255,${masterAlpha})`);
              g.addColorStop(0.35, rgba(rgb, 0.95 * masterAlpha));
              g.addColorStop(1, 'rgba(0,0,0,0)');
              ctx.fillStyle = g;
              ctx.beginPath();
              ctx.arc(sx, sy, 32, 0, Math.PI * 2);
              ctx.fill();
            });
          } else if (vfx === 'doom') {
            if (dtI - lastBoltRefresh > 0.085 || lastBoltRefresh < 0) {
              refreshBolts();
              lastBoltRefresh = dtI;
            }
            const ease = 1 - Math.pow(1 - Math.min(1, dtI / 0.25), 3);
            drawSacredRing(R * 1.12 * ease, dtI * 0.4, 8, rgba(accentRgb, 0.9), 2.8, masterAlpha);
            drawSacredRing(R * 0.76 * ease, -dtI * 0.7, 4, rgba(secondaryRgb, 0.8), 2, masterAlpha);
            for (const seg of activeBolts) {
              ctx.strokeStyle = rgba(accentRgb, 0.5 * masterAlpha);
              ctx.lineWidth = seg.width * 3.8;
              ctx.lineCap = 'round';
              ctx.beginPath();
              ctx.moveTo(seg.x1, seg.y1);
              ctx.lineTo(seg.x2, seg.y2);
              ctx.stroke();
              ctx.strokeStyle = `rgba(209,250,229,${0.95 * masterAlpha})`;
              ctx.lineWidth = Math.max(1.2, seg.width);
              ctx.beginPath();
              ctx.moveTo(seg.x1, seg.y1);
              ctx.lineTo(seg.x2, seg.y2);
              ctx.stroke();
            }
          } else if (vfx === 'god_doom') {
            // Battleworld Sovereign White-Gold Pillar + Floating Shattered Reality Shards
            const pillarW = R * (0.85 + 0.08 * Math.sin(dtI * 4));
            const pg = ctx.createLinearGradient(centerX - pillarW, 0, centerX + pillarW, 0);
            pg.addColorStop(0, 'rgba(0,0,0,0)');
            pg.addColorStop(0.3, `rgba(255,255,255,${0.22 * masterAlpha})`);
            pg.addColorStop(0.5, `rgba(254,249,195,${0.55 * masterAlpha})`);
            pg.addColorStop(0.7, `rgba(255,255,255,${0.22 * masterAlpha})`);
            pg.addColorStop(1, 'rgba(0,0,0,0)');
            ctx.fillStyle = pg;
            ctx.fillRect(centerX - pillarW, 0, pillarW * 2, h);

            // Shattered Reality Cracks
            const cp = Math.min(1, dtI / 0.28);
            for (const ray of crackRays) {
              const maxIdx = Math.max(1, Math.floor(ray.length * cp));
              ctx.strokeStyle = `rgba(254,240,138,${0.55 * masterAlpha})`;
              ctx.lineWidth = 4.5;
              ctx.beginPath();
              ctx.moveTo(centerX, centerY);
              for (let i = 1; i < maxIdx; i++) ctx.lineTo(centerX + ray[i].dx, centerY + ray[i].dy);
              ctx.stroke();
              ctx.strokeStyle = `rgba(255,255,255,${0.95 * masterAlpha})`;
              ctx.lineWidth = 1.6;
              ctx.stroke();
            }

            // 3D-looking Floating Multiverse Glass Shards with Specular Rim
            for (const sh of realityShards) {
              const r = R * sh.dist + dtI * sh.drift;
              const sx = centerX + Math.cos(sh.angle) * r;
              const sy = centerY + Math.sin(sh.angle) * r - dtI * 22;
              ctx.save();
              ctx.translate(sx, sy);
              ctx.rotate(sh.phase + dtI * sh.spin);
              ctx.fillStyle = `rgba(255,255,255,${0.14 * masterAlpha})`;
              ctx.strokeStyle = `rgba(254,240,138,${0.75 * masterAlpha})`;
              ctx.lineWidth = 1.5;
              ctx.beginPath();
              ctx.moveTo(0, -sh.size * 0.7);
              ctx.lineTo(sh.size * 0.55, sh.size * 0.25);
              ctx.lineTo(-sh.size * 0.45, sh.size * 0.55);
              ctx.closePath();
              ctx.fill();
              ctx.stroke();
              ctx.restore();
            }

            drawSacredRing(R * 1.15, dtI * 0.22, 6, `rgba(255,255,255,${0.7})`, 2, masterAlpha);
            drawSacredRing(R * 0.85, -dtI * 0.36, 8, `rgba(254,240,138,${0.65})`, 1.5, masterAlpha);
          }

          // Continuous ambient background embers
          if (dtI < 2.6 && Math.random() < 0.7) {
            const a = Math.random() * Math.PI * 2;
            const d = R * (0.3 + Math.random() * 0.85);
            particles.push({
              x: centerX + Math.cos(a) * d,
              y: centerY + Math.sin(a) * d,
              vx: (Math.random() - 0.5) * 50,
              vy: -(45 + Math.random() * 95),
              size: 1.8 + Math.random() * 3.8,
              life: 0,
              maxLife: 0.9 + Math.random() * 1.1,
              color: Math.random() < 0.35 ? '#ffffff' : signature.accentColor,
              shape: 'ember',
              rot: 0,
              vrot: 0,
              gravity: 0,
              drag: 0.99,
            });
          }
        }
      }

      // ── Update & Draw All Active Physics Particles ────────────────
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.life += dt;
        if (p.life >= p.maxLife) {
          particles.splice(i, 1);
          continue;
        }
        p.vy += p.gravity * dt;
        p.vx *= Math.pow(p.drag, dt * 60);
        p.vy *= Math.pow(p.drag, dt * 60);
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.rot += p.vrot * dt;

        const lr = 1 - p.life / p.maxLife;
        const pRgb = hexToRgb(p.color);
        const alpha = lr * masterAlpha;

        if (p.shape === 'streak' || p.shape === 'spark') {
          ctx.strokeStyle = rgba(pRgb, alpha);
          ctx.lineWidth = Math.max(1.2, p.size * 0.55);
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(p.x - p.vx * 0.045, p.y - p.vy * 0.045);
          ctx.stroke();
        } else if (p.shape === 'shard') {
          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rot);
          ctx.fillStyle = rgba(pRgb, alpha * 0.92);
          ctx.beginPath();
          ctx.moveTo(0, -p.size);
          ctx.lineTo(p.size * 0.65, p.size * 0.25);
          ctx.lineTo(-p.size * 0.5, p.size * 0.8);
          ctx.closePath();
          ctx.fill();
          ctx.restore();
        } else {
          const g = ctx.createRadialGradient(p.x, p.y, 0.5, p.x, p.y, p.size * 3.2);
          g.addColorStop(0, `rgba(255,255,255,${alpha})`);
          g.addColorStop(0.4, rgba(pRgb, alpha * 0.85));
          g.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size * 3.2, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      ctx.restore();
      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, [signature, layer]);

  return (
    <canvas
      ref={canvasRef}
      className={`absolute inset-0 w-full h-full pointer-events-none ${layer === 'front' ? 'z-40' : 'z-10'}`}
    />
  );
};
