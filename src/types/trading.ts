export type TradeDirection = 'Buy' | 'Sell';
export type TradeOutcome = 'Profit' | 'Loss' | 'BEP';
export type MarketSession = 'Asia' | 'London' | 'New York';
export type TradingStyle = 'Scalping' | 'Intraday' | 'Swing';
export type CurrencyCode = 'USD' | 'IDR';

export type WorkspaceTab =
  | 'overview'
  | 'journal'
  | 'analytics'
  | 'calculator'
  | 'probability';

export interface TradeRecord {
  id: string;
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
  wins: number;
  losses: number;
  breakeven: number;
  winrate: number;
  profitFactor: number;
  totalPips: number;
  averageRr: number;
  expectancyUsd: number;
  maxDrawdownPct: number;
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
  winrate: number;
  pnlUsd: number;
  pips: number;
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
