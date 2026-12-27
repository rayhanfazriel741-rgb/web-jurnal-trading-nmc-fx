import { useMemo, useState } from 'react';
import { SUPPORTED_PAIRS, getPipValuePerStandardLot } from '../../data/seedTrades';
import type { CurrencyCode } from '../../types/trading';
import { formatAccountMoney } from '../../utils/format';

interface CalculatorPanelProps {
  startingBalance: number;
  currency: CurrencyCode;
}

export function CalculatorPanel({ startingBalance, currency }: CalculatorPanelProps) {
  const [balance, setBalance] = useState(String(startingBalance || 1000));
  const [riskPct, setRiskPct] = useState('1.0');
  const [pair, setPair] = useState('XAUUSD');
  const [slPips, setSlPips] = useState('25');

  // Expectancy simulator state
  const [simWinrate, setSimWinrate] = useState(50);
  const [simRr, setSimRr] = useState(2.0);
  const [simRiskPct, setSimRiskPct] = useState(1.0);
  const [simTrades, setSimTrades] = useState(50);

  const calc = useMemo(() => {
    const bal = Math.max(0, Number(balance) || 0);
    const rPct = Math.max(0, Number(riskPct) || 0);
    const pips = Math.max(0.1, Number(slPips) || 0.1);
    const riskAmount = (bal * rPct) / 100;
    const pipValue = getPipValuePerStandardLot(pair);
    const rawLot = riskAmount / (pips * pipValue);
    const lot = Math.max(0.01, Math.floor(rawLot * 100) / 100);
    return { riskAmount, lot, pipValue };
  }, [balance, riskPct, pair, slPips]);

  const sim = useMemo(() => {
    const start = Math.max(10, Number(balance) || startingBalance || 1000);
    const bepWinrate = (1 / (1 + simRr)) * 100;
    const p = simWinrate / 100;
    const meanR = p * simRr - (1 - p);
    const points = Array.from({ length: simTrades + 1 }, (_, n) => {
      const val = start * Math.pow(Math.max(0.1, 1 + (meanR * simRiskPct) / 100), n);
      return { n, val };
    });
    const endBalance = points[points.length - 1].val;
    return { bepWinrate, meanR, points, endBalance };
  }, [balance, startingBalance, simWinrate, simRr, simRiskPct, simTrades]);

  const w = 720;
  const h = 210;
  const padX = 24;
  const padY = 18;
  const vals = sim.points.map((pt) => pt.val);
  const minV = Math.min(...vals);
  const maxV = Math.max(...vals);
  const span = Math.max(maxV - minV, 1);
  const pathD = sim.points
    .map((pt, i) => {
      const x = padX + (i / Math.max(1, sim.points.length - 1)) * (w - padX * 2);
      const y = padY + (1 - (pt.val - minV) / span) * (h - padY * 2);
      return `${i === 0 ? 'M' : 'L'} ${x} ${y}`;
    })
    .join(' ');

  return (
    <div className="space-y-6">
      {/* Lot & Risk Calculator */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="lg:col-span-7 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#111113] p-6 space-y-4">
          <div>
            <h3 className="font-display text-base font-bold text-neutral-900 dark:text-white">
              Kalkulator Ukuran Lot &amp; Risiko
            </h3>
            <p className="mt-0.5 text-xs text-neutral-500 dark:text-neutral-400">
              Hitung lot presisi agar kerugian maksimal tetap terkendali sesuai rencana risiko.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <label className="block">
              <span className="text-xs font-medium text-neutral-600 dark:text-neutral-400">
                Modal Akun ({currency})
              </span>
              <input
                type="number"
                min="10"
                value={balance}
                onChange={(e) => setBalance(e.target.value)}
                className="mt-1 h-10 w-full rounded-lg border border-neutral-300 dark:border-neutral-700 bg-neutral-50 dark:bg-[#090909] px-3 font-mono text-sm font-bold tabular-nums text-neutral-900 dark:text-white focus:border-orange-500 focus:outline-none"
              />
            </label>

            <label className="block">
              <span className="text-xs font-medium text-neutral-600 dark:text-neutral-400">
                Risiko per Trade (%)
              </span>
              <input
                type="number"
                step="0.1"
                min="0.1"
                max="20"
                value={riskPct}
                onChange={(e) => setRiskPct(e.target.value)}
                className="mt-1 h-10 w-full rounded-lg border border-neutral-300 dark:border-neutral-700 bg-neutral-50 dark:bg-[#090909] px-3 font-mono text-sm font-bold tabular-nums text-neutral-900 dark:text-white focus:border-orange-500 focus:outline-none"
              />
            </label>

            <label className="block">
              <span className="text-xs font-medium text-neutral-600 dark:text-neutral-400">Pair</span>
              <select
                value={pair}
                onChange={(e) => setPair(e.target.value)}
                className="mt-1 h-10 w-full rounded-lg border border-neutral-300 dark:border-neutral-700 bg-neutral-50 dark:bg-[#090909] px-3 font-mono text-sm font-bold text-neutral-900 dark:text-white focus:border-orange-500 focus:outline-none"
              >
                {SUPPORTED_PAIRS.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </label>

            <label className="block">
              <span className="text-xs font-medium text-neutral-600 dark:text-neutral-400">
                Jarak Stop Loss (Pips)
              </span>
              <input
                type="number"
                step="0.5"
                min="1"
                value={slPips}
                onChange={(e) => setSlPips(e.target.value)}
                className="mt-1 h-10 w-full rounded-lg border border-neutral-300 dark:border-neutral-700 bg-neutral-50 dark:bg-[#090909] px-3 font-mono text-sm font-bold tabular-nums text-neutral-900 dark:text-white focus:border-orange-500 focus:outline-none"
              />
            </label>
          </div>
        </div>

        <div className="lg:col-span-5 flex flex-col justify-between rounded-xl border border-orange-500/35 bg-orange-500/10 p-6">
          <div>
            <p className="text-xs font-semibold text-orange-600 dark:text-orange-400">
              Rekomendasi Ukuran Lot
            </p>
            <p className="mt-2 font-mono text-5xl font-extrabold tabular-nums text-neutral-900 dark:text-white">
              {calc.lot.toFixed(2)}{' '}
              <span className="text-xl font-bold text-orange-500">Lot</span>
            </p>
            <p className="mt-3 text-xs text-neutral-700 dark:text-neutral-300">
              Risiko maksimal jika kena SL:{' '}
              <strong className="font-mono text-red-600 dark:text-red-400">
                -{formatAccountMoney(calc.riskAmount, currency)}
              </strong>
            </p>
          </div>

          <div className="mt-6 grid grid-cols-3 gap-2.5">
            {[1, 2, 3].map((mult) => (
              <div
                key={mult}
                className="rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#090909] p-3 text-center"
              >
                <p className="text-[11px] text-neutral-500 dark:text-neutral-400">Target 1:{mult}</p>
                <p className="mt-1 font-mono text-xs font-bold tabular-nums text-emerald-500">
                  +{formatAccountMoney(calc.riskAmount * mult, currency)}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Winrate & Expectancy Simulator */}
      <div className="rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#111113] p-6 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h3 className="font-display text-base font-bold text-neutral-900 dark:text-white">
              Simulator Proyeksi Winrate &amp; Expectancy
            </h3>
            <p className="mt-0.5 text-xs text-neutral-500 dark:text-neutral-400">
              Minimum BEP Winrate pada RR 1:{simRr.toFixed(1)} adalah{' '}
              <strong className="font-mono text-orange-500">{sim.bepWinrate.toFixed(1)}%</strong>
            </p>
          </div>
          <div className="text-right">
            <p className="text-[11px] text-neutral-500 dark:text-neutral-400">Estimasi Saldo Akhir</p>
            <p
              className={`font-mono text-2xl font-extrabold tabular-nums ${
                sim.meanR >= 0 ? 'text-emerald-500' : 'text-red-500'
              }`}
            >
              {formatAccountMoney(sim.endBalance, currency)}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          <label className="space-y-1.5">
            <div className="flex justify-between text-xs">
              <span className="text-neutral-500 dark:text-neutral-400">Asumsi Winrate</span>
              <span className="font-mono font-bold text-emerald-500">{simWinrate}%</span>
            </div>
            <input
              type="range"
              min={15}
              max={85}
              value={simWinrate}
              onChange={(e) => setSimWinrate(Number(e.target.value))}
              className="w-full accent-emerald-500"
            />
          </label>
          <label className="space-y-1.5">
            <div className="flex justify-between text-xs">
              <span className="text-neutral-500 dark:text-neutral-400">Rata-rata Risk:Reward</span>
              <span className="font-mono font-bold text-emerald-500">1:{simRr.toFixed(1)}</span>
            </div>
            <input
              type="range"
              min={0.5}
              max={5}
              step={0.1}
              value={simRr}
              onChange={(e) => setSimRr(Number(e.target.value))}
              className="w-full accent-emerald-500"
            />
          </label>
          <label className="space-y-1.5">
            <div className="flex justify-between text-xs">
              <span className="text-neutral-500 dark:text-neutral-400">Risiko per Trade</span>
              <span className="font-mono font-bold text-orange-500">{simRiskPct.toFixed(1)}%</span>
            </div>
            <input
              type="range"
              min={0.2}
              max={5}
              step={0.1}
              value={simRiskPct}
              onChange={(e) => setSimRiskPct(Number(e.target.value))}
              className="w-full accent-orange-500"
            />
          </label>
          <label className="space-y-1.5">
            <div className="flex justify-between text-xs">
              <span className="text-neutral-500 dark:text-neutral-400">Jumlah Transaksi</span>
              <span className="font-mono font-bold text-orange-500">{simTrades}</span>
            </div>
            <input
              type="range"
              min={10}
              max={150}
              step={5}
              value={simTrades}
              onChange={(e) => setSimTrades(Number(e.target.value))}
              className="w-full accent-orange-500"
            />
          </label>
        </div>

        <svg viewBox={`0 0 ${w} ${h}`} className="w-full h-52 overflow-visible">
          <path
            d={pathD}
            fill="none"
            stroke={sim.meanR >= 0 ? '#10b981' : '#ef4444'}
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </div>
    </div>
  );
}
