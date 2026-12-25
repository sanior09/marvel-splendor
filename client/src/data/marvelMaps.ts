// ============================================================
//  marvelMaps.ts — Marvel Universe Battlefield Map Registry
// ============================================================

export interface MarvelMapDefinition {
  id: string;
  name: string;
  nameEn: string;
  subtitle: string;
  realm: string;
  icon: string;
  badgeColor: string;
  accentBorder: string;
  /** Background gradient styling for the game board fallback */
  bgStyle: string;
  /** Ambient lighting / particle hint color */
  ambientColor: string;
  description: string;
  /** High-resolution Marvel background wallpaper URL */
  imageUrl: string;
}

export const MARVEL_MAPS: MarvelMapDefinition[] = [
  {
    id: 'asgard',
    name: 'แอสการ์ด (สะพานไบฟรอสต์)',
    nameEn: 'Realm of Asgard',
    subtitle: 'Golden Palace & Bifrost Bridge',
    realm: 'Nine Realms • Cosmic',
    icon: '⚡',
    badgeColor: 'from-yellow-400 to-amber-700',
    accentBorder: 'border-yellow-400/50',
    ambientColor: '#eab308',
    imageUrl: '/images/maps/asgard.jpg?v=5',
    description: 'อาณาจักรแห่งทวยเทพ พระราชวังทองคำอร่าม แสงละอองดวงดาวไบฟรอสต์ประกายรุ้ง',
    bgStyle: `
      radial-gradient(ellipse at 50% 0%, rgba(234, 179, 8, 0.22) 0%, transparent 55%),
      radial-gradient(ellipse at 85% 85%, rgba(249, 115, 22, 0.15) 0%, transparent 50%),
      radial-gradient(ellipse at 15% 75%, rgba(56, 189, 248, 0.12) 0%, transparent 40%),
      radial-gradient(ellipse at 50% 50%, #1c1408 0%, #070503 100%)
    `,
  },
  {
    id: 'avengers_tower',
    name: 'อเวนเจอร์ส ทาวเวอร์',
    nameEn: 'Avengers Tower',
    subtitle: 'Stark Tech & New York Skyline',
    realm: 'Midgard • Earth',
    icon: '🏢',
    badgeColor: 'from-cyan-500 to-blue-700',
    accentBorder: 'border-cyan-400/50',
    ambientColor: '#0ea5e9',
    imageUrl: '/images/maps/avengers_tower.jpg?v=6',
    description: 'ศูนย์บัญชาการสตาร์ค ทิวทัศน์มหานครนิวยอร์ก เทคโนโลยีโฮโลกราฟิกสีฟ้าล้ำยุค',
    bgStyle: `
      radial-gradient(ellipse at 15% 15%, rgba(6, 182, 212, 0.18) 0%, transparent 50%),
      radial-gradient(ellipse at 85% 25%, rgba(59, 130, 246, 0.14) 0%, transparent 45%),
      radial-gradient(ellipse at 50% 85%, rgba(30, 58, 138, 0.22) 0%, transparent 60%),
      radial-gradient(ellipse at 50% 50%, #081226 0%, #030712 100%)
    `,
  },
  {
    id: 'wakanda',
    name: 'วากานด้า (โกลเด้นซิตี้)',
    nameEn: 'Kingdom of Wakanda',
    subtitle: 'Golden City & Mount Bashenga',
    realm: 'Africa • Earth',
    icon: '🐆',
    badgeColor: 'from-amber-500 to-purple-800',
    accentBorder: 'border-amber-400/50',
    ambientColor: '#f59e0b',
    imageUrl: '/images/maps/wakanda.jpg?v=5',
    description: 'มหานครแห่งไวเบรเนียม พระอาทิตย์ตกสีทองอร่าม ผสานพลังงานไวโอเล็ตศักดิ์สิทธิ์',
    bgStyle: `
      radial-gradient(ellipse at 25% 10%, rgba(245, 158, 11, 0.18) 0%, transparent 45%),
      radial-gradient(ellipse at 80% 80%, rgba(147, 51, 234, 0.18) 0%, transparent 50%),
      radial-gradient(ellipse at 50% 50%, rgba(120, 53, 15, 0.15) 0%, transparent 65%),
      radial-gradient(ellipse at 50% 50%, #150d1e 0%, #06040a 100%)
    `,
  },
  {
    id: 'sanctum',
    name: 'แซงค์ทัม แซงค์โทรัม',
    nameEn: 'Sanctum Sanctorum',
    subtitle: 'Mirror Dimension & Kamar-Taj',
    realm: 'Mystic Arts • Multiverse',
    icon: '🔮',
    badgeColor: 'from-orange-500 to-emerald-700',
    accentBorder: 'border-orange-400/50',
    ambientColor: '#ea580c',
    imageUrl: '/images/maps/sanctum.jpg?v=5',
    description: 'วิหารจอมเวทย์ สัญลักษณ์หน้าต่างวิเศษ อักขระรูนเวทมนตร์และประกายไฟพอร์ทัลสีส้มทอง',
    bgStyle: `
      radial-gradient(ellipse at 20% 20%, rgba(234, 88, 12, 0.20) 0%, transparent 45%),
      radial-gradient(ellipse at 80% 30%, rgba(16, 185, 129, 0.14) 0%, transparent 45%),
      radial-gradient(ellipse at 50% 90%, rgba(180, 83, 9, 0.18) 0%, transparent 55%),
      radial-gradient(ellipse at 50% 50%, #1b0e06 0%, #070402 100%)
    `,
  },
  {
    id: 'knowhere',
    name: 'โนแวร์ (กะโหลกเซเลสเชียล)',
    nameEn: 'Knowhere',
    subtitle: 'Mining Colony of the Celestials',
    realm: 'Deep Space • Cosmic Void',
    icon: '🪐',
    badgeColor: 'from-fuchsia-600 to-purple-900',
    accentBorder: 'border-fuchsia-400/50',
    ambientColor: '#d946ef',
    imageUrl: '/images/maps/knowhere.jpg?v=5',
    description: 'สถานีเหมืองอวกาศในหัวกะโหลกสิ่งมีชีวิตโบราณ เนบิวลาสีม่วง-ชมพูคอสมิกสุดตระการตา',
    bgStyle: `
      radial-gradient(ellipse at 75% 20%, rgba(217, 70, 239, 0.20) 0%, transparent 50%),
      radial-gradient(ellipse at 20% 70%, rgba(147, 51, 234, 0.18) 0%, transparent 50%),
      radial-gradient(ellipse at 50% 40%, rgba(99, 102, 241, 0.12) 0%, transparent 60%),
      radial-gradient(ellipse at 50% 50%, #170924 0%, #06020a 100%)
    `,
  },
  {
    id: 'quantum_realm',
    name: 'มิติควอนตัม (ซับอะตอมิค)',
    nameEn: 'Quantum Realm',
    subtitle: 'Subatomic Void & Time Vortex',
    realm: 'Microverse • Quantum',
    icon: '⚛️',
    badgeColor: 'from-emerald-500 to-cyan-700',
    accentBorder: 'border-emerald-400/50',
    ambientColor: '#10b981',
    imageUrl: '/images/maps/quantum_realm.jpg?v=5',
    description: 'มิติหลุดโลกต่ำกว่าระดับปรมาณู วังวนกระแสเวลาและละอองอนุภาคเรืองแสงสีเขียวมรกต',
    bgStyle: `
      radial-gradient(ellipse at 20% 20%, rgba(16, 185, 129, 0.18) 0%, transparent 45%),
      radial-gradient(ellipse at 80% 70%, rgba(6, 182, 212, 0.18) 0%, transparent 50%),
      radial-gradient(ellipse at 50% 85%, rgba(13, 148, 136, 0.16) 0%, transparent 55%),
      radial-gradient(ellipse at 50% 50%, #061917 0%, #020908 100%)
    `,
  },
  {
    id: 'battleworld',
    name: 'แบทเทิลเวิลด์ (บัลลังก์แห่งดูม)',
    nameEn: 'Battleworld',
    subtitle: 'Doomstadt & Citadel of God Emperor Doom',
    realm: 'Secret Wars • Multiverse',
    icon: '👑',
    badgeColor: 'from-slate-200 to-amber-300',
    accentBorder: 'border-slate-200/70',
    ambientColor: '#e2e8f0',
    imageUrl: '/images/maps/battleworld.jpg?v=2',
    description: 'เศษเสี้ยวพหุจักรวาลสีขาวเงินที่หลอมรวมเป็นหนึ่งเดียว ภายใต้การปกครองของพระเจ้าจักรพรรดิแห่งดูม',
    bgStyle: `
      radial-gradient(ellipse at 50% 10%, rgba(241, 245, 249, 0.25) 0%, transparent 55%),
      radial-gradient(ellipse at 80% 70%, rgba(250, 204, 21, 0.14) 0%, transparent 45%),
      radial-gradient(ellipse at 20% 80%, rgba(148, 163, 184, 0.20) 0%, transparent 55%),
      radial-gradient(ellipse at 50% 50%, #1c2026 0%, #090b0f 100%)
    `,
  },
  {
    id: 'incursion',
    name: 'อินเคอร์ชัน (โลกชนโลก)',
    nameEn: 'Multiverse Incursion',
    subtitle: 'Secret Wars • Collision of Worlds',
    realm: 'Secret Wars • Multiverse',
    icon: '💥',
    badgeColor: 'from-orange-500 via-red-600 to-emerald-600',
    accentBorder: 'border-orange-400/60',
    ambientColor: '#f97316',
    imageUrl: '/images/maps/incursion.jpg?v=1',
    description: 'ปรากฏการณ์โลกสองมิติพุ่งชนกันกลางอวกาศ เปลวเพลิงสีทองและสายฟ้ามรกตปะทุแยกพหุจักรวาล',
    bgStyle: `
      radial-gradient(ellipse at 25% 50%, rgba(59, 130, 246, 0.20) 0%, transparent 50%),
      radial-gradient(ellipse at 75% 50%, rgba(239, 68, 68, 0.20) 0%, transparent 50%),
      radial-gradient(ellipse at 50% 50%, rgba(249, 115, 22, 0.22) 0%, transparent 45%),
      radial-gradient(ellipse at 50% 50%, #140b0e 0%, #050508 100%)
    `,
  },
];

export const DEFAULT_MAP_ID = 'asgard';

export function getMarvelMap(mapId?: string | null): MarvelMapDefinition {
  const found = MARVEL_MAPS.find((m) => m.id === mapId);
  return found ?? MARVEL_MAPS[0]!;
}
