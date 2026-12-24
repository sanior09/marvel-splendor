// ============================================================
//  PortraitBoard.tsx — No-Scroll Mobile Portrait Game Board
// ============================================================

import React, { useState, useEffect, useRef } from 'react';
import type {
  GameState,
  GameAction,
  CrystalColor,
  CardTier,
  Player,
  Card,
} from '@shared/types/game.types';
import { ALL_CRYSTAL_COLORS, BANK_STONE_COLORS } from '@shared/types/game.types';
import { computeAffordability } from './CardSlot';
import { ActionModal } from './ActionModal';
import { GameOver } from './GameOver';
import { HeroModal } from './HeroModal';
import { HeroRecruitVFX } from './HeroRecruitVFX';
import { TutorialModal } from './TutorialModal';
import { HeroVFXTestModal } from './HeroVFXTestModal';
import { FinalRoundModal } from './FinalRoundModal';
import { soundManager } from '../utils/soundManager';
import { getMarvelMap } from '../data/marvelMaps';
import { getHeroSignature, playHeroSignatureSound, type HeroSignature } from '../data/heroSignatures';
import type { UserProfile } from '../hooks/useAuth';

interface PortraitBoardProps {
  state: GameState;
  myPlayerId: string;
  onSendAction: (action: GameAction) => void;
  onLeave: () => void;
  error: string | null;
  onClearError: () => void;
  gameOverData?: { winners: string[]; xpData?: Record<string, any> } | null;
  userProfile?: UserProfile | null;
  refreshProfile?: () => void;
}

const GAUNTLET_5_BONUS_STONES: CrystalColor[] = [
  'topaz',
  'sapphire',
  'obsidian',
  'amethyst',
  'ruby',
];

const STONE_META: Record<CrystalColor, { bg: string; ring: string; label: string }> = {
  ruby: { bg: 'bg-red-500/25 border-red-400/70', ring: 'ring-red-400', label: 'แดง' },
  sapphire: { bg: 'bg-blue-500/25 border-blue-400/70', ring: 'ring-blue-400', label: 'ฟ้า' },
  obsidian: { bg: 'bg-orange-500/25 border-orange-400/70', ring: 'ring-orange-400', label: 'ส้ม' },
  topaz: { bg: 'bg-yellow-400/25 border-yellow-300/70', ring: 'ring-yellow-300', label: 'เหลือง' },
  amethyst: { bg: 'bg-purple-500/25 border-purple-400/70', ring: 'ring-purple-400', label: 'ม่วง' },
  emerald: { bg: 'bg-emerald-500/25 border-emerald-400/70', ring: 'ring-emerald-400', label: 'เขียว' },
  gold: { bg: 'bg-amber-300/25 border-amber-200/80', ring: 'ring-amber-200', label: 'ชิลด์' },
};

const TIER_META: Record<CardTier, { roman: string; border: string; tabBg: string; text: string }> = {
  3: {
    roman: 'III',
    border: 'border-amber-400/70',
    tabBg: 'from-amber-900/90 to-yellow-950/90 border-amber-400/70',
    text: 'text-amber-300',
  },
  2: {
    roman: 'II',
    border: 'border-purple-400/60',
    tabBg: 'from-purple-900/90 to-indigo-950/90 border-purple-400/60',
    text: 'text-purple-200',
  },
  1: {
    roman: 'I',
    border: 'border-slate-400/50',
    tabBg: 'from-slate-800/90 to-slate-950/90 border-slate-400/50',
    text: 'text-slate-200',
  },
};

