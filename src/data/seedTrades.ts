import type {
  EditorialArticle,
  MemberTestimonial,
  TradeRecord,
} from '../types/trading';

export const ASSET_IMAGES = {
  emblem: '/assets/nmc/emblem.png',
  originalAbstract: '/assets/nmc/abstract.jpg',
  heroSky: '/src/assets/images/hero_sky_horizon_1798352374935.jpg',
  portalCity: '/src/assets/images/portal_city_reflection_1798352375821.jpg',
  editorialDesk: '/src/assets/images/editorial_workspace_chart_1798352376164.jpg',
  chevronAtrium: '/src/assets/images/chevron_market_focus_1798352376334.jpg',
  storyTrader: '/src/assets/images/story_trader_session_1798352376566.jpg',
  darkTower: '/src/assets/images/service_dark_tower_1798352376727.jpg',
} as const;

export const STARTING_BALANCE_USD = 5000;
export const DEFAULT_USD_TO_IDR = 16200;

export const SUPPORTED_PAIRS = [
  'XAUUSD',
  'EURUSD',
  'GBPUSD',
  'USDJPY',
  'GBPJPY',
  'AUDUSD',
  'USDCAD',
] as const;

export function getPipSize(pair: string): number {
  const upper = pair.toUpperCase();
  if (upper.includes('JPY')) return 0.01;
  if (upper === 'XAUUSD') return 0.1;
  return 0.0001;
}

export function getPipValuePerStandardLot(pair: string): number {
  const upper = pair.toUpperCase();
  if (upper.includes('JPY')) return 6.7;
  if (upper === 'XAUUSD') return 10;
  return 10;
}

export function calculateTradeMetrics(params: {
  pair: string;
  direction: 'Buy' | 'Sell';
  lot: number;
  entryPrice: number;
  stopLoss: number;
  takeProfit: number;
  exitPrice: number;
}): {
  pips: number;
  riskReward: number;
  pnlUsd: number;
  outcome: 'Profit' | 'Loss' | 'BEP';
} {
  const pipSize = getPipSize(params.pair);
  const pipValuePerLot = getPipValuePerStandardLot(params.pair);
  const sign = params.direction === 'Buy' ? 1 : -1;

  const rawPips = ((params.exitPrice - params.entryPrice) * sign) / pipSize;
  const pips = Math.round(rawPips * 10) / 10;

  const riskDistance = Math.abs(params.entryPrice - params.stopLoss);
  const rewardDistance = Math.abs(params.takeProfit - params.entryPrice);
  const riskReward =
    riskDistance > 0 ? Math.round((rewardDistance / riskDistance) * 100) / 100 : 0;

  const pnlUsd = Math.round(pips * pipValuePerLot * params.lot * 100) / 100;
  const outcome = pnlUsd > 0.5 ? 'Profit' : pnlUsd < -0.5 ? 'Loss' : 'BEP';

  return { pips, riskReward, pnlUsd, outcome };
}

