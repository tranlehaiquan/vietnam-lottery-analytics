import React from 'react';
import { useSearch, useNavigate } from '@tanstack/react-router';
import { useTranslation, Trans } from 'react-i18next';
import { useQuery } from '@tanstack/react-query';
import { 
  Calendar, 
  AlertCircle, 
  Hash, 
  Award
} from 'lucide-react';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  Tooltip, 
  ResponsiveContainer, 
  Cell
} from 'recharts';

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

export function OverviewPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const searchParams = useSearch({ strict: false }) as Record<string, string>;

  const region = searchParams.region || '';
  const province = searchParams.province || '';
  const startDate = searchParams.startDate || '';
  const endDate = searchParams.endDate || '';
  const prizeNames = searchParams.prizeNames || '';

  const { data: analytics, isLoading } = useQuery<AnalyticsData>({
    queryKey: ['analytics', { region, province, startDate, endDate, prizeNames }],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (region) params.append('region', region);
      if (province) params.append('province', province);
      if (startDate) params.append('startDate', startDate);
      if (endDate) params.append('endDate', endDate);
      if (prizeNames) params.append('prizeNames', prizeNames);

      const res = await fetch(`/api/analytics?${params.toString()}`);
      if (!res.ok) throw new Error('Failed to fetch analytics');
      return res.json() as Promise<AnalyticsData>;
    }
  });

  const neonPalette = {
    cyan: '#00f0ff',
    green: '#00ff87',
    gold: '#ffd700',
    pink: '#ff0055',
    purple: '#9d4edd'
  };

  if (isLoading) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center min-h-[450px] bg-bg-surface-glass backdrop-blur-xl border border-white/5 rounded-2xl p-8">
        <div className="w-12 h-12 rounded-full border-[3px] border-white/5 border-t-neon-cyan animate-spin"></div>
        <p className="text-sm mt-4 text-text-secondary font-medium animate-pulse-slow">{t('loader_analyzing')}</p>
      </div>
    );
  }

  if (!analytics || analytics.totalDrawings === 0) {
    return (
      <div className="bg-bg-surface-glass backdrop-blur-xl border border-white/5 rounded-2xl shadow-xl p-10 text-center flex flex-col items-center justify-center min-h-[450px]">
        <div className="w-16 h-16 bg-neon-pink/10 border border-neon-pink/20 rounded-2xl flex items-center justify-center mb-6">
          <AlertCircle size={32} className="text-neon-pink text-glow-pink" />
        </div>
        <h3 className="text-lg font-bold text-text-primary">{t('no_data_title')}</h3>
        <p className="text-sm text-text-secondary mt-2 max-w-sm leading-relaxed">
          <Trans i18nKey="no_data_desc">
            Use the <span className="font-semibold text-neon-green">Crawler Engine</span> on the sidebar to fetch results from the past 100 days to begin analysis.
          </Trans>
        </p>
      </div>
    );
  }

  return (
    <>
      {/* STATS OVERVIEW CARDS */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-bg-surface-glass backdrop-blur-xl border border-white/5 rounded-2xl p-5 flex items-center justify-between hover:border-white/10 transition-all duration-300">
          <div>
            <span className="text-xs text-text-secondary uppercase tracking-wider font-semibold">{t('stat_total_drawings')}</span>
            <h3 className="text-3xl font-extrabold text-neon-cyan mt-1.5 text-glow-cyan">{analytics.totalDrawings}</h3>
          </div>
          <div className="p-3 bg-cyan-500/5 rounded-xl border border-cyan-500/10">
            <Calendar size={22} className="text-neon-cyan text-glow-cyan" />
          </div>
        </div>

        <div className="bg-bg-surface-glass backdrop-blur-xl border border-white/5 rounded-2xl p-5 flex items-center justify-between hover:border-white/10 transition-all duration-300">
          <div>
            <span className="text-xs text-text-secondary uppercase tracking-wider font-semibold">{t('stat_numbers_scanned')}</span>
            <h3 className="text-3xl font-extrabold text-neon-green mt-1.5 text-glow-green">{analytics.totalTailsCount}</h3>
          </div>
          <div className="p-3 bg-green-500/5 rounded-xl border border-green-500/10">
            <Hash size={22} className="text-neon-green text-glow-green" />
          </div>
        </div>

        {/* Hottest Number */}
        {(() => {
          const sorted = [...analytics.numberStats].sort((a, b) => b.count - a.count);
          const hottest = sorted[0];
          return (
            <div className="bg-bg-surface-glass backdrop-blur-xl border border-white/5 rounded-2xl p-5 flex items-center justify-between hover:border-white/10 transition-all duration-300">
              <div>
                <span className="text-xs text-text-secondary uppercase tracking-wider font-semibold">{t('stat_hottest_number')}</span>
                <h3 
                  className="text-3xl font-extrabold text-neon-gold mt-1.5 text-glow-gold cursor-pointer hover:underline"
                  onClick={() => navigate({ to: '/search-number', search: (old) => ({ ...old, number: hottest?.number }) })}
                >
                  {hottest?.number} <span className="text-xs font-semibold text-text-secondary">({hottest?.count}x)</span>
                </h3>
              </div>
              <div className="p-3 bg-yellow-500/5 rounded-xl border border-yellow-500/10">
                <Award size={22} className="text-neon-gold text-glow-gold" />
              </div>
            </div>
          );
        })()}

        {/* Longest Gap */}
        {(() => {
          const gan = analytics.ganStats[0];
          return (
            <div className="bg-bg-surface-glass backdrop-blur-xl border border-white/5 rounded-2xl p-5 flex items-center justify-between hover:border-white/10 transition-all duration-300">
              <div>
                <span className="text-xs text-text-secondary uppercase tracking-wider font-semibold">{t('stat_coldest_gap')}</span>
                <h3 
                  className="text-3xl font-extrabold text-neon-pink mt-1.5 text-glow-pink cursor-pointer hover:underline"
                  onClick={() => navigate({ to: '/search-number', search: (old) => ({ ...old, number: gan?.number }) })}
                >
                  {gan?.number} <span className="text-xs font-semibold text-text-secondary">({gan?.gap} {t('table_current_gap').toLowerCase()})</span>
                </h3>
              </div>
              <div className="p-3 bg-red-500/5 rounded-xl border border-red-500/10">
                <AlertCircle size={22} className="text-neon-pink text-glow-pink" />
              </div>
            </div>
          );
        })()}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[320px_1fr] gap-6">
        {/* Top 5 Hot & Cold */}
        <div className="bg-bg-surface-glass backdrop-blur-xl border border-white/5 rounded-2xl p-6 flex flex-col gap-6 hover:border-white/10 transition-all duration-300">
          <h3 className="text-base font-bold text-text-primary border-b border-white/5 pb-3">{t('overview_extremes')}</h3>
          
          {/* Top 5 Hot */}
          <div>
            <h4 className="text-xs font-bold uppercase text-neon-gold tracking-wider mb-3">{t('overview_top_hot')}</h4>
            <div className="flex flex-col gap-2">
              {[...analytics.numberStats].sort((a,b) => b.count - a.count).slice(0, 5).map((n, i) => (
                <div 
                  key={i} 
                  className="flex justify-between items-center bg-white/[0.02] hover:bg-white/[0.04] border border-white/5 rounded-xl px-4 py-2.5 transition-all duration-200 cursor-pointer"
                  onClick={() => navigate({ to: '/search-number', search: (old) => ({ ...old, number: n.number }) })}
                >
                  <span className="font-extrabold text-lg text-neon-gold text-glow-gold">{n.number}</span>
                  <span className="text-xs text-text-secondary font-medium">{n.count} {t('overview_apps')} ({n.percent}%)</span>
                </div>
              ))}
            </div>
          </div>

          {/* Top 5 Cold */}
          <div>
            <h4 className="text-xs font-bold uppercase text-neon-pink tracking-wider mb-3">{t('overview_top_cold')}</h4>
            <div className="flex flex-col gap-2">
              {[...analytics.numberStats].sort((a,b) => a.count - b.count).slice(0, 5).map((n, i) => (
                <div 
                  key={i} 
                  className="flex justify-between items-center bg-white/[0.02] hover:bg-white/[0.04] border border-white/5 rounded-xl px-4 py-2.5 transition-all duration-200 cursor-pointer"
                  onClick={() => navigate({ to: '/search-number', search: (old) => ({ ...old, number: n.number }) })}
                >
                  <span className="font-extrabold text-lg text-neon-pink text-glow-pink">{n.number}</span>
                  <span className="text-xs text-text-secondary font-medium">{n.count} {t('overview_apps')} ({n.percent}%)</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Visual Chart of Number Frequencies (Top 25) */}
        <div className="bg-bg-surface-glass backdrop-blur-xl border border-white/5 rounded-2xl p-6 flex flex-col hover:border-white/10 transition-all duration-300">
          <h3 className="text-base font-bold text-text-primary border-b border-white/5 pb-3 mb-5">
            {t('overview_chart_title')}
          </h3>
          <div className="flex-1 min-h-[320px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={[...analytics.numberStats].sort((a, b) => b.count - a.count).slice(0, 25)}>
                <XAxis dataKey="number" stroke="#64748b" fontSize={11} tickLine={false} axisLine={false} />
                <YAxis stroke="#64748b" fontSize={11} tickLine={false} axisLine={false} />
                <Tooltip 
                  contentStyle={{ backgroundColor: '#0f131f', borderColor: 'rgba(255,255,255,0.08)', borderRadius: 12, boxShadow: '0 10px 25px -5px rgba(0,0,0,0.5)' }}
                  labelStyle={{ color: '#94a3b8', fontWeight: 600 }}
                  itemStyle={{ color: '#00f0ff' }}
                />
                <Bar dataKey="count" fill="url(#cyanGreenGrad)" radius={[4, 4, 0, 0]}>
                  {analytics.numberStats.slice(0, 25).map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={index === 0 ? neonPalette.gold : 'url(#cyanGreenGrad)'} />
                  ))}
                </Bar>
                <defs>
                  <linearGradient id="cyanGreenGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor={neonPalette.cyan} stopOpacity={0.95}/>
                    <stop offset="100%" stopColor={neonPalette.green} stopOpacity={0.25}/>
                  </linearGradient>
                </defs>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </>
  );
}
