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
  totalTailsCount: number;
  numberStats: NumberStat[];
}

export function FrequenciesPage() {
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
        <div className="flex flex-col sm:flex-row justify-between sm:items-center border-b border-white/5 pb-4 mb-6 gap-2">
          <div>
            <h3 className="text-base font-bold text-text-primary">
              {t('freq_heatmap_title')}
            </h3>
            <p className="text-xs text-text-secondary mt-1">{t('freq_heatmap_desc')}</p>
          </div>
          <span className="text-[11px] font-semibold px-2.5 py-1 bg-yellow-500/10 border border-yellow-500/20 text-neon-gold rounded-full w-fit">
            {t('freq_double_kép_border')}
          </span>
        </div>

        <div className="grid grid-cols-5 sm:grid-cols-10 gap-2.5">
          {analytics.numberStats.map((item, idx) => {
            const maxCount = Math.max(...analytics.numberStats.map(n => n.count)) || 1;
            const minCount = Math.min(...analytics.numberStats.map(n => n.count)) || 0;
            const relativeWeight = (item.count - minCount) / (maxCount - minCount);
            const alpha = 0.08 + relativeWeight * 0.47;

            return (
              <div 
                key={idx} 
                className="aspect-square flex flex-col items-center justify-center rounded-xl border font-semibold transition-all duration-300 cursor-pointer hover:scale-110 hover:z-10 hover:border-neon-cyan hover:shadow-lg hover:shadow-neon-cyan/20"
                onClick={() => navigate({ to: '/search-number', search: (old) => ({ ...old, number: item.number }) })}
                style={{ 
                  backgroundColor: `rgba(0, 240, 255, ${alpha})`,
                  borderColor: item.isKep ? 'rgba(255, 215, 0, 0.45)' : 'rgba(255, 255, 255, 0.05)'
                }}
              >
                <span className={`text-base font-extrabold ${item.isKep ? 'text-neon-gold text-glow-gold' : 'text-text-primary'}`}>
                  {item.number}
                </span>
                <span className="text-[10px] text-text-primary/70 mt-1">{item.count}x</span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Full Frequencies Table */}
      <div className="bg-bg-surface-glass backdrop-blur-xl border border-white/5 rounded-2xl p-6 hover:border-white/10 transition-all duration-300">
        <h3 className="text-base font-bold text-text-primary border-b border-white/5 pb-4 mb-4">
          {t('freq_rankings_title')}
        </h3>
        <div className="max-h-[500px] overflow-y-auto border border-white/5 rounded-xl scrollbar-thin">
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className="border-b border-white/5 bg-black/20 sticky top-0 backdrop-blur">
                <th className="px-5 py-3.5 text-xs font-bold text-text-secondary uppercase tracking-wider">{t('table_rank')}</th>
                <th className="px-5 py-3.5 text-xs font-bold text-text-secondary uppercase tracking-wider">{t('table_number')}</th>
                <th className="px-5 py-3.5 text-xs font-bold text-text-secondary uppercase tracking-wider">{t('table_appearances')}</th>
                <th className="px-5 py-3.5 text-xs font-bold text-text-secondary uppercase tracking-wider">{t('table_occurrence_pct')}</th>
                <th className="px-5 py-3.5 text-xs font-bold text-text-secondary uppercase tracking-wider">{t('table_current_gap')}</th>
                <th className="px-5 py-3.5 text-xs font-bold text-text-secondary uppercase tracking-wider">{t('table_double')}</th>
                <th className="px-5 py-3.5 text-xs font-bold text-text-secondary uppercase tracking-wider">{t('table_digit_sum')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.02] bg-white/[0.01]">
              {[...analytics.numberStats].sort((a,b) => b.count - a.count).map((item, index) => (
                <tr key={item.number} className="hover:bg-white/[0.02] transition-colors duration-150">
                  <td className="px-5 py-3.5 text-sm text-text-secondary font-semibold">{index + 1}</td>
                  <td 
                    className="px-5 py-3.5 font-black text-neon-cyan text-base text-glow-cyan cursor-pointer hover:underline"
                    onClick={() => navigate({ to: '/search-number', search: (old) => ({ ...old, number: item.number }) })}
                  >
                    {item.number}
                  </td>
                  <td className="px-5 py-3.5 text-sm font-medium">{item.count} {t('val_times')}</td>
                  <td className="px-5 py-3.5 text-sm font-medium">{item.percent}%</td>
                  <td className="px-5 py-3.5 text-sm font-medium text-text-secondary">{item.gap} {t('val_draws_ago')}</td>
                  <td className="px-5 py-3.5">
                    {item.isKep ? (
                      <span className="px-2.5 py-0.5 rounded bg-yellow-500/10 border border-yellow-500/20 text-neon-gold text-xs font-bold uppercase tracking-wider">
                        {t('val_yes')}
                      </span>
                    ) : (
                      <span className="text-text-muted text-xs font-medium">{t('val_no')}</span>
                    )}
                  </td>
                  <td className="px-5 py-3.5 text-sm text-text-secondary">{item.sum} (Mod 10)</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
