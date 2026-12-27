import { useMemo, useState } from 'react';
import { ShieldAlert, TrendingUp } from 'lucide-react';
import type {
  CategorySummary,
  CurrencyCode,
  PairSummary,
  PortfolioStats,
} from '../../types/trading';
import { formatAccountMoney, normalCdf, streakProbability } from '../../utils/format';

interface ProbabilityPanelProps {
  stats: PortfolioStats;
  pairBreakdown: PairSummary[];
  strategyBreakdown: CategorySummary[];
  currency: CurrencyCode;
}

export function ProbabilityPanel({
  stats,
  pairBreakdown,
  strategyBreakdown,
  currency,
}: ProbabilityPanelProps) {
  const defaultWinrate = stats.closedTrades >= 5 ? Math.round(stats.winrate) : 50;
  const defaultRr = stats.closedTrades >= 5 && stats.averageRr > 0 ? Math.min(5, Math.max(0.5, Number(stats.averageRr.toFixed(1)))) : 2.0;

  const [winratePct, setWinratePct] = useState(defaultWinrate);
  const [rr, setRr] = useState(defaultRr);
  const [riskPct, setRiskPct] = useState(1.0);
  const [numTrades, setNumTrades] = useState(50);
  const [targetPct, setTargetPct] = useState(15);

  const p = winratePct / 100;
  const q = 1 - p;

  const analysis = useMemo(() => {
    const start = Math.max(10, stats.startingBalance || 1000);
    const meanR = p * rr - q;
    const varR = p * Math.pow(rr - meanR, 2) + q * Math.pow(-1 - meanR, 2);
    const sdR = Math.sqrt(Math.max(varR, 0.0001));

    const totalMeanR = numTrades * meanR;
    const totalSdR = Math.sqrt(numTrades) * sdR;

    const probProfit = totalSdR > 0 ? normalCdf(totalMeanR / totalSdR) * 100 : totalMeanR > 0 ? 100 : 0;
    const targetR = targetPct / Math.max(riskPct, 0.1);
    const probTarget =
      totalSdR > 0 ? normalCdf((totalMeanR - targetR) / totalSdR) * 100 : totalMeanR >= targetR ? 100 : 0;
    const probLoss = Math.max(0, 100 - probProfit);

    const points = Array.from({ length: 21 }, (_, idx) => {
      const n = Math.round((idx / 20) * numTrades);
      const mu = n * meanR;
      const sigma = Math.sqrt(n) * sdR;
      return {
        n,
        expected: start * (1 + (mu * riskPct) / 100),
        optimistic: start * (1 + ((mu + sigma) * riskPct) / 100),
        conservative: Math.max(0, start * (1 + ((mu - sigma) * riskPct) / 100)),
      };
    });

    const losingStreaks = [2, 3, 4, 5, 6, 7, 8, 9, 10].map((k) => ({
      len: k,
      prob: streakProbability(q, k, numTrades),
      drawdownPct: (1 - Math.pow(1 - riskPct / 100, k)) * 100,
    }));

    const winningStreaks = [2, 3, 4, 5].map((k) => ({
      len: k,
      prob: streakProbability(p, k, numTrades),
    }));

    const last = points[points.length - 1];
    return {
      meanR,
      probProfit,
      probTarget,
      probLoss,
      points,
      losingStreaks,
      winningStreaks,
      expectedEnd: last.expected,
      optimisticEnd: last.optimistic,
      conservativeEnd: last.conservative,
    };
  }, [p, q, rr, riskPct, numTrades, targetPct, stats.startingBalance]);

  // SVG Fan Chart
  const w = 720;
  const h = 230;
  const padX = 28;
  const padY = 20;
  const allVals = analysis.points.flatMap((pt) => [pt.optimistic, pt.conservative, pt.expected]);
  const minV = Math.min(...allVals);
  const maxV = Math.max(...allVals);
  const span = Math.max(maxV - minV, 1);
  const sx = (i: number) => padX + (i / (analysis.points.length - 1)) * (w - padX * 2);
  const sy = (v: number) => padY + (1 - (v - minV) / span) * (h - padY * 2);

  const lineOpt = analysis.points.map((pt, i) => `${i === 0 ? 'M' : 'L'} ${sx(i)} ${sy(pt.optimistic)}`).join(' ');
  const lineExp = analysis.points.map((pt, i) => `${i === 0 ? 'M' : 'L'} ${sx(i)} ${sy(pt.expected)}`).join(' ');
  const lineCon = analysis.points.map((pt, i) => `${i === 0 ? 'M' : 'L'} ${sx(i)} ${sy(pt.conservative)}`).join(' ');
  const bandD = `${lineOpt} ${[...analysis.points]
    .reverse()
    .map((pt, i) => `L ${sx(analysis.points.length - 1 - i)} ${sy(pt.conservative)}`)
    .join(' ')} Z`;

  return (
    <div className="space-y-6">
      {/* Top 3 Probability KPIs */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-5">
          <p className="text-xs font-medium text-emerald-700 dark:text-emerald-300">
            Peluang Profit (di atas modal)
          </p>
          <p className="mt-2 font-mono text-3xl font-extrabold tabular-nums text-emerald-600 dark:text-emerald-400">
            {analysis.probProfit.toFixed(1)}%
          </p>
          <p className="mt-1 text-[11px] text-neutral-600 dark:text-neutral-400">
            Dalam {numTrades} transaksi berikutnya
          </p>
        </div>

        <div className="rounded-xl border border-orange-500/30 bg-orange-500/10 p-5">
          <p className="text-xs font-medium text-orange-700 dark:text-orange-300">
            Peluang Capai Target +{targetPct}%
          </p>
          <p className="mt-2 font-mono text-3xl font-extrabold tabular-nums text-orange-600 dark:text-orange-400">
            {analysis.probTarget.toFixed(1)}%
          </p>
          <p className="mt-1 text-[11px] text-neutral-600 dark:text-neutral-400">
            Expectancy: {analysis.meanR >= 0 ? '+' : ''}
            {analysis.meanR.toFixed(2)}R / trade
          </p>
        </div>

        <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-5">
          <p className="text-xs font-medium text-red-700 dark:text-red-300">
            Peluang Rugi (di bawah modal)
          </p>
          <p className="mt-2 font-mono text-3xl font-extrabold tabular-nums text-red-600 dark:text-red-400">
            {analysis.probLoss.toFixed(1)}%
          </p>
          <p className="mt-1 text-[11px] text-neutral-600 dark:text-neutral-400">
            Risiko {riskPct.toFixed(1)}% per posisi
          </p>
        </div>
      </div>

      {/* Sliders + Fan Chart */}
      <div className="rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#111113] p-5 space-y-6">
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-5">
          <label className="block space-y-1.5">
            <div className="flex justify-between text-xs">
              <span className="text-neutral-500 dark:text-neutral-400">Winrate</span>
              <span className="font-mono font-bold text-orange-500">{winratePct}%</span>
            </div>
            <input
              type="range"
              min={15}
              max={85}
              value={winratePct}
              onChange={(e) => setWinratePct(Number(e.target.value))}
              className="w-full accent-orange-600"
            />
          </label>

          <label className="block space-y-1.5">
            <div className="flex justify-between text-xs">
              <span className="text-neutral-500 dark:text-neutral-400">Avg Risk:Reward</span>
              <span className="font-mono font-bold text-orange-500">1:{rr.toFixed(1)}</span>
            </div>
            <input
              type="range"
              min={0.5}
              max={5}
              step={0.1}
              value={rr}
              onChange={(e) => setRr(Number(e.target.value))}
              className="w-full accent-orange-600"
            />
          </label>

          <label className="block space-y-1.5">
            <div className="flex justify-between text-xs">
              <span className="text-neutral-500 dark:text-neutral-400">Risiko / Trade</span>
              <span className="font-mono font-bold text-orange-500">{riskPct.toFixed(1)}%</span>
            </div>
            <input
              type="range"
              min={0.2}
              max={5}
              step={0.1}
              value={riskPct}
              onChange={(e) => setRiskPct(Number(e.target.value))}
              className="w-full accent-orange-600"
            />
          </label>

          <label className="block space-y-1.5">
            <div className="flex justify-between text-xs">
              <span className="text-neutral-500 dark:text-neutral-400">Jumlah Trade</span>
              <span className="font-mono font-bold text-orange-500">{numTrades}</span>
            </div>
            <input
              type="range"
              min={10}
              max={200}
              step={5}
              value={numTrades}
              onChange={(e) => setNumTrades(Number(e.target.value))}
              className="w-full accent-orange-600"
            />
          </label>

          <label className="block space-y-1.5">
            <div className="flex justify-between text-xs">
              <span className="text-neutral-500 dark:text-neutral-400">Target Profit</span>
              <span className="font-mono font-bold text-emerald-500">+{targetPct}%</span>
            </div>
            <input
              type="range"
              min={5}
              max={100}
              step={5}
              value={targetPct}
              onChange={(e) => setTargetPct(Number(e.target.value))}
              className="w-full accent-emerald-500"
            />
          </label>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 text-xs">
          <div className="rounded-lg border border-emerald-500/20 bg-emerald-500/5 px-4 py-2.5 flex items-center justify-between">
            <span className="text-neutral-600 dark:text-neutral-400">Optimis (+1 SD)</span>
            <span className="font-mono font-bold text-emerald-500 tabular-nums">
              {formatAccountMoney(analysis.optimisticEnd, currency)}
            </span>
          </div>
          <div className="rounded-lg border border-orange-500/20 bg-orange-500/5 px-4 py-2.5 flex items-center justify-between">
            <span className="text-neutral-600 dark:text-neutral-400">Ekspektasi Rata-rata</span>
            <span className="font-mono font-bold text-orange-500 tabular-nums">
              {formatAccountMoney(analysis.expectedEnd, currency)}
            </span>
          </div>
          <div className="rounded-lg border border-neutral-300 dark:border-neutral-700 bg-neutral-50 dark:bg-[#090909] px-4 py-2.5 flex items-center justify-between">
            <span className="text-neutral-600 dark:text-neutral-400">Konservatif (-1 SD)</span>
            <span className="font-mono font-bold text-neutral-900 dark:text-white tabular-nums">
              {formatAccountMoney(analysis.conservativeEnd, currency)}
            </span>
          </div>
        </div>

        <svg viewBox={`0 0 ${w} ${h}`} className="w-full h-56 overflow-visible">
          <path d={bandD} fill="#ea580c" fillOpacity="0.12" />
          <path d={lineOpt} fill="none" stroke="#10b981" strokeWidth="2" strokeDasharray="5 4" />
          <path d={lineExp} fill="none" stroke="#f97316" strokeWidth="3" />
          <path d={lineCon} fill="none" stroke="#a3a3a3" strokeWidth="2" strokeDasharray="4 4" />
        </svg>
      </div>

      {/* Losing & Winning Streaks */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="lg:col-span-7 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#111113] p-5">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <h3 className="font-display text-base font-bold text-neutral-900 dark:text-white">
              Probabilitas Loss Beruntun (Losing Streak)
            </h3>
            <span className="text-[11px] font-mono text-neutral-500 dark:text-neutral-400">
              Risiko/Trade: {riskPct.toFixed(1)}%
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-neutral-200 dark:border-neutral-800 text-neutral-500 dark:text-neutral-400">
                <tr>
                  <th className="py-2 font-medium">Streak Loss</th>
                  <th className="py-2 font-medium">Peluang (N={numTrades})</th>
                  <th className="py-2 text-right font-medium">Est. Drawdown</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-200 dark:divide-neutral-800/70">
                {analysis.losingStreaks.map((row) => (
                  <tr key={row.len}>
                    <td className="py-2 font-mono font-bold text-red-500">{row.len}x Loss Beruntun</td>
                    <td className="py-2 font-mono tabular-nums text-neutral-700 dark:text-neutral-200">
                      <div className="flex items-center gap-3">
                        <span className="w-12">{row.prob.toFixed(1)}%</span>
                        <div className="h-1.5 flex-1 max-w-[140px] rounded-full bg-neutral-100 dark:bg-neutral-800 overflow-hidden">
                          <div
                            className="h-full bg-red-500 rounded-full"
                            style={{ width: `${Math.max(2, row.prob)}%` }}
                          />
                        </div>
                      </div>
                    </td>
                    <td className="py-2 text-right font-mono font-bold tabular-nums text-neutral-900 dark:text-white">
                      -{row.drawdownPct.toFixed(1)}%
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="lg:col-span-5 space-y-6">
          <div className="rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#111113] p-5">
            <h3 className="font-display text-base font-bold text-neutral-900 dark:text-white mb-4 flex items-center gap-2">
              <TrendingUp className="h-4 w-4 text-emerald-500" />
              <span>Probabilitas Win Beruntun</span>
            </h3>
            <div className="space-y-3">
              {analysis.winningStreaks.map((wRow) => (
                <div key={wRow.len} className="space-y-1">
                  <div className="flex justify-between text-xs">
                    <span className="font-mono font-semibold text-emerald-500">
                      {wRow.len}x Win Beruntun
                    </span>
                    <span className="font-mono font-bold tabular-nums text-neutral-900 dark:text-white">
                      {wRow.prob.toFixed(1)}%
                    </span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-neutral-100 dark:bg-neutral-800 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-emerald-500"
                      style={{ width: `${Math.max(2, wRow.prob)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-xl border border-orange-500/30 bg-orange-500/10 p-5">
            <div className="flex items-start gap-3">
              <ShieldAlert className="h-5 w-5 shrink-0 text-orange-500 mt-0.5" />
              <div>
                <h4 className="font-display text-sm font-bold text-neutral-900 dark:text-white">
                  Saran Disiplin NMC FX
                </h4>
                <p className="mt-1.5 text-xs leading-relaxed text-neutral-700 dark:text-neutral-300">
                  Dengan risiko {riskPct.toFixed(1)}% per posisi, 5x loss beruntun hanya menurunkan modal sekitar{' '}
                  <strong>{((1 - Math.pow(1 - riskPct / 100, 5)) * 100).toFixed(1)}%</strong>. Hindari balas dendam (revenge trading) saat drawdown dan pertahankan lot konstan.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Edge per Pair & Strategy */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#111113] p-5">
          <h3 className="font-display text-base font-bold text-neutral-900 dark:text-white mb-3">
            Probabilitas &amp; Edge per Pair
          </h3>
          {pairBreakdown.length === 0 ? (
            <p className="text-xs text-neutral-500 py-4">Catat trade terlebih dahulu untuk melihat edge tiap pair.</p>
          ) : (
            <div className="space-y-2.5">
              {pairBreakdown.map((pr) => (
                <div
                  key={pr.pair}
                  className="flex items-center justify-between rounded-lg border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-[#090909] px-3.5 py-2.5 text-xs"
                >
                  <div>
                    <span className="font-mono font-bold text-neutral-900 dark:text-white">{pr.pair}</span>
                    <span className="ml-2 text-neutral-500">
                      {pr.trades} trd · WR {pr.winrate.toFixed(0)}%
                    </span>
                  </div>
                  <span
                    className={`font-mono font-bold tabular-nums ${
                      pr.expectancy >= 0 ? 'text-emerald-500' : 'text-red-500'
                    }`}
                  >
                    {formatAccountMoney(pr.expectancy, currency, true)}/trd
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#111113] p-5">
          <h3 className="font-display text-base font-bold text-neutral-900 dark:text-white mb-3">
            Probabilitas &amp; Edge per Strategi
          </h3>
          {strategyBreakdown.length === 0 ? (
            <p className="text-xs text-neutral-500 py-4">Catat trade terlebih dahulu untuk melihat edge tiap strategi.</p>
          ) : (
            <div className="space-y-2.5">
              {strategyBreakdown.map((st) => (
                <div
                  key={st.label}
                  className="flex items-center justify-between rounded-lg border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-[#090909] px-3.5 py-2.5 text-xs"
                >
                  <div className="min-w-0 pr-2">
                    <span className="font-semibold text-neutral-900 dark:text-white truncate block">
                      {st.label}
                    </span>
                    <span className="text-[11px] text-neutral-500">
                      {st.trades} trd · WR {st.winrate.toFixed(0)}%
                    </span>
                  </div>
                  <span
                    className={`font-mono font-bold tabular-nums whitespace-nowrap ${
                      st.expectancy >= 0 ? 'text-emerald-500' : 'text-red-500'
                    }`}
                  >
                    {formatAccountMoney(st.expectancy, currency, true)}/trd
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
