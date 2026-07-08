import React, { useState, useEffect, useMemo } from 'react';
import { useSearch, useNavigate } from '@tanstack/react-router';
import { useTranslation, Trans } from 'react-i18next';
import { useQuery } from '@tanstack/react-query';
import { 
  Award, 
  Flame, 
  Sparkles, 
  Copy, 
  Check, 
  SlidersHorizontal,
  Coins,
  Percent,
  Compass,
  X
} from 'lucide-react';

interface NumberStat {
  number: string;
  count: number;
  percent: number;
  gap: number;
  isKep: boolean;
  sum: number;
}

interface DigitStat {
  digit: string;
  count: number;
  percent: number;
}

interface SumStat {
  sum: number;
  count: number;
  percent: number;
}

interface AnalyticsData {
  totalDrawings: number;
  totalTailsCount: number;
  numberStats: NumberStat[];
  headStats: DigitStat[];
  tailStats: DigitStat[];
  sumStats: SumStat[];
  kepStats: NumberStat[];
  ganStats: NumberStat[];
}

export function SuggestionsPage() {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const searchParams = useSearch({ strict: false }) as Record<string, string>;

  // Format date dynamically based on active language (vi: DD/MM/YYYY)
  const formatDate = (dateStr: string) => {
    if (!dateStr) return '';
    if (i18n.language === 'vi') {
      const parts = dateStr.split('-');
      if (parts.length === 3) {
        return `${parts[2]}/${parts[1]}/${parts[0]}`;
      }
    }
    return dateStr;
  };

  // Sidebar shared filters
  const region = searchParams.region || '';
  const province = searchParams.province || '';
  const startDate = searchParams.startDate || '';
  const endDate = searchParams.endDate || '';

  // Page specific state
  const [targetPrize, setTargetPrize] = useState<string>('DB');
  const [strategy, setStrategy] = useState<'hot' | 'gan' | 'sums' | 'lucky'>('hot');
  const [budget, setBudget] = useState<number>(100000);
  const [payoutRate, setPayoutRate] = useState<number>(99);
  const [copied, setCopied] = useState<boolean>(false);
  const [luckySeed, setLuckySeed] = useState<number>(0);
  const [activeHistoryNumber, setActiveHistoryNumber] = useState<string | null>(null);

  // Fetch available prizes for current region to let user pick target
  const { data: availablePrizes = [] } = useQuery<string[]>({
    queryKey: ['prizes', region],
    queryFn: async () => {
      const url = region ? `/api/prizes?region=${region}` : '/api/prizes';
      const res = await fetch(url);
      if (!res.ok) throw new Error('Failed to fetch prizes');
      const prizes = await res.json() as string[];
      // If DB is in list, make sure it is first, else sort
      return prizes.sort((a, b) => {
        if (a === 'DB') return -1;
        if (b === 'DB') return 1;
        return a.localeCompare(b);
      });
    }
  });

  // Keep targetPrize in sync if availablePrizes changes and targetPrize is not in it
  useEffect(() => {
    if (availablePrizes.length > 0 && !availablePrizes.includes(targetPrize)) {
      setTargetPrize(availablePrizes[0]);
    }
  }, [availablePrizes, targetPrize]);

  // Fetch analytics specifically filtered by the selected targetPrize!
  const { data: analytics, isLoading } = useQuery<AnalyticsData>({
    queryKey: ['analytics', { region, province, startDate, endDate, targetPrize }],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (region) params.append('region', region);
      if (province) params.append('province', province);
      if (startDate) params.append('startDate', startDate);
      if (endDate) params.append('endDate', endDate);
      if (targetPrize) params.append('prizeNames', targetPrize);

      const res = await fetch(`/api/analytics?${params.toString()}`);
      if (!res.ok) throw new Error('Failed to fetch target analytics');
      return res.json() as Promise<AnalyticsData>;
    }
  });

  // Fetch winning history details for selected number and target prize
  const { data: winningHistory = [], isLoading: isLoadingHistory } = useQuery<Array<{
    id: number;
    region: string;
    province: string;
    date: string;
    prize_name: string;
    value: string;
  }>>({
    queryKey: ['winning-history', { region, province, startDate, endDate, targetPrize, activeHistoryNumber }],
    queryFn: async () => {
      if (!activeHistoryNumber) return [];
      const params = new URLSearchParams({
        prizeName: targetPrize,
        number: activeHistoryNumber
      });
      if (region) params.append('region', region);
      if (province) params.append('province', province);
      if (startDate) params.append('startDate', startDate);
      if (endDate) params.append('endDate', endDate);

      const res = await fetch(`/api/winning-history?${params.toString()}`);
      if (!res.ok) throw new Error('Failed to fetch winning history');
      return res.json();
    },
    enabled: !!activeHistoryNumber
  });

  // Suggestion strategies computation
  const suggestions = useMemo(() => {
    if (!analytics || analytics.totalDrawings === 0) return [];

    switch (strategy) {
      case 'hot':
        // Hot Streak: Top 10 by appearance count
        return [...analytics.numberStats]
          .sort((a, b) => b.count - a.count)
          .slice(0, 10)
          .map(item => item.number);

      case 'gan':
        // Gan Hunter: Top 10 by gap size
        return [...analytics.numberStats]
          .sort((a, b) => b.gap - a.gap)
          .slice(0, 10)
          .map(item => item.number);

      case 'sums': {
        // Balanced Sums: Find top 2 hottest sum values (digits sum % 10), then suggest top numbers matching these sums
        const hotSums = [...analytics.sumStats]
          .sort((a, b) => b.count - a.count)
          .slice(0, 2)
          .map(s => s.sum);

        return [...analytics.numberStats]
          .filter(item => hotSums.includes(item.sum))
          .sort((a, b) => b.count - a.count)
          .slice(0, 10)
          .map(item => item.number);
      }

      case 'lucky': {
        // Lucky Weight: Weighted random selection based on frequency
        // We use luckySeed to trigger re-rolling
        const list = [...analytics.numberStats];
        const totalWeight = list.reduce((sum, item) => sum + item.count + 1, 0); // add 1 to ensure even 0-freq numbers have chance
        
        const selected = new Set<string>();
        let safetyCounter = 0;
        while (selected.size < 10 && safetyCounter < 500) {
          safetyCounter++;
          let rnd = Math.random() * totalWeight;
          for (const item of list) {
            rnd -= (item.count + 1);
            if (rnd <= 0) {
              selected.add(item.number);
              break;
            }
          }
        }

        // fallback if safety hits
        if (selected.size < 10) {
          list.slice(0, 10).forEach(item => selected.add(item.number));
        }

        return Array.from(selected).sort((a, b) => a.localeCompare(b));
      }

      default:
        return [];
    }
  }, [analytics, strategy, luckySeed]);

  // Compute exact historical win rate for the selected suggestion set
  const winProbability = useMemo(() => {
    if (!analytics || analytics.totalDrawings === 0 || suggestions.length === 0) return 0;
    
    // Sum the occurrence count of our suggestions
    const matchedCount = analytics.numberStats
      .filter(item => suggestions.includes(item.number))
      .reduce((sum, item) => sum + item.count, 0);

    // Estimate win chance as (Total matched occurrences / Total Drawings) * 100
    // Capped at 100
    const probability = (matchedCount / analytics.totalDrawings) * 100;
    return Math.min(100, parseFloat(probability.toFixed(2)));
  }, [analytics, suggestions]);

  const handleCopy = () => {
    if (suggestions.length === 0) return;
    navigator.clipboard.writeText(suggestions.join(', '));
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleReRoll = () => {
    setLuckySeed(prev => prev + 1);
  };

  // Get style configs per strategy
  const config = useMemo(() => {
    switch (strategy) {
      case 'hot':
        return {
          color: 'neon-cyan',
          glowClass: 'text-glow-cyan shadow-neon-cyan border-neon-cyan bg-neon-cyan/10 text-neon-cyan',
          badgeClass: 'bg-neon-cyan/10 border-neon-cyan/20 text-neon-cyan'
        };
      case 'gan':
        return {
          color: 'neon-pink',
          glowClass: 'text-glow-pink shadow-neon-pink border-neon-pink bg-neon-pink/10 text-neon-pink',
          badgeClass: 'bg-neon-pink/10 border-neon-pink/20 text-neon-pink'
        };
      case 'sums':
        return {
          color: 'neon-gold',
          glowClass: 'text-glow-gold shadow-neon-gold border-neon-gold bg-neon-gold/10 text-neon-gold',
          badgeClass: 'bg-neon-gold/10 border-neon-gold/20 text-neon-gold'
        };
      case 'lucky':
        return {
          color: 'neon-purple',
          glowClass: 'text-glow-purple shadow-neon-purple border-neon-purple bg-neon-purple/10 text-neon-purple',
          badgeClass: 'bg-neon-purple/10 border-neon-purple/20 text-neon-purple'
        };
    }
  }, [strategy]);

  // Simulator results
  const betPerNumber = useMemo(() => {
    if (suggestions.length === 0) return 0;
    return Math.floor(budget / suggestions.length);
  }, [budget, suggestions]);

  const totalCost = betPerNumber * suggestions.length;
  const potentialPayout = betPerNumber * payoutRate;
  const netProfit = potentialPayout - totalCost;

  if (isLoading) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center min-h-[450px] bg-bg-surface-glass backdrop-blur-xl border border-white/5 rounded-2xl p-8">
        <div className="w-12 h-12 rounded-full border-[3px] border-white/5 border-t-neon-cyan animate-spin"></div>
        <p className="text-sm mt-4 text-text-secondary font-medium animate-pulse-slow">{t('loader_analyzing')}</p>
      </div>
    );
  }

  const noData = !analytics || analytics.totalDrawings === 0;

  return (
    <div className="flex flex-col gap-6">
      {/* HEADER SECTION */}
      <div className="bg-bg-surface-glass backdrop-blur-xl border border-white/5 rounded-2xl p-6 hover:border-white/10 transition-all duration-300">
        <h3 className="text-lg font-bold text-text-primary flex items-center gap-2">
          <Award className="text-neon-cyan text-glow-cyan" size={20} />
          {t('suggestions_title')}
        </h3>
        <p className="text-xs text-text-secondary mt-1">{t('suggestions_desc')}</p>
      </div>

      {noData ? (
        <div className="bg-bg-surface-glass backdrop-blur-xl border border-white/5 rounded-2xl shadow-xl p-10 text-center flex flex-col items-center justify-center min-h-[400px]">
          <div className="w-16 h-16 bg-neon-pink/10 border border-neon-pink/20 rounded-2xl flex items-center justify-center mb-6 animate-pulse-slow">
            <Coins size={32} className="text-neon-pink text-glow-pink" />
          </div>
          <h3 className="text-lg font-bold text-text-primary">{t('no_data_title')}</h3>
          <p className="text-sm text-text-secondary mt-2 max-w-sm leading-relaxed">
            <Trans i18nKey="no_data_desc">
              Use the <span className="font-semibold text-neon-green">Crawler Engine</span> on the sidebar to fetch results from the past 100 days to begin analysis.
            </Trans>
          </p>
        </div>
      ) : (
        <>
          {/* TARGET PRIZE SELECTOR */}
          <div className="bg-bg-surface-glass backdrop-blur-xl border border-white/5 rounded-2xl p-5 hover:border-white/10 transition-all duration-300">
            <span className="text-xs font-bold text-text-secondary uppercase tracking-wider block mb-3">
              {t('label_target_prize')}
            </span>
            <div className="flex flex-wrap gap-2">
              {availablePrizes.map((prize) => (
                <button
                  key={prize}
                  onClick={() => setTargetPrize(prize)}
                  className={`px-4 py-2.5 rounded-xl border text-xs font-bold transition-all duration-300 flex items-center gap-1.5 cursor-pointer ${
                    targetPrize === prize
                      ? 'bg-gradient-to-tr from-neon-cyan to-neon-green text-bg-dark border-transparent shadow-lg shadow-neon-cyan/25 scale-105 font-black'
                      : 'bg-black/40 border-white/5 text-text-secondary hover:text-text-primary hover:border-white/10'
                  }`}
                >
                  <Award size={13} className={targetPrize === prize ? 'text-bg-dark font-black' : 'text-text-secondary'} />
                  {prize === 'DB' ? 'Giải Đặc Biệt (DB)' : `Giải ${prize}`}
                </button>
              ))}
            </div>
          </div>

          {/* STRATEGY CARD SELECTOR */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* Hot Streak */}
            <div 
              onClick={() => setStrategy('hot')}
              className={`p-5 rounded-2xl border backdrop-blur-xl cursor-pointer transition-all duration-300 hover:scale-[1.02] flex flex-col justify-between ${
                strategy === 'hot'
                  ? 'bg-neon-cyan/5 border-neon-cyan/40 shadow-lg shadow-neon-cyan/5'
                  : 'bg-bg-surface-glass border-white/5 hover:border-white/10'
              }`}
            >
              <div>
                <div className="flex items-center justify-between mb-3">
                  <span className="text-sm font-bold text-text-primary flex items-center gap-2">
                    <Flame className="text-neon-cyan" size={16} />
                    {t('strat_hot')}
                  </span>
                  <div className={`w-2 h-2 rounded-full ${strategy === 'hot' ? 'bg-neon-cyan animate-pulse' : 'bg-white/10'}`} />
                </div>
                <p className="text-xs text-text-secondary leading-relaxed">{t('strat_hot_desc')}</p>
              </div>
            </div>

            {/* Gan Hunter */}
            <div 
              onClick={() => setStrategy('gan')}
              className={`p-5 rounded-2xl border backdrop-blur-xl cursor-pointer transition-all duration-300 hover:scale-[1.02] flex flex-col justify-between ${
                strategy === 'gan'
                  ? 'bg-neon-pink/5 border-neon-pink/40 shadow-lg shadow-neon-pink/5'
                  : 'bg-bg-surface-glass border-white/5 hover:border-white/10'
              }`}
            >
              <div>
                <div className="flex items-center justify-between mb-3">
                  <span className="text-sm font-bold text-text-primary flex items-center gap-2">
                    <Compass className="text-neon-pink" size={16} />
                    {t('strat_gan')}
                  </span>
                  <div className={`w-2 h-2 rounded-full ${strategy === 'gan' ? 'bg-neon-pink animate-pulse' : 'bg-white/10'}`} />
                </div>
                <p className="text-xs text-text-secondary leading-relaxed">{t('strat_gan_desc')}</p>
              </div>
            </div>

            {/* Balanced Sums */}
            <div 
              onClick={() => setStrategy('sums')}
              className={`p-5 rounded-2xl border backdrop-blur-xl cursor-pointer transition-all duration-300 hover:scale-[1.02] flex flex-col justify-between ${
                strategy === 'sums'
                  ? 'bg-neon-gold/5 border-neon-gold/40 shadow-lg shadow-neon-gold/5'
                  : 'bg-bg-surface-glass border-white/5 hover:border-white/10'
              }`}
            >
              <div>
                <div className="flex items-center justify-between mb-3">
                  <span className="text-sm font-bold text-text-primary flex items-center gap-2">
                    <SlidersHorizontal className="text-neon-gold" size={16} />
                    {t('strat_sums')}
                  </span>
                  <div className={`w-2 h-2 rounded-full ${strategy === 'sums' ? 'bg-neon-gold animate-pulse' : 'bg-white/10'}`} />
                </div>
                <p className="text-xs text-text-secondary leading-relaxed">{t('strat_sums_desc')}</p>
              </div>
            </div>

            {/* Lucky Weight */}
            <div 
              onClick={() => setStrategy('lucky')}
              className={`p-5 rounded-2xl border backdrop-blur-xl cursor-pointer transition-all duration-300 hover:scale-[1.02] flex flex-col justify-between ${
                strategy === 'lucky'
                  ? 'bg-neon-purple/5 border-neon-purple/40 shadow-lg shadow-neon-purple/5'
                  : 'bg-bg-surface-glass border-white/5 hover:border-white/10'
              }`}
            >
              <div>
                <div className="flex items-center justify-between mb-3">
                  <span className="text-sm font-bold text-text-primary flex items-center gap-2">
                    <Sparkles className="text-neon-purple" size={16} />
                    {t('strat_lucky')}
                  </span>
                  <div className={`w-2 h-2 rounded-full ${strategy === 'lucky' ? 'bg-neon-purple animate-pulse' : 'bg-white/10'}`} />
                </div>
                <p className="text-xs text-text-secondary leading-relaxed">{t('strat_lucky_desc')}</p>
              </div>
            </div>
          </div>

          {/* MAIN GRID */}
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
            
            {/* MATRIX BOARD (7/12 width) */}
            <div className="xl:col-span-7 bg-bg-surface-glass backdrop-blur-xl border border-white/5 rounded-2xl p-6 hover:border-white/10 transition-all duration-300">
              <div className="flex justify-between items-center border-b border-white/5 pb-4 mb-5">
                <div>
                  <h4 className="text-sm font-bold text-text-primary">{t('matrix_title')}</h4>
                  <p className="text-xs text-text-secondary mt-0.5">{t('matrix_desc')}</p>
                </div>
                {strategy === 'lucky' && (
                  <button
                    onClick={handleReRoll}
                    className="px-3 py-1.5 bg-neon-purple/10 hover:bg-neon-purple/20 border border-neon-purple/30 text-neon-purple rounded-lg text-xs font-bold transition-all duration-200 flex items-center gap-1 cursor-pointer"
                  >
                    <Sparkles size={12} />
                    Re-roll
                  </button>
                )}
              </div>

              {/* Number Board Grid */}
              <div className="grid grid-cols-10 gap-1.5 md:gap-2">
                {Array.from({ length: 100 }).map((_, i) => {
                  const numStr = String(i).padStart(2, '0');
                  const isSuggested = suggestions.includes(numStr);
                  
                  return (
                    <div
                      key={numStr}
                      onClick={() => setActiveHistoryNumber(numStr)}
                      className={`aspect-square rounded-lg flex flex-col items-center justify-center text-xs md:text-sm font-black border transition-all duration-300 select-none relative cursor-pointer hover:scale-105 active:scale-95 ${
                        isSuggested
                          ? config.glowClass + ' scale-105 z-10 shadow-md'
                          : activeHistoryNumber === numStr
                            ? 'bg-white/10 border-white/30 text-text-primary'
                            : 'bg-black/30 border-white/5 text-text-secondary hover:border-white/15 hover:bg-white/[0.02]'
                      }`}
                    >
                      {numStr}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* PANEL INFO & SIMULATOR (5/12 width) */}
            <div className="xl:col-span-5 flex flex-col gap-6">
              
              {/* SUGGESTION DETAILS */}
              <div className="bg-bg-surface-glass backdrop-blur-xl border border-white/5 rounded-2xl p-6 hover:border-white/10 transition-all duration-300">
                <div className="flex justify-between items-center mb-4">
                  <h4 className="text-sm font-bold text-text-primary uppercase tracking-wider">
                    Suggestions
                  </h4>
                  <button
                    onClick={handleCopy}
                    className="px-3 py-1.5 bg-white/5 border border-white/5 text-text-primary rounded-lg text-xs font-semibold hover:bg-white/10 hover:border-white/10 transition-all duration-200 flex items-center gap-1.5 cursor-pointer"
                  >
                    {copied ? <Check size={12} className="text-neon-green" /> : <Copy size={12} />}
                    {copied ? t('copied_success') : t('btn_copy_suggestions')}
                  </button>
                </div>

                <div className="flex flex-wrap gap-2 mb-4">
                  {suggestions.map(num => (
                    <button 
                      key={num} 
                      onClick={() => setActiveHistoryNumber(num)}
                      className={`px-3 py-1.5 rounded-xl border text-base font-black tracking-wide shadow-sm hover:scale-105 active:scale-95 transition-all duration-300 cursor-pointer ${
                        activeHistoryNumber === num
                          ? `bg-${config.color} border-${config.color} text-bg-dark font-black shadow-md`
                          : config.badgeClass
                      }`}
                    >
                      {num}
                    </button>
                  ))}
                </div>

                {/* Win Probability Bar */}
                <div className="bg-black/25 border border-white/5 p-4 rounded-xl flex flex-col gap-2.5">
                  <div className="flex justify-between items-center">
                    <span className="text-xs text-text-secondary font-semibold flex items-center gap-1.5">
                      <Percent size={14} className="" />
                      {t('sim_win_chance')}
                    </span>
                    <span className="text-sm font-black text-glow-cyan text-neon-cyan">
                      {winProbability}%
                    </span>
                  </div>
                  <div className="h-2 w-full bg-white/5 rounded-full overflow-hidden">
                    <div 
                      className="h-full bg-gradient-to-r from-neon-cyan to-neon-green transition-all duration-500 rounded-full" 
                      style={{ width: `${winProbability}%` }}
                    />
                  </div>
                  <span className="text-[10px] text-text-muted leading-relaxed">
                    {t('sim_win_chance_desc')}
                  </span>
                </div>
              </div>

              {/* SIMULATOR */}
              <div className="bg-bg-surface-glass backdrop-blur-xl border border-white/5 rounded-2xl p-6 hover:border-white/10 transition-all duration-300 flex flex-col gap-5">
                <h4 className="text-sm font-bold text-text-primary uppercase tracking-wider flex items-center gap-1.5 border-b border-white/5 pb-3">
                  <Coins className="text-neon-gold" size={16} />
                  {t('simulator_title')}
                </h4>

                {/* Inputs */}
                <div className="grid grid-cols-2 gap-4">
                  <div className="flex flex-col gap-1.5">
                    <label className="text-[11px] text-text-secondary font-bold uppercase tracking-wider">
                      {t('sim_budget')}
                    </label>
                    <input
                      type="number"
                      value={budget}
                      onChange={e => setBudget(Math.max(0, parseInt(e.target.value) || 0))}
                      className="w-full bg-black/40 border border-white/5 focus:border-neon-cyan text-text-primary rounded-lg px-3 py-2 text-sm outline-none transition-all duration-200"
                    />
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <label className="text-[11px] text-text-secondary font-bold uppercase tracking-wider">
                      {t('sim_payout_rate')}
                    </label>
                    <input
                      type="number"
                      value={payoutRate}
                      onChange={e => setPayoutRate(Math.max(1, parseInt(e.target.value) || 0))}
                      className="w-full bg-black/40 border border-white/5 focus:border-neon-cyan text-text-primary rounded-lg px-3 py-2 text-sm outline-none transition-all duration-200"
                    />
                  </div>
                </div>

                {/* Calculations details */}
                <div className="divide-y divide-white/[0.03] text-xs">
                  <div className="py-2.5 flex justify-between">
                    <span className="text-text-secondary">{t('sim_cost_per_num')}</span>
                    <span className="font-semibold text-text-primary">
                      {betPerNumber.toLocaleString()} VND
                    </span>
                  </div>
                  <div className="py-2.5 flex justify-between">
                    <span className="text-text-secondary">{t('sim_total_cost')}</span>
                    <span className="font-semibold text-text-primary">
                      {totalCost.toLocaleString()} VND
                    </span>
                  </div>
                  <div className="py-2.5 flex justify-between">
                    <span className="text-text-secondary">{t('sim_potential_payout')}</span>
                    <span className="font-semibold text-neon-green text-glow-green">
                      {potentialPayout.toLocaleString()} VND
                    </span>
                  </div>
                  <div className="py-3 flex justify-between border-t border-white/5 items-center">
                    <span className="text-text-secondary font-bold">{t('sim_net_profit')}</span>
                    <span className={`text-sm font-black ${netProfit >= 0 ? 'text-neon-cyan text-glow-cyan' : 'text-neon-pink'}`}>
                      {netProfit >= 0 ? '+' : ''}{netProfit.toLocaleString()} VND
                    </span>
                  </div>
                </div>
              </div>

            </div>

          </div>
        </>
      )}

      {/* WINNING HISTORY MODAL */}
      {activeHistoryNumber && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-md flex items-center justify-center p-4 z-50 animate-fadeIn">
          <div className="bg-bg-surface border border-white/5 rounded-2xl w-full max-w-2xl max-h-[85vh] flex flex-col shadow-2xl overflow-hidden">
            {/* Modal Header */}
            <div className="flex justify-between items-center px-6 py-4 border-b border-white/5 bg-black/20">
              <div>
                <h3 className="text-base font-extrabold text-text-primary flex items-center gap-2">
                  <Award className="text-neon-green" size={18} />
                  {t('history_modal_title', { number: activeHistoryNumber, prize: targetPrize === 'DB' ? 'Đặc Biệt (DB)' : targetPrize })}
                </h3>
                <p className="text-xs text-text-secondary mt-0.5">{t('history_modal_desc')}</p>
              </div>
              <button 
                onClick={() => setActiveHistoryNumber(null)}
                className="p-1.5 bg-white/5 border border-white/5 hover:bg-white/10 hover:border-white/10 text-text-secondary hover:text-text-primary rounded-lg transition-all duration-200 cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>

            {/* Modal Content */}
            <div className="p-6 overflow-y-auto flex-1">
              {isLoadingHistory ? (
                <div className="flex flex-col items-center justify-center py-10">
                  <div className="w-8 h-8 rounded-full border-[2px] border-white/5 border-t-neon-green animate-spin"></div>
                </div>
              ) : winningHistory.length === 0 ? (
                <div className="text-center py-10 text-text-secondary text-sm">
                  {t('no_wins_found')}
                </div>
              ) : (
                <div className="border border-white/5 rounded-xl overflow-hidden">
                  <table className="w-full border-collapse text-left text-xs md:text-sm">
                    <thead>
                      <tr className="border-b border-white/5 bg-black/20">
                        <th className="px-4 py-3 text-text-secondary uppercase font-bold text-xs">{t('table_date')}</th>
                        <th className="px-4 py-3 text-text-secondary uppercase font-bold text-xs">{t('table_province')}</th>
                        <th className="px-4 py-3 text-text-secondary uppercase font-bold text-xs">{t('table_region')}</th>
                        <th className="px-4 py-3 text-text-secondary uppercase font-bold text-xs">{t('table_full_value')}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/[0.02]">
                      {winningHistory.map((win) => {
                        const prefix = win.value.slice(0, -2);
                        const suffix = win.value.slice(-2);
                        return (
                          <tr key={win.id} className="hover:bg-white/[0.01] transition-colors duration-200">
                            <td className="px-4 py-3.5 font-bold text-text-primary">{formatDate(win.date)}</td>
                            <td className="px-4 py-3.5 text-text-secondary font-medium">{win.province}</td>
                            <td className="px-4 py-3.5 text-text-secondary font-medium">{win.region}</td>
                            <td className="px-4 py-3.5 font-mono text-text-secondary tracking-wider text-sm">
                              {prefix}
                              <span className="text-neon-green font-black underline decoration-2 underline-offset-2 text-glow-green">
                                {suffix}
                              </span>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {/* Modal Footer */}
            <div className="px-6 py-4 border-t border-white/5 bg-black/20 flex justify-end">
              <button
                onClick={() => setActiveHistoryNumber(null)}
                className="px-4 py-2 bg-gradient-to-r from-neon-cyan to-neon-green text-bg-dark font-extrabold rounded-xl shadow-md hover:scale-105 active:scale-95 transition-all duration-200 cursor-pointer"
              >
                {t('btn_close')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
