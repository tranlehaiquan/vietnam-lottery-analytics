import React from 'react';
import { useSearch, useNavigate } from '@tanstack/react-router';
import { useTranslation, Trans } from 'react-i18next';
import { useQuery } from '@tanstack/react-query';
import { AlertCircle } from 'lucide-react';

interface NumberStat {
  number: string;
  count: number;
  percent: number;
  gap: number;
  isKep: boolean;
  sum: number;
}

interface AnalyticsData {
  totalDrawings: number;
  ganStats: NumberStat[];
}

export function LoganPage() {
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
    <div className="flex flex-col gap-6">
      <div className="bg-bg-surface-glass backdrop-blur-xl border border-white/5 rounded-2xl p-6 hover:border-white/10 transition-all duration-300">
        <div className="flex flex-col sm:flex-row justify-between sm:items-center border-b border-white/5 pb-4 mb-5 gap-2">
          <div>
            <h3 className="text-base font-bold text-text-primary">
              {t('logan_title')}
            </h3>
            <p className="text-xs text-text-secondary mt-1">{t('logan_desc')}</p>
          </div>
          <span className="text-xs text-neon-pink font-semibold text-glow-pink">{t('logan_ordered')}</span>
        </div>

        <div className="border border-white/5 rounded-xl overflow-hidden">
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className="border-b border-white/5 bg-black/20">
                <th className="px-5 py-3.5 text-xs font-bold text-text-secondary uppercase">{t('table_rank')}</th>
                <th className="px-5 py-3.5 text-xs font-bold text-text-secondary uppercase">{t('table_number')}</th>
                <th className="px-5 py-3.5 text-xs font-bold text-text-secondary uppercase">{t('table_missing_period')}</th>
                <th className="px-5 py-3.5 text-xs font-bold text-text-secondary uppercase">{t('table_apps_rate')}</th>
                <th className="px-5 py-3.5 text-xs font-bold text-text-secondary uppercase">{t('table_total_apps')}</th>
                <th className="px-5 py-3.5 text-xs font-bold text-text-secondary uppercase">{t('table_status_level')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.02] bg-white/[0.01]">
              {analytics.ganStats.slice(0, 20).map((item, index) => {
                let statusClass = 'text-text-secondary';
                let label = t('status_normal');
                if (item.gap >= 25) {
                  statusClass = 'text-neon-pink font-bold animate-pulse-slow text-glow-pink';
                  label = t('status_extreme_cold');
                } else if (item.gap >= 15) {
                  statusClass = 'text-neon-gold font-semibold text-glow-gold';
                  label = t('status_cold');
                } else if (item.gap >= 8) {
                  statusClass = 'text-neon-cyan font-medium text-glow-cyan';
                  label = t('status_cooling');
                }

                return (
                  <tr key={item.number} className="hover:bg-white/[0.015] transition-colors duration-150">
                    <td className="px-5 py-3.5 text-sm text-text-secondary font-semibold">{index + 1}</td>
                    <td 
                      className="px-5 py-3.5 font-black text-neon-cyan text-base text-glow-cyan cursor-pointer hover:underline"
                      onClick={() => navigate({ to: '/search-number', search: (old) => ({ ...old, number: item.number }) })}
                    >
                      {item.number}
                    </td>
                    <td className={`px-5 py-3.5 text-sm ${statusClass}`}>{item.gap} {t('tab_history').toLowerCase()}</td>
                    <td className="px-5 py-3.5 text-sm font-medium">{item.percent}%</td>
                    <td className="px-5 py-3.5 text-sm font-medium text-text-secondary">{item.count}x</td>
                    <td className="px-5 py-3.5">
                      <span className={`px-2.5 py-0.5 rounded text-[11px] font-bold border tracking-wide uppercase ${
                        item.gap >= 25 ? 'bg-red-500/10 border-red-500/20 text-neon-pink' :
                        item.gap >= 15 ? 'bg-yellow-500/10 border-yellow-500/20 text-neon-gold' :
                        'bg-cyan-500/10 border-cyan-500/20 text-neon-cyan'
                      }`}>
                        {label}
                      </span>
                    </td>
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