export const INITIAL_TRADES: TradeRecord[] = [
  {
    id: 'nmc-101',
    date: '2026-11-04',
    pair: 'XAUUSD',
    direction: 'Buy',
    session: 'London',
    style: 'Intraday',
    lot: 0.2,
    entryPrice: 2734.2,
    stopLoss: 2728.0,
    takeProfit: 2749.5,
    exitPrice: 2748.0,
    pips: 138,
    riskReward: 2.47,
    pnlUsd: 276,
    outcome: 'Profit',
    setup: 'Break of Structure + Retest',
    emotion: 'Tenang',
    notes: 'Menunggu konfirmasi M15 setelah sapuan likuiditas sesi Asia.',
  },
  {
    id: 'nmc-102',
    date: '2026-11-06',
    pair: 'EURUSD',
    direction: 'Sell',
    session: 'New York',
    style: 'Intraday',
    lot: 0.5,
    entryPrice: 1.0842,
    stopLoss: 1.0862,
    takeProfit: 1.0792,
    exitPrice: 1.0802,
    pips: 40,
    riskReward: 2.5,
    pnlUsd: 200,
    outcome: 'Profit',
    setup: 'Supply Zone Rejection',
    emotion: 'Fokus',
    notes: 'Rilis data AS mendorong struktur bearish sesuai bias H4.',
  },
  {
    id: 'nmc-103',
    date: '2026-11-08',
    pair: 'GBPJPY',
    direction: 'Buy',
    session: 'Asia',
    style: 'Scalping',
    lot: 0.3,
    entryPrice: 196.4,
    stopLoss: 195.95,
    takeProfit: 197.4,
    exitPrice: 195.95,
    pips: -45,
    riskReward: 2.22,
    pnlUsd: -90.45,
    outcome: 'Loss',
    setup: 'Premature Entry',
    emotion: 'Terburu-buru',
    notes: 'Masuk terlalu awal sebelum candle H1 tutup. Catatan: patuhi checklist.',
  },
  {
    id: 'nmc-104',
    date: '2026-11-11',
    pair: 'XAUUSD',
    direction: 'Sell',
    session: 'New York',
    style: 'Intraday',
    lot: 0.15,
    entryPrice: 2718.5,
    stopLoss: 2725.5,
    takeProfit: 2701.0,
    exitPrice: 2702.0,
    pips: 165,
    riskReward: 2.5,
    pnlUsd: 247.5,
    outcome: 'Profit',
    setup: 'Fair Value Gap Fill',
    emotion: 'Disiplin',
    notes: 'Partial close di 2708, sisa posisi dijalankan sampai target struktur.',
  },
  {
    id: 'nmc-105',
    date: '2026-11-14',
    pair: 'GBPUSD',
    direction: 'Buy',
    session: 'London',
    style: 'Swing',
    lot: 0.4,
    entryPrice: 1.2925,
    stopLoss: 1.2895,
    takeProfit: 1.3005,
    exitPrice: 1.2925,
    pips: 0,
    riskReward: 2.67,
    pnlUsd: 0,
    outcome: 'BEP',
    setup: 'Order Block H4',
    emotion: 'Netral',
    notes: 'Harga sempat naik +28 pips lalu kembali ke entry. SL dipindah ke BEP.',
  },
  {
    id: 'nmc-106',
    date: '2026-11-18',
    pair: 'USDJPY',
    direction: 'Buy',
    session: 'New York',
    style: 'Intraday',
    lot: 0.5,
    entryPrice: 154.2,
    stopLoss: 153.85,
    takeProfit: 155.1,
    exitPrice: 155.02,
    pips: 82,
    riskReward: 2.57,
    pnlUsd: 274.7,
    outcome: 'Profit',
    setup: 'Trend Continuation',
    emotion: 'Tenang',
    notes: 'Sejalan dengan momentum yield obligasi AS pada sesi pembukaan NY.',
  },
  {
    id: 'nmc-107',
    date: '2026-11-21',
    pair: 'EURUSD',
    direction: 'Buy',
    session: 'London',
    style: 'Scalping',
    lot: 0.4,
    entryPrice: 1.0765,
    stopLoss: 1.074,
    takeProfit: 1.0815,
    exitPrice: 1.074,
    pips: -25,
    riskReward: 2.0,
    pnlUsd: -100,
    outcome: 'Loss',
    setup: 'Counter-trend Rebound',
    emotion: 'FOMO',
    notes: 'Melawan tren utama harian. Evaluasi: hindari setup counter-trend di sesi Eropa awal.',
  },
  {
    id: 'nmc-108',
    date: '2026-11-26',
    pair: 'XAUUSD',
    direction: 'Buy',
    session: 'New York',
    style: 'Intraday',
    lot: 0.2,
    entryPrice: 2688.0,
    stopLoss: 2682.5,
    takeProfit: 2704.0,
    exitPrice: 2702.5,
    pips: 145,
    riskReward: 2.91,
    pnlUsd: 290,
    outcome: 'Profit',
    setup: 'Liquidity Sweep + MSS',
    emotion: 'Tenang',
    notes: 'Eksekusi bersih tepat setelah struktur M5 berubah naik di area demand H1.',
  },
  {
    id: 'nmc-109',
    date: '2026-12-01',
    pair: 'AUDUSD',
    direction: 'Sell',
    session: 'Asia',
    style: 'Swing',
    lot: 0.35,
    entryPrice: 0.6542,
    stopLoss: 0.6568,
    takeProfit: 0.6482,
    exitPrice: 0.649,
    pips: 52,
    riskReward: 2.31,
    pnlUsd: 182,
    outcome: 'Profit',
    setup: 'Daily Resistance Reject',
    emotion: 'Sabar',
    notes: 'Hold 2 hari sesuai rencana swing tanpa intervensi manual.',
  },
  {
    id: 'nmc-110',
    date: '2026-12-05',
    pair: 'XAUUSD',
    direction: 'Sell',
    session: 'London',
    style: 'Intraday',
    lot: 0.15,
    entryPrice: 2711.2,
    stopLoss: 2716.8,
    takeProfit: 2698.0,
    exitPrice: 2716.8,
    pips: -56,
    riskReward: 2.36,
    pnlUsd: -84,
    outcome: 'Loss',
    setup: 'Breakout Retest',
    emotion: 'Disiplin',
    notes: 'Risiko tetap terkendali di bawah 1.5% saldo. Setup valid, terima loss dengan tenang.',
  },
];