export const PortraitBoard: React.FC<PortraitBoardProps> = ({
  state,
  myPlayerId,
  onSendAction,
  onLeave,
  error,
  onClearError,
  gameOverData,
  userProfile,
  refreshProfile,
}) => {
  const { board, players, currentPlayerIndex, phase } = state;
  const currentPlayer = players[currentPlayerIndex];
  const myPlayer = players.find((p) => p.id === myPlayerId);
  const isMyTurn = currentPlayer?.id === myPlayerId;

  // Modals & UI state
  const [selectedCard, setSelectedCard] = useState<{ card: Card; isReserved: boolean } | null>(null);
  const [selectedDeckTier, setSelectedDeckTier] = useState<CardTier | null>(null);
  const [heroModalPlayer, setHeroModalPlayer] = useState<Player | null>(null);
  const [heroModalColor, setHeroModalColor] = useState<CrystalColor | 'all'>('all');
  const [showTutorial, setShowTutorial] = useState(false);
  const [showVFXLab, setShowVFXLab] = useState(false);
  const [showFinalRoundModal, setShowFinalRoundModal] = useState(false);
  const [selectedGems, setSelectedGems] = useState<CrystalColor[]>([]);

  const [recruitVFXData, setRecruitVFXData] = useState<{
    signature: HeroSignature;
    card: Card;
    playerName: string;
    isMyPlayer: boolean;
  } | null>(null);

  const lastLocallyBoughtCardIdRef = useRef<string | null>(null);
  const prevWinTriggeredByRef = useRef<string | null>(state.winTriggeredBy);
  const prevIsMyTurnRef = useRef<boolean>(isMyTurn);
  const prevStateRef = useRef<GameState>(state);

  // Clear pending gem picks when turn changes
  useEffect(() => {
    if (!isMyTurn) setSelectedGems([]);
  }, [isMyTurn]);

  // Final round modal trigger
  useEffect(() => {
    if (state.winTriggeredBy !== null && prevWinTriggeredByRef.current === null) {
      setShowFinalRoundModal(true);
      soundManager.playFinalRoundAlert();
    }
    prevWinTriggeredByRef.current = state.winTriggeredBy;
  }, [state.winTriggeredBy]);

  // Turn alert SFX
  useEffect(() => {
    if (isMyTurn && !prevIsMyTurnRef.current) {
      soundManager.playTurnAlert();
    }
    prevIsMyTurnRef.current = isMyTurn;
  }, [isMyTurn]);

  // Signature VFX on newly acquired card
  useEffect(() => {
    const prevState = prevStateRef.current;
    if (prevState && prevState !== state) {
      for (const currP of state.players) {
        const prevP = prevState.players.find((p) => p.id === currP.id);
        if (prevP && currP.ownedCards.length > prevP.ownedCards.length) {
          const newlyAcquired = currP.ownedCards[currP.ownedCards.length - 1];
          if (newlyAcquired) {
            const isMe = currP.id === myPlayerId;
            if (isMe && lastLocallyBoughtCardIdRef.current === newlyAcquired.id) {
              lastLocallyBoughtCardIdRef.current = null;
            } else {
              const signature = getHeroSignature(newlyAcquired.name);
              if (signature && isMe) {
                setRecruitVFXData({
                  signature,
                  card: newlyAcquired,
                  playerName: currP.name,
                  isMyPlayer: true,
                });
                playHeroSignatureSound(signature);
              }
            }
          }
        }
      }
      prevStateRef.current = state;
    }
  }, [state, myPlayerId]);

  if (!myPlayer || !currentPlayer) return null;

  const activeMap = getMarvelMap(state.mapId);
  const avengersHolder = players.find((p) => p.id === board.avengersAssembleHolder);
  const myTotalGems =
    ALL_CRYSTAL_COLORS.reduce((sum, c) => sum + (myPlayer.crystals[c] ?? 0), 0) +
    (myPlayer.crystals.gold ?? 0);

  // ── Actions ────────────────────────────────────────────────
  const handleBuyCard = (cardId: string) => {
    const allKnown = [
      ...board.tier1,
      ...board.tier2,
      ...board.tier3,
      ...(myPlayer.reservedCards ?? []),
    ];
    const card = allKnown.find((c) => c?.id === cardId);
    if (card) {
      lastLocallyBoughtCardIdRef.current = cardId;
      const sig = getHeroSignature(card.name);
      if (sig) {
        setRecruitVFXData({ signature: sig, card, playerName: myPlayer.name, isMyPlayer: true });
        playHeroSignatureSound(sig);
      } else {
        soundManager.playCardBuy(card.tier);
      }
    }
    setSelectedCard(null);
    onSendAction({ type: 'BUY_CARD', cardId });
  };

  const handleReserveCard = (cardId: string) => {
    soundManager.playButtonClick();
    setSelectedCard(null);
    onSendAction({ type: 'RESERVE_CARD', cardId });
  };

  const handleReserveFromDeck = (tier: CardTier) => {
    soundManager.playButtonClick();
    setSelectedDeckTier(null);
    onSendAction({ type: 'RESERVE_CARD', cardId: null, deckTier: tier });
  };

  const handleDropGems = (toDrop: Partial<Record<CrystalColor, number>>) => {
    soundManager.playButtonClick();
    onSendAction({ type: 'DROP_GEMS', toDrop: toDrop as any });
  };

  // Smart mobile gem picker:
  // - Tap 3 distinct gems → auto-take 3
  // - Double-tap same gem when bank[color] >= 4 → auto-take 2
  const handleGemTap = (color: CrystalColor) => {
    if (!isMyTurn || color === 'gold' || !BANK_STONE_COLORS.includes(color)) return;
    const countInBank = board.crystalBank[color] ?? 0;
    if (countInBank <= 0) return;

    if (selectedGems.length === 1 && selectedGems[0] === color) {
      if (countInBank >= 4) {
        soundManager.playGemCollect();
        onSendAction({ type: 'TAKE_2_GEMS', color });
        setSelectedGems([]);
      } else {
        soundManager.playGemDeselect();
        setSelectedGems([]);
      }
      return;
    }

    if (selectedGems.includes(color)) {
      soundManager.playGemDeselect();
      setSelectedGems((prev) => prev.filter((c) => c !== color));
      return;
    }

    soundManager.playGemClick(color);
    const next = [...selectedGems, color];
    if (next.length === 3) {
      soundManager.playGemCollect();
      onSendAction({
        type: 'TAKE_3_GEMS',
        colors: next as [CrystalColor, CrystalColor, CrystalColor],
      });
      setSelectedGems([]);
    } else {
      setSelectedGems(next);
    }
  };

  // ── Tier Row Renderer (narrow deck tab + 4 equal cards) ────
  const renderTierRow = (slots: (Card | null)[], deckCount: number, tier: CardTier) => {
    const meta = TIER_META[tier];
    const canBlindReserve = isMyTurn && deckCount > 0 && myPlayer.reservedCards.length < 3;

    return (
      <div
        key={`portrait-tier-${tier}`}
        className="flex-1 min-h-0 grid grid-cols-[34px_repeat(4,minmax(0,1fr))] gap-1"
      >
        {/* Narrow vertical Deck Tab */}
        <button
          type="button"
          onClick={() => canBlindReserve && setSelectedDeckTier(tier)}
          className={`h-full rounded-lg border bg-gradient-to-b ${meta.tabBg} flex flex-col items-center justify-center gap-0.5 shadow-md active:scale-95 transition-transform ${
            canBlindReserve ? 'cursor-pointer' : 'opacity-75 cursor-default'
          }`}
          title={`กองระดับ ${meta.roman} (เหลือ ${deckCount} ใบ)`}
        >
          <span className={`text-[11px] font-black leading-none ${meta.text}`}>{meta.roman}</span>
          <span className="w-4 h-[1px] bg-white/25 my-0.5" />
          <span className="text-[10px] font-num font-bold text-white leading-none">{deckCount}</span>
        </button>

        {/* 4 Card Slots */}
        {slots.map((card, i) => {
          if (!card) {
            return (
              <div
                key={`empty-p-${tier}-${i}`}
                className="h-full rounded-lg border border-dashed border-white/15 bg-black/35 flex items-center justify-center text-[9px] text-white/30"
              >
                ว่าง
              </div>
            );
          }

          const { canAfford } = computeAffordability(card, myPlayer);
          const costEntries = ALL_CRYSTAL_COLORS.filter((c) => (card.cost[c] ?? 0) > 0);
          const highlightBuy = isMyTurn && canAfford;

          return (
            <button
              key={card.id}
              type="button"
              onClick={() => {
                soundManager.playButtonClick();
                setSelectedCard({ card, isReserved: false });
              }}
              className={`relative h-full w-full rounded-lg border overflow-hidden text-left flex flex-col justify-between bg-slate-950 active:scale-[0.97] transition-transform ${
                highlightBuy
                  ? 'border-emerald-400 ring-1 ring-emerald-400/90 shadow-[0_0_10px_rgba(52,211,153,0.5)]'
                  : meta.border
              }`}
            >
              {/* Fallback Tier + Bonus Stone Gradient Background */}
              <div
                className={`absolute inset-0 pointer-events-none opacity-45 ${STONE_META[card.bonusColor].bg}`}
              />
              {/* Real Character Portrait Image (same path as CardSlot) */}
              <img
                src={`/images/cards/${card.id}.jpg`}
                alt={card.name}
                className="absolute inset-0 w-full h-full object-cover object-top z-0"
                loading="lazy"
                onError={(e) => {
                  e.currentTarget.style.display = 'none';
                }}
              />
              {/* Readability gradient overlay */}
              <div
                className="absolute inset-0 pointer-events-none z-0"
                style={{
                  background:
                    'linear-gradient(180deg, rgba(0,0,0,0.68) 0%, rgba(0,0,0,0.08) 42%, rgba(0,0,0,0.84) 100%)',
                }}
              />

              {/* Top row: Victory Points + Bonus Stone */}
              <div className="relative z-10 flex items-start justify-between p-1">
                <span
                  className={`font-num font-black text-[15px] leading-none drop-shadow-[0_1px_2px_rgba(0,0,0,0.95)] ${
                    card.points > 0 ? 'text-yellow-300' : 'text-white/25'
                  }`}
                >
                  {card.points > 0 ? card.points : '0'}
                </span>

                <div className="flex flex-col items-end gap-0.5">
                  <div className="w-4 h-4 rounded-full bg-black/75 border border-white/40 flex items-center justify-center shadow">
                    <img
                      src={`/images/tokens/${card.bonusColor}.png`}
                      alt={card.bonusColor}
                      className="w-3.5 h-3.5 object-contain"
                    />
                  </div>
                  {(card.avengersCount ?? (card.avengersSymbol ? 1 : 0)) > 0 && (
                    <span className="bg-red-600/95 border border-yellow-300 text-yellow-200 text-[8px] font-black leading-none px-1 py-0.5 rounded-full">
                      A
                      {(card.avengersCount ?? 1) > 1 ? `×${card.avengersCount}` : ''}
                    </span>
                  )}
                </div>
              </div>

              {/* Center: Hero Name (aligned near bottom so artwork face stays visible) */}
              <div className="relative z-10 px-1 mt-auto mb-0.5 text-center">
                <div className="text-[8px] font-bold text-white/95 leading-tight truncate drop-shadow-[0_1px_2px_rgba(0,0,0,1)]">
                  {card.name}
                </div>
              </div>

              {/* Bottom row: Compact Cost Dots */}
              <div className="relative z-10 flex flex-wrap gap-0.5 p-1 items-end">
                {costEntries.map((c) => {
                  const costVal = card.cost[c] ?? 0;
                  const metaC = STONE_META[c];
                  return (
                    <span
                      key={c}
                      className={`inline-flex items-center gap-0.5 px-1 py-[1px] rounded-full border bg-black/80 text-[9px] font-num font-black text-white leading-none ${metaC.bg}`}
                    >
                      <img
                        src={`/images/tokens/${c}.png`}
                        alt={c}
                        className="w-2.5 h-2.5 object-contain"
                      />
                      <span>{costVal}</span>
                    </span>
                  );
                })}
              </div>
            </button>
          );
        })}
      </div>
    );
  };

  return (
    <div
      className="h-full w-full relative flex flex-col overflow-hidden select-none bg-[#070913] text-white"
      style={{ background: activeMap.bgStyle }}
    >
      {/* Background image + scrim */}
      {activeMap.imageUrl && (
        <div className="absolute inset-0 pointer-events-none z-0 overflow-hidden">
          <img
            src={activeMap.imageUrl}
            alt={activeMap.name}
            className="w-full h-full object-cover object-center opacity-70"
            loading="eager"
          />
        </div>
      )}
      <div
        className="absolute inset-0 pointer-events-none z-0"
        style={{
          background:
            'radial-gradient(ellipse at 50% 45%, rgba(7,10,20,0.68) 0%, rgba(3,5,12,0.88) 100%)',
        }}
      />

      {/* 1. TOP: Player Pills Strip (Option 1) + tiny controls */}
      <header className="relative z-10 px-1.5 pt-1.5 pb-1 flex items-center gap-1 flex-shrink-0 bg-black/75 border-b border-white/10 backdrop-blur-md">
        <div
          className={`flex-1 min-w-0 grid gap-1 ${
            players.length <= 2
              ? 'grid-cols-2'
              : players.length === 3
              ? 'grid-cols-3'
              : 'grid-cols-4'
          }`}
        >
          {players.map((p, idx) => {
            const isTurn = idx === currentPlayerIndex;
            const isMe = p.id === myPlayerId;
            const pGems =
              ALL_CRYSTAL_COLORS.reduce((s, c) => s + (p.crystals[c] ?? 0), 0) +
              (p.crystals.gold ?? 0);

            return (
              <button
                key={p.id}
                type="button"
                onClick={() => {
                  soundManager.playModalOpen();
                  setHeroModalColor('all');
                  setHeroModalPlayer(p);
                }}
                className={`min-w-0 px-1.5 py-1 rounded-lg border flex items-center gap-1 transition-all active:scale-95 ${
                  isTurn
                    ? 'bg-amber-500/25 border-yellow-300 shadow-[0_0_8px_rgba(250,204,21,0.45)]'
                    : isMe
                    ? 'bg-sky-500/15 border-sky-400/60'
                    : 'bg-black/60 border-white/15'
                }`}
              >
                <div
                  className={`w-5 h-5 rounded-full flex-shrink-0 flex items-center justify-center text-[10px] font-black border overflow-hidden ${
                    isTurn ? 'border-yellow-300 bg-yellow-400 text-black' : 'border-white/30 bg-slate-800 text-white'
                  }`}
                >
                  {p.avatarUrl && (p.avatarUrl.startsWith('/') || p.avatarUrl.startsWith('http')) ? (
                    <img src={p.avatarUrl} alt={p.name} className="w-full h-full object-cover" />
                  ) : (
                    <span>{(p.name || '?').slice(0, 1).toUpperCase()}</span>
                  )}
                </div>
                <div className="min-w-0 flex-1 text-left leading-tight">
                  <div className="text-[10px] font-bold truncate text-white leading-[1.35]">
                    {isMe ? 'ฉัน' : p.name}
                  </div>
                  <div className="flex items-center gap-1 text-[9px] font-num leading-tight">
                    <span className="font-black text-yellow-300">{p.score}P</span>
                    <span className="text-white/55">💎{pGems}</span>
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => {
            soundManager.playModalOpen();
            setShowVFXLab(true);
          }}
          className="w-8 h-8 flex-shrink-0 rounded-lg bg-purple-500/20 border border-purple-400/50 flex items-center justify-center text-xs text-purple-200 active:scale-95"
          title="ดูเอฟเฟกต์การ์ด"
          aria-label="ดูเอฟเฟกต์การ์ด"
        >
          🎬
        </button>
        <button
          type="button"
          onClick={() => {
            soundManager.playModalOpen();
            setShowTutorial(true);
          }}
          className="w-8 h-8 flex-shrink-0 rounded-lg bg-white/10 border border-white/15 flex items-center justify-center text-xs font-bold text-yellow-300 active:scale-95"
          title="วิธีเล่น"
          aria-label="วิธีเล่น"
        >
          ?
        </button>
        <button
          type="button"
          onClick={() => {
            soundManager.playButtonClick();
            onLeave();
          }}
          className="w-8 h-8 flex-shrink-0 rounded-lg bg-red-500/20 border border-red-400/40 flex items-center justify-center text-xs font-bold text-red-200 active:scale-95"
          title="ออกจากห้อง"
          aria-label="ออกจากห้อง"
        >
          ✕
        </button>
      </header>

      {/* Error banner */}
      {error && (
        <div className="relative z-20 bg-red-500/90 text-white px-2.5 py-1 text-[10px] font-semibold flex items-center justify-between flex-shrink-0">
          <span className="truncate">⚠️ {error}</span>
          <button type="button" onClick={onClearError} className="ml-2 font-bold">
            ✕
          </button>
        </div>
      )}

      {/* 2. GEM BANK (Compact 6-column single row) */}
      <section className="relative z-10 px-1.5 py-1.5 bg-black/60 border-b border-white/10 flex-shrink-0">
        <div className="grid grid-cols-6 gap-1">
          {[...BANK_STONE_COLORS, 'gold' as CrystalColor].map((color) => {
            const count = board.crystalBank[color] ?? 0;
            const isGold = color === 'gold';
            const isPicked = selectedGems.includes(color);
            const meta = STONE_META[color];
            const disabled = !isMyTurn || isGold || count <= 0;

            return (
              <button
                key={color}
                type="button"
                disabled={disabled && !isPicked}
                onClick={() => handleGemTap(color)}
                className={`relative rounded-xl border py-1 flex flex-col items-center justify-center gap-0.5 transition-all active:scale-95 ${
                  isPicked
                    ? `bg-white/20 ring-2 ${meta.ring} border-white`
                    : `${meta.bg} ${disabled ? 'opacity-50' : ''}`
                }`}
              >
                <div className="relative w-7 h-7 flex items-center justify-center">
                  <img
                    src={`/images/tokens/${color}.png`}
                    alt={color}
                    className="w-full h-full object-contain drop-shadow"
                  />
                  <span className="absolute -bottom-0.5 -right-1 min-w-[16px] h-[16px] px-0.5 rounded-full bg-black/90 border border-white/50 text-[10px] font-num font-black text-white flex items-center justify-center leading-none">
                    {count}
                  </span>
                </div>
                {isPicked && (
                  <span className="absolute -top-1 -left-1 w-3.5 h-3.5 rounded-full bg-emerald-400 text-black text-[9px] font-black flex items-center justify-center">
                    ✓
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Inline floating hint bar only when picking gems */}
        {selectedGems.length > 0 && (
          <div className="mt-1 px-2 py-0.5 rounded-lg bg-emerald-500/20 border border-emerald-400/50 flex items-center justify-between text-[10px]">
            <span className="text-emerald-200 font-semibold truncate">
              {selectedGems.length === 1
                ? (board.crystalBank[selectedGems[0]] ?? 0) >= 4
                  ? `แตะ${STONE_META[selectedGems[0]].label}ซ้ำหยิบ 2 หรือเลือกอีก 2 สี`
                  : `เลือกอีก 2 สีต่างกัน`
                : `เลือกอีก ${3 - selectedGems.length} สี`}
            </span>
            <button
              type="button"
              onClick={() => {
                soundManager.playButtonClick();
                setSelectedGems([]);
              }}
              className="px-2.5 py-1 rounded-md bg-white/10 text-white font-bold ml-2 shrink-0 active:scale-95"
            >
              ยกเลิก
            </button>
          </div>
        )}
      </section>

      {/* 3. SPECIAL TILES & LOCATIONS (compact single horizontal strip) */}
      <section className="relative z-10 px-1.5 py-1 bg-black/45 border-b border-white/10 flex-shrink-0">
        <div className="flex items-center gap-1 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {/* Gauntlet */}
          <div className="flex-shrink-0 h-11 px-2 rounded-lg bg-gradient-to-br from-amber-700/80 to-amber-950/90 border border-yellow-300/70 flex flex-col justify-between py-1">
            <div className="flex items-center gap-1 text-[9px] font-black text-yellow-200 leading-none">
              <span>🧤</span>
              <span className="font-num">{state.targetScore ?? 16}P</span>
            </div>
            <div className="flex items-center gap-0.5">
              {GAUNTLET_5_BONUS_STONES.map((c) => {
                const ok = (myPlayer.bonuses[c] ?? 0) > 0;
                return (
                  <img
                    key={c}
                    src={`/images/tokens/${c}.png`}
                    alt={c}
                    className={`w-3 h-3 object-contain ${ok ? 'ring-1 ring-yellow-300 rounded-full' : 'opacity-30 grayscale'}`}
                  />
                );
              })}
              <span className="w-[1px] h-2.5 bg-white/30 mx-0.5" />
              <img
                src="/images/tokens/emerald.png"
                alt="emerald"
                className={`w-3 h-3 object-contain ${(myPlayer.crystals.emerald ?? 0) > 0 ? 'ring-1 ring-emerald-300 rounded-full' : 'opacity-30 grayscale'}`}
              />
            </div>
          </div>

          {/* Time Stone */}
          <div className="flex-shrink-0 h-11 px-2 rounded-lg bg-emerald-950/85 border border-emerald-400/60 flex items-center gap-1">
            <img src="/images/tokens/emerald.png" alt="Time" className="w-5 h-5 object-contain" />
            <div className="leading-none">
              <div className="text-[8.5px] font-bold text-emerald-300">Time</div>
              <div className="text-[10px] font-num font-black text-white">
                x{board.timeStoneCount ?? (board.timeStoneAvailable ? 1 : 0)}
              </div>
            </div>
          </div>

          {/* Avengers */}
          <div className="flex-shrink-0 h-11 px-2 rounded-lg bg-red-900/75 border border-red-400/60 flex items-center gap-1">
            <span className="w-4 h-4 rounded-full bg-red-600 border border-yellow-300 text-yellow-300 text-[9px] font-black flex items-center justify-center">
              A
            </span>
            <div className="leading-none">
              <div className="text-[9px] font-black text-yellow-300">+3P</div>
              <div className="text-[8px] text-white/75 truncate max-w-[46px]">
                {avengersHolder ? avengersHolder.name : 'ว่าง'}
              </div>
            </div>
          </div>

          {/* Marvel Locations */}
          {board.availableGuardians.map((g) => {
            const reqs = Object.entries(g.requirement).filter(([, v]) => (v ?? 0) > 0);
            const eligible = reqs.every(
              ([c, v]) => (myPlayer.bonuses[c as CrystalColor] ?? 0) >= (v ?? 0),
            );
            return (
              <div
                key={g.id}
                className={`relative overflow-hidden flex-shrink-0 h-11 px-2 rounded-lg border flex flex-col justify-between py-1 ${
                  eligible
                    ? 'bg-emerald-900/80 border-emerald-300 ring-1 ring-emerald-300'
                    : 'bg-slate-900/85 border-white/20'
                }`}
              >
                <img
                  src={`/images/locations/${g.id}.jpg`}
                  alt={g.name}
                  className="absolute inset-0 w-full h-full object-cover z-0"
                  onError={(e) => {
                    e.currentTarget.style.display = 'none';
                  }}
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/55 to-black/75 z-0 pointer-events-none" />
                <div className="relative z-10 flex items-center justify-between gap-1.5 leading-none">
                  <span className="text-[9px] font-bold text-white whitespace-nowrap drop-shadow">
                    {g.name}
                  </span>
                  <span className="text-[9px] font-num font-black text-yellow-300 drop-shadow">+3</span>
                </div>
                <div className="relative z-10 flex items-center gap-1">
                  {reqs.map(([c, v]) => (
                    <span
                      key={c}
                      className="inline-flex items-center gap-0.5 text-[8.5px] font-num font-bold text-white leading-none"
                    >
                      <img src={`/images/tokens/${c}.png`} alt={c} className="w-2.5 h-2.5 object-contain" />
                      {v}
                    </span>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* 4. CENTER: 3 Card Tiers (NO vertical scroll — fills remaining viewport!) */}
      <main className="relative z-10 flex-1 min-h-0 px-1.5 py-1.5 flex flex-col gap-1.5 overflow-hidden">
        {renderTierRow(board.tier3, board.tier3DeckCount, 3)}
        {renderTierRow(board.tier2, board.tier2DeckCount, 2)}
        {renderTierRow(board.tier1, board.tier1DeckCount, 1)}
      </main>

      {/* 5. BOTTOM: My Panel (bonuses + held gems + reserved + view all) */}
      <footer className="relative z-10 px-2 pt-1.5 pb-1.5 bg-black/85 border-t border-yellow-400/35 backdrop-blur-md flex-shrink-0 space-y-1">
        <div className="flex items-center justify-between gap-2 text-[10px]">
          <div className="flex items-center gap-1.5 min-w-0">
            {isMyTurn ? (
              <span className="px-1.5 py-0.5 rounded-full bg-yellow-400 text-black font-black text-[9px] animate-pulse">
                ตาของคุณ!
              </span>
            ) : (
              <span className="px-1.5 py-0.5 rounded-full bg-white/10 text-white/75 font-semibold text-[9px] truncate max-w-[115px]">
                รอ {currentPlayer.name}
              </span>
            )}
            <span className="font-num font-black text-yellow-300 text-[12px]">
              {myPlayer.score}
              <span className="text-white/50 text-[10px]">/{state.targetScore ?? 16}P</span>
            </span>
            {state.winTriggeredBy !== null && state.phase !== 'finished' && (
              <button
                type="button"
                onClick={() => setShowFinalRoundModal(true)}
                className="px-1.5 py-0.5 rounded bg-red-600/80 text-white font-black text-[9px]"
              >
                ตาสุดท้าย
              </button>
            )}
          </div>
          <div className="flex items-center gap-1 flex-shrink-0">
            <span className="font-num text-[9.5px] font-bold px-1.5 py-0.5 rounded-full bg-white/10 border border-white/15 text-white/80">
              รอบ {state.turnNumber}
            </span>
            <span
              className={`font-num text-[10px] font-bold px-1.5 py-0.5 rounded-full border ${
                myTotalGems >= 10
                  ? 'bg-red-500/30 border-red-400 text-red-200'
                  : 'bg-white/10 border-white/15 text-white/85'
              }`}
            >
              มณี {myTotalGems}/10
            </span>
          </div>
        </div>

        {/* Bonus + Held Gems per stone */}
        <div className="grid grid-cols-7 gap-1">
          {[...GAUNTLET_5_BONUS_STONES, 'emerald' as CrystalColor, 'gold' as CrystalColor].map((c) => {
            const held = myPlayer.crystals[c] ?? 0;
            const bonus = myPlayer.bonuses[c] ?? 0;
            const meta = STONE_META[c];
            return (
              <div
                key={c}
                className={`rounded-lg border px-0.5 py-1 flex flex-col items-center leading-none ${meta.bg}`}
              >
                <div className="flex items-center gap-0.5">
                  <img src={`/images/tokens/${c}.png`} alt={c} className="w-3 h-3 object-contain" />
                  <span className="font-num font-black text-[10px] text-white">{held}</span>
                </div>
                {c !== 'gold' && c !== 'emerald' ? (
                  <span className="text-[8px] font-num font-bold text-yellow-200 mt-0.5">
                    +{bonus}
                  </span>
                ) : (
                  <span className="text-[8px] text-white/50 mt-0.5">
                    {c === 'gold' ? 'W' : 'T'}
                  </span>
                )}
              </div>
            );
          })}
        </div>

        {/* Reserved chips + View My Cards button */}
        <div className="flex items-center gap-1.5">
          <div className="flex-1 min-w-0 flex items-center gap-1 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            <span className="text-[9px] text-white/60 flex-shrink-0">
              จอง ({myPlayer.reservedCards.length}/3):
            </span>
            {myPlayer.reservedCards.length === 0 ? (
              <span className="text-[9px] text-white/35 italic">ไม่มี</span>
            ) : (
              myPlayer.reservedCards.map((rc) => {
                const { canAfford } = computeAffordability(rc, myPlayer);
                return (
                  <button
                    key={rc.id}
                    type="button"
                    onClick={() => {
                      soundManager.playButtonClick();
                      setSelectedCard({ card: rc, isReserved: true });
                    }}
                    className={`flex-shrink-0 px-1.5 py-0.5 rounded border text-[9px] font-bold flex items-center gap-1 ${
                      canAfford && isMyTurn
                        ? 'bg-emerald-500/30 border-emerald-300 text-emerald-100'
                        : 'bg-slate-800/90 border-white/25 text-white'
                    }`}
                  >
                    <img src={`/images/tokens/${rc.bonusColor}.png`} alt={rc.bonusColor} className="w-2.5 h-2.5 object-contain" />
                    <span className="font-num">{rc.points}P</span>
                  </button>
                );
              })
            )}
          </div>

          <button
            type="button"
            onClick={() => {
              soundManager.playModalOpen();
              setHeroModalColor('all');
              setHeroModalPlayer(myPlayer);
            }}
            className="flex-shrink-0 px-3 py-1.5 min-h-[30px] rounded-lg bg-gradient-to-r from-amber-500 to-yellow-400 text-black text-[10.5px] font-black shadow active:scale-95"
          >
            คลังการ์ด ({myPlayer.ownedCards.length})
          </button>
        </div>
      </footer>

      {/* Card Detail & Buy/Reserve Bottom Sheet */}
      {selectedCard && (() => {
        const { card, isReserved } = selectedCard;
        const { canAfford, goldNeeded } = computeAffordability(card, myPlayer);
        const canReserve = !isReserved && myPlayer.reservedCards.length < 3;
        const costEntries = ALL_CRYSTAL_COLORS.filter((c) => (card.cost[c] ?? 0) > 0);

        return (
          <div
            className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-end justify-center p-3"
            role="dialog"
            aria-modal="true"
            onClick={() => setSelectedCard(null)}
          >
            <div
              className="w-full max-w-sm rounded-2xl bg-slate-950 border border-white/20 p-3.5 space-y-3 shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex gap-3">
                <div
                  className={`w-24 h-32 rounded-xl overflow-hidden border border-white/25 flex-shrink-0 flex flex-col items-center justify-center gap-1.5 relative ${STONE_META[card.bonusColor].bg}`}
                >
                  <img
                    src={`/images/cards/${card.id}.jpg`}
                    alt={card.name}
                    className="absolute inset-0 w-full h-full object-cover object-top z-0"
                    onError={(e) => {
                      e.currentTarget.style.display = 'none';
                    }}
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-black/50 z-0 pointer-events-none" />
                  {card.points > 0 && (
                    <span className="absolute top-1 left-1 z-10 px-1.5 py-0.5 rounded bg-black/85 border border-yellow-400/70 text-yellow-300 font-num font-black text-xs leading-none">
                      {card.points}
                    </span>
                  )}
                  <span className="absolute top-1 right-1 z-10 w-5 h-5 rounded-full bg-black/80 border border-white/40 flex items-center justify-center">
                    <img
                      src={`/images/tokens/${card.bonusColor}.png`}
                      alt={card.bonusColor}
                      className="w-4 h-4 object-contain"
                    />
                  </span>
                  <span className="absolute bottom-1 inset-x-1 z-10 text-center text-[9px] font-bold text-white/90 bg-black/65 rounded py-0.5 uppercase">
                    Tier {card.tier}
                  </span>
                </div>
                <div className="flex-1 min-w-0 space-y-1.5">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="font-bold text-sm text-white leading-tight">{card.name}</h3>
                    <button
                      type="button"
                      onClick={() => setSelectedCard(null)}
                      className="w-8 h-8 -mt-1 -mr-1 rounded-lg bg-white/10 hover:bg-white/20 text-white/80 hover:text-white flex items-center justify-center text-sm shrink-0"
                      aria-label="ปิด"
                    >
                      ✕
                    </button>
                  </div>
                  <div className="flex items-center gap-1.5 text-[11px] text-white/80">
                    <span>โบนัส:</span>
                    <img src={`/images/tokens/${card.bonusColor}.png`} alt={card.bonusColor} className="w-4 h-4 object-contain" />
                    <span>{STONE_META[card.bonusColor].label}</span>
                  </div>
                  <div className="space-y-1 pt-0.5">
                    <div className="text-[10px] text-white/60">ราคา (มีโบนัส+มณี):</div>
                    <div className="flex flex-wrap gap-1">
                      {costEntries.map((c) => {
                        const need = card.cost[c] ?? 0;
                        const have = (myPlayer.crystals[c] ?? 0) + (myPlayer.bonuses[c] ?? 0);
                        const ok = have >= need;
                        return (
                          <span
                            key={c}
                            className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full border text-[10px] font-num font-bold ${
                              ok
                                ? 'bg-emerald-500/20 border-emerald-400/60 text-emerald-200'
                                : 'bg-red-500/20 border-red-400/60 text-red-200'
                            }`}
                          >
                            <img src={`/images/tokens/${c}.png`} alt={c} className="w-3 h-3 object-contain" />
                            {have}/{need}
                          </span>
                        );
                      })}
                    </div>
                    {goldNeeded > 0 && canAfford && (
                      <div className="text-[10px] text-amber-300 font-semibold">
                        ใช้โทเคน S.H.I.E.L.D. ช่วยจ่าย {goldNeeded} เหรียญ
                      </div>
                    )}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  disabled={!isMyTurn || !canAfford}
                  onClick={() => handleBuyCard(card.id)}
                  className="py-2.5 min-h-[42px] rounded-xl bg-emerald-500 disabled:bg-slate-700 disabled:text-white/40 text-black font-black text-xs shadow active:scale-95"
                >
                  ซื้อฮีโร่
                </button>
                {!isReserved ? (
                  <button
                    type="button"
                    disabled={!isMyTurn || !canReserve}
                    onClick={() => handleReserveCard(card.id)}
                    className="py-2.5 min-h-[42px] rounded-xl bg-amber-400 disabled:bg-slate-700 disabled:text-white/40 text-black font-black text-xs shadow active:scale-95"
                  >
                    จองการ์ด
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => setSelectedCard(null)}
                    className="py-2.5 min-h-[42px] rounded-xl bg-white/10 text-white font-bold text-xs active:scale-95"
                  >
                    ปิด
                  </button>
                )}
              </div>
            </div>
          </div>
        );
      })()}

      {/* Blind Reserve Deck Confirm */}
      {selectedDeckTier && (
        <div
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setSelectedDeckTier(null)}
        >
          <div
            className="w-full max-w-xs rounded-2xl bg-slate-950 border border-white/20 p-4 space-y-3 text-center"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-sm font-black text-yellow-300">
              จองการ์ดสุ่มจากกองระดับ {TIER_META[selectedDeckTier].roman}?
            </h3>
            <p className="text-[11px] text-white/75">
              รับการ์ดใบบนสุดเข้าช่องจองของท่าน (และรับโทเคน S.H.I.E.L.D. ถ้ามีเหลือ)
            </p>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setSelectedDeckTier(null)}
                className="py-2 rounded-xl bg-white/10 text-white text-xs font-bold"
              >
                ยกเลิก
              </button>
              <button
                type="button"
                onClick={() => handleReserveFromDeck(selectedDeckTier)}
                className="py-2 rounded-xl bg-amber-400 text-black text-xs font-black"
              >
                จองเลย
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Existing Modals */}
      {heroModalPlayer && (
        <HeroModal
          isOpen={!!heroModalPlayer}
          onClose={() => {
            soundManager.playModalClose();
            setHeroModalPlayer(null);
            setHeroModalColor('all');
          }}
          player={heroModalPlayer}
          initialColor={heroModalColor}
        />
      )}

      {phase === 'dropGems' && isMyTurn && (
        <ActionModal player={myPlayer} onDropGems={handleDropGems} />
      )}

      {recruitVFXData && (
        <HeroRecruitVFX
          signature={recruitVFXData.signature}
          card={recruitVFXData.card}
          playerName={recruitVFXData.playerName}
          isMyPlayer={recruitVFXData.isMyPlayer}
          onDismiss={() => setRecruitVFXData(null)}
        />
      )}

      <TutorialModal
        isOpen={showTutorial}
        onClose={() => setShowTutorial(false)}
        targetScore={state.targetScore ?? 16}
        playerCount={players.length}
      />
      <HeroVFXTestModal isOpen={showVFXLab} onClose={() => setShowVFXLab(false)} playerName={myPlayer.name || 'SANIOR'} />

      {showFinalRoundModal && state.winTriggeredBy !== null && (() => {
        const triggerPlayer = players.find((p) => p.id === state.winTriggeredBy);
        if (!triggerPlayer) return null;
        return (
          <FinalRoundModal
            triggerPlayer={triggerPlayer}
            targetScore={state.targetScore ?? 16}
            onClose={() => setShowFinalRoundModal(false)}
          />
        );
      })()}

      {phase === 'finished' && (
        <GameOver
          winners={state.winners}
          players={players}
          myPlayerId={myPlayerId}
          onLeave={onLeave}
          gameOverData={gameOverData}
          userProfile={userProfile}
          refreshProfile={refreshProfile}
        />
      )}
    </div>
  );
};
