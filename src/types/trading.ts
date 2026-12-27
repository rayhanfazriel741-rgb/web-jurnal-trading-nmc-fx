export type TradeDirection = 'Buy' | 'Sell';
export type TradeOutcome = 'Profit' | 'Loss' | 'BEP' | 'Open';
export type MarketSession = 'Asia' | 'London' | 'New York' | 'Overlap';
export type TradingStyle = 'Scalping' | 'Intraday' | 'Swing';
export type CurrencyCode = 'USD' | 'IDR' | 'IDC' | 'CENT';
export type ApprovalStatus = 'pending' | 'approved' | 'rejected';

export type WorkspaceTab =
  | 'overview'
  | 'journal'
  | 'analytics'
  | 'calculator'
  | 'probability';

export type DashboardTab =
  | 'overview'
  | 'journal'
  | 'analytics'
  | 'probability'
  | 'calculator'
  | 'settings'
  | 'admin';

export interface TradingAccount {
  id: string;
  ownerId: string;
  ownerName: string;
  ownerEmail: string;
  name: string;
  mtAccountId: string;
  brokerName: string;
  tradingStyle: TradingStyle;
  currency: CurrencyCode;
  startingBalance: number;
  notes: string;
  approvalStatus: ApprovalStatus;
  approvalNote: string;
  createdAtMs?: number;
  updatedAtMs?: number;
}

export interface TradeRecord {
  id: string;
  accountId: string;
  date: string;
  pair: string;
  direction: TradeDirection;
  session: MarketSession;
  style: TradingStyle;
  lot: number;
  entryPrice: number;
  stopLoss: number;
  takeProfit: number;
  exitPrice: number;
  pips: number;
  riskReward: number;
  pnlUsd: number;
  outcome: TradeOutcome;
  setup: string;
  emotion: string;
  notes: string;
}

export interface PortfolioStats {
  startingBalance: number;
  currentBalance: number;
  netPnl: number;
  totalTrades: number;
  closedTrades: number;
  openTrades: number;
  wins: number;
  losses: number;
  breakeven: number;
  winrate: number;
  profitFactor: number;
  totalPips: number;
  averageRr: number;
  avgWin: number;
  avgLoss: number;
  expectancyUsd: number;
  maxDrawdownPct: number;
  maxWinStreak: number;
  maxLossStreak: number;
}

export interface EquityPoint {
  index: number;
  label: string;
  date: string;
  balance: number;
  delta: number;
  pair: string;
}

export interface PairSummary {
  pair: string;
  trades: number;
  wins: number;
  losses: number;
  winrate: number;
  pnlUsd: number;
  pips: number;
  expectancy: number;
}

export interface CategorySummary {
  label: string;
  trades: number;
  wins: number;
  losses: number;
  winrate: number;
  pnlUsd: number;
  expectancy: number;
}

export interface MonthlyCalendarDay {
  date: string;
  day: number;
  trades: number;
  wins: number;
  pnlUsd: number;
}

export interface MemberTestimonial {
  id: string;
  name: string;
  role: string;
  city: string;
  style: string;
  quote: string;
  metric: string;
}

export interface EditorialArticle {
  id: string;
  date: string;
  category: string;
  readTime: string;
  title: string;
  excerpt: string;
  image: string;
  imageAlt: string;
  paragraphs: string[];
}