export const MEMBER_TESTIMONIALS: MemberTestimonial[] = [
  {
    id: 'm1',
    name: 'Dimas Prakoso',
    role: 'Member NMC FX · Intraday Trader',
    city: 'Bandung',
    style: 'XAUUSD & EURUSD',
    quote:
      'Sebelum rutin mencatat di jurnal, saya mengira masalah saya ada di teknik entry. Setelah 40 transaksi terdata, ternyata 70% loss datang dari entry di luar sesi New York.',
    metric: 'Drawdown turun dari 11,4% ke 3,8% dalam 3 bulan',
  },
  {
    id: 'm2',
    name: 'Raka Mahendra',
    role: 'Member NMC FX · Swing Trader',
    city: 'Surabaya',
    style: 'Major Pairs',
    quote:
      'Kalkulator lot dan simulasi probabilitas membuat saya berhenti menebak ukuran posisi. Sekarang setiap trade terasa jauh lebih tenang karena risiko sudah jelas sejak awal.',
    metric: 'Rata-rata Risk-Reward naik dari 1:1.2 menjadi 1:2.4',
  },
  {
    id: 'm3',
    name: 'Nadia Kartika',
    role: 'Member NMC FX · Scalper',
    city: 'Jakarta',
    style: 'XAUUSD',
    quote:
      'Melihat grafik equity dan catatan emosi berdampingan sangat membuka mata. Begitu saya menghapus entry FOMO, profit factor bulanan berubah konsisten positif.',
    metric: 'Profit Factor 1,86 pada 60 transaksi terakhir',
  },
];

export const EDITORIAL_ARTICLES: EditorialArticle[] = [
  {
    id: 'a1',
    date: '12 Desember 2026',
    category: 'Evaluasi Eksekusi',
    readTime: '4 menit baca',
    title: 'Menjaga Disiplin XAUUSD Saat Volatilitas Sesi New York',
    excerpt:
      'Mengapa jeda 15 menit pertama setelah rilis data ekonomi jauh lebih penting dibanding mengejar candle impulsif.',
    image: ASSET_IMAGES.portalCity,
    imageAlt: 'Gedung pencakar langit pusat finansial saat matahari terbit',
    paragraphs: [
      'Mayoritas trader emas tidak kalah karena salah membaca arah harian, melainkan karena masuk terlalu cepat saat likuiditas masih menyapu kedua sisi stop loss pada pembukaan sesi New York.',
      'Dengan membandingkan catatan transaksi sesi London dan New York selama 30 hari terakhir di jurnal NMC FX, Anda akan langsung melihat apakah performa terbaik Anda muncul saat pasar tenang atau saat berita berdampak tinggi.',
      'Gunakan tiga aturan sederhana sebelum menekan tombol order: pastikan struktur M15 terkonfirmasi, hitung lot maksimal 1% hingga 1,5% dari saldo, dan tuliskan satu kalimat alasan psikologis Anda di jurnal.',
    ],
  },
  {
    id: 'a2',
    date: '28 November 2026',
    category: 'Manajemen Risiko',
    readTime: '5 menit baca',
    title: 'Mengapa Rasio Risk-Reward Lebih Penting dari Winrate Tinggi',
    excerpt:
      'Membedah angka nyata dari 100 transaksi: bagaimana winrate 45% tetap bertumbuh stabil dengan ekspektasi positif.',
    image: ASSET_IMAGES.darkTower,
    imageAlt: 'Fasad menara kaca gelap dengan pantulan garis cahaya senja',
    paragraphs: [
      'Banyak pemula mengejar akurasi 80% tetapi sering menahan posisi rugi lebih lama daripada posisi untung. Satu kesalahan besar akhirnya menghapus hasil positif dari belasan transaksi sebelumnya.',
      'Pada rasio Risk-Reward 1:2,5, Anda hanya membutuhkan winrate di atas 29% untuk mencapai titik impas. Artinya konsistensi tidak menuntut Anda selalu benar, cukup konsisten membatasi risiko.',
      'Coba geser parameter Winrate dan RR pada tab Probabilitas di bawah untuk melihat bagaimana perubahan kecil pada disiplin eksekusi berdampak besar pada kurva saldo jangka panjang.',
    ],
  },
];
