import React from 'react';
import { useSearch } from '@tanstack/react-router';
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

interface DigitStat {
  digit: string;
  count: number;
  percent: number;
}

interface AnalyticsData {
  totalDrawings: number;
  totalTailsCount: number;
  headStats: DigitStat[];
  tailStats: DigitStat[];
}

export function HeadTailPage() {
  const { t } = useTranslation();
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
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      {/* Head Frequencies */}
      <div className="bg-bg-surface-glass backdrop-blur-xl border border-white/5 rounded-2xl p-6 flex flex-col hover:border-white/10 transition-all duration-300">
        <h3 className="text-base font-bold text-text-primary border-b border-white/5 pb-3 mb-5">
          {t('head_distribution_title')}
        </h3>
        <div className="h-64 mb-6">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={analytics.headStats}>
              <XAxis dataKey="digit" stroke="#64748b" tickLine={false} axisLine={false} />
              <YAxis stroke="#64748b" tickLine={false} axisLine={false} />
              <Tooltip 
                contentStyle={{ backgroundColor: '#0f131f', borderColor: 'rgba(255,255,255,0.08)', borderRadius: 12, boxShadow: '0 10px 25px -5px rgba(0,0,0,0.5)' }}
                labelStyle={{ color: '#94a3b8', fontWeight: 600 }}
              />
              <Bar dataKey="count" fill="url(#cyanPurpleGrad)" radius={[4, 4, 0, 0]} />
              <defs>
                <linearGradient id="cyanPurpleGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={neonPalette.cyan} stopOpacity={0.95}/>
                  <stop offset="100%" stopColor={neonPalette.purple} stopOpacity={0.25}/>
                </linearGradient>
              </defs>
            </BarChart>
          </ResponsiveContainer>
        </div>
        
        <div className="border border-white/5 rounded-xl overflow-hidden">
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className="border-b border-white/5 bg-black/20">
                <th className="px-5 py-3 text-xs font-bold text-text-secondary uppercase">{t('table_head_digit')}</th>
                <th className="px-5 py-3 text-xs font-bold text-text-secondary uppercase">{t('table_count')}</th>
                <th className="px-5 py-3 text-xs font-bold text-text-secondary uppercase">{t('table_distribution_pct')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.02] bg-white/[0.01]">
              {analytics.headStats.map(h => (
                <tr key={h.digit} className="hover:bg-white/[0.02] transition-colors">
                  <td className="px-5 py-3 font-bold text-neon-cyan text-base text-glow-cyan">{h.digit}</td>
                  <td className="px-5 py-3 text-sm font-medium">{h.count} {t('val_times')}</td>
                  <td className="px-5 py-3 text-sm font-medium text-text-secondary">{h.percent}%</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Tail Frequencies */}
      <div className="bg-bg-surface-glass backdrop-blur-xl border border-white/5 rounded-2xl p-6 flex flex-col hover:border-white/10 transition-all duration-300">
        <h3 className="text-base font-bold text-text-primary border-b border-white/5 pb-3 mb-5">
          {t('tail_distribution_title')}
        </h3>
        <div className="h-64 mb-6">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={analytics.tailStats}>
              <XAxis dataKey="digit" stroke="#64748b" tickLine={false} axisLine={false} />
              <YAxis stroke="#64748b" tickLine={false} axisLine={false} />
              <Tooltip 
                contentStyle={{ backgroundColor: '#0f131f', borderColor: 'rgba(255,255,255,0.08)', borderRadius: 12, boxShadow: '0 10px 25px -5px rgba(0,0,0,0.5)' }}
                labelStyle={{ color: '#94a3b8', fontWeight: 600 }}
              />
              <Bar dataKey="count" fill="url(#greenPurpleGrad)" radius={[4, 4, 0, 0]} />
              <defs>
                <linearGradient id="greenPurpleGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={neonPalette.green} stopOpacity={0.95}/>
                  <stop offset="100%" stopColor={neonPalette.purple} stopOpacity={0.25}/>
                </linearGradient>
              </defs>
            </BarChart>
          </ResponsiveContainer>
        </div>
        
        <div className="border border-white/5 rounded-xl overflow-hidden">
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className="border-b border-white/5 bg-black/20">
                <th className="px-5 py-3 text-xs font-bold text-text-secondary uppercase">{t('table_tail_digit')}</th>
                <th className="px-5 py-3 text-xs font-bold text-text-secondary uppercase">{t('table_count')}</th>
                <th className="px-5 py-3 text-xs font-bold text-text-secondary uppercase">{t('table_distribution_pct')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.02] bg-white/[0.01]">
              {analytics.tailStats.map(tStat => (
                <tr key={tStat.digit} className="hover:bg-white/[0.02] transition-colors">
                  <td className="px-5 py-3 font-bold text-neon-green text-base text-glow-green">{tStat.digit}</td>
                  <td className="px-5 py-3 text-sm font-medium">{tStat.count} {t('val_times')}</td>
                  <td className="px-5 py-3 text-sm font-medium text-text-secondary">{tStat.percent}%</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
