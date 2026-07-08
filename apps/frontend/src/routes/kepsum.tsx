import React from 'react';
import { useSearch, useNavigate } from '@tanstack/react-router';
import { useTranslation, Trans } from 'react-i18next';
import { useQuery } from '@tanstack/react-query';
import { AlertCircle } from 'lucide-react';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  Tooltip, 
  ResponsiveContainer
} from 'recharts';

interface NumberStat {
  number: string;
  count: number;
  percent: number;
  gap: number;
  isKep: boolean;
  sum: number;
}

interface SumStat {
  sum: number;
  count: number;
  percent: number;
}

interface AnalyticsData {
  totalDrawings: number;
  kepStats: NumberStat[];
  sumStats: SumStat[];
}

export function KepSumsPage() {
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
    pink: '#ff0055',
    gold: '#ffd700'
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
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      {/* Lô Kép table */}
      <div className="bg-bg-surface-glass backdrop-blur-xl border border-white/5 rounded-2xl p-6 flex flex-col lg:col-span-1 hover:border-white/10 transition-all duration-300">
        <h3 className="text-base font-bold text-text-primary border-b border-white/5 pb-3 mb-4">
          {t('kep_title')}
        </h3>
        <div className="border border-white/5 rounded-xl overflow-hidden">
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className="border-b border-white/5 bg-black/20">
                <th className="px-4 py-3 text-xs font-bold text-text-secondary uppercase">{t('table_number')}</th>
                <th className="px-4 py-3 text-xs font-bold text-text-secondary uppercase">{t('table_count')}</th>
                <th className="px-4 py-3 text-xs font-bold text-text-secondary uppercase">{t('table_distribution_pct').replace('%', '')} %</th>
                <th className="px-4 py-3 text-xs font-bold text-text-secondary uppercase">{t('table_current_gap')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.02] bg-white/[0.01]">
              {analytics.kepStats.map(item => (
                <tr key={item.number} className="hover:bg-white/[0.02] transition-colors">
                  <td 
                    className="px-4 py-3 font-bold text-neon-gold text-base text-glow-gold cursor-pointer hover:underline"
                    onClick={() => navigate({ to: '/search-number', search: (old) => ({ ...old, number: item.number }) })}
                  >
                    {item.number}
                  </td>
                  <td className="px-4 py-3 text-sm font-medium">{item.count}x</td>
                  <td className="px-4 py-3 text-sm font-medium text-text-secondary">{item.percent}%</td>
                  <td className={`px-4 py-3 text-sm font-semibold ${item.gap >= 10 ? 'text-neon-pink text-glow-pink' : 'text-text-secondary'}`}>
                    {item.gap} {t('tab_history').toLowerCase()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Digit Sum Modulo 10 */}
      <div className="bg-bg-surface-glass backdrop-blur-xl border border-white/5 rounded-2xl p-6 flex flex-col lg:col-span-2 hover:border-white/10 transition-all duration-300">
        <h3 className="text-base font-bold text-text-primary border-b border-white/5 pb-3 mb-5">
          {t('sum_title')}
        </h3>
        <div className="h-64 mb-6">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={analytics.sumStats}>
              <XAxis dataKey="sum" stroke="#64748b" tickLine={false} axisLine={false} />
              <YAxis stroke="#64748b" tickLine={false} axisLine={false} />
              <Tooltip 
                contentStyle={{ backgroundColor: '#0f131f', borderColor: 'rgba(255,255,255,0.08)', borderRadius: 12, boxShadow: '0 10px 25px -5px rgba(0,0,0,0.5)' }}
                labelStyle={{ color: '#94a3b8', fontWeight: 600 }}
              />
              <Bar dataKey="count" fill="url(#pinkGoldGrad)" radius={[4, 4, 0, 0]} />
              <defs>
                <linearGradient id="pinkGoldGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={neonPalette.pink} stopOpacity={0.95}/>
                  <stop offset="100%" stopColor={neonPalette.gold} stopOpacity={0.25}/>
                </linearGradient>
              </defs>
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="border border-white/5 rounded-xl overflow-hidden">
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className="border-b border-white/5 bg-black/20">
                <th className="px-5 py-3.5 text-xs font-bold text-text-secondary uppercase">{t('table_total_digit_sum')}</th>
                <th className="px-5 py-3.5 text-xs font-bold text-text-secondary uppercase">{t('table_match_numbers')}</th>
                <th className="px-5 py-3.5 text-xs font-bold text-text-secondary uppercase">{t('table_appearances')}</th>
                <th className="px-5 py-3.5 text-xs font-bold text-text-secondary uppercase">{t('table_distribution_pct')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.02] bg-white/[0.01]">
              {analytics.sumStats.map(s => {
                const examples = [];
                for (let i = 0; i < 100; i++) {
                  const tens = Math.floor(i / 10);
                  const units = i % 10;
                  if ((tens + units) % 10 === s.sum) {
                    examples.push(String(i).padStart(2, '0'));
                  }
                }
                return (
                  <tr key={s.sum} className="hover:bg-white/[0.02] transition-colors">
                    <td className="px-5 py-3.5 font-bold text-neon-pink text-base text-glow-pink">{t('Total Sum')} {s.sum}</td>
                    <td className="px-5 py-3.5 text-xs text-text-secondary truncate max-w-xs">{examples.slice(0, 7).join(', ')}...</td>
                    <td className="px-5 py-3.5 text-sm font-medium">{s.count} {t('val_times')}</td>
                    <td className="px-5 py-3.5 text-sm font-semibold text-text-secondary">{s.percent}%</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
