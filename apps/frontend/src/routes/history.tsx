import React, { useState } from 'react';
import { useSearch } from '@tanstack/react-router';
import { useTranslation, Trans } from 'react-i18next';
import { useQuery } from '@tanstack/react-query';
import { 
  Calendar, 
  AlertCircle, 
  ChevronLeft, 
  ChevronRight
} from 'lucide-react';

interface Prize {
  prize_name: string;
  value: string;
}

interface DrawingItem {
  id: number;
  region: string;
  province: string;
  date: string;
  prizes: Prize[];
}

interface PaginationInfo {
  page: number;
  limit: number;
  total: number;
  pages: number;
}

interface DrawingsResponse {
  drawings: DrawingItem[];
  pagination: PaginationInfo;
}

export function HistoryPage() {
  const { t } = useTranslation();
  const searchParams = useSearch({ strict: false }) as Record<string, string>;

  const region = searchParams.region || '';
  const province = searchParams.province || '';
  const startDate = searchParams.startDate || '';
  const endDate = searchParams.endDate || '';

  // Local pagination state
  const [drawingsPage, setDrawingsPage] = useState<number>(1);

  const { data: drawingsDataObj, isLoading } = useQuery<DrawingsResponse>({
    queryKey: ['drawings', { region, province, startDate, endDate, page: drawingsPage }],
    queryFn: async () => {
      const params = new URLSearchParams({
        page: drawingsPage.toString(),
        limit: '10'
      });
      if (region) params.append('region', region);
      if (province) params.append('province', province);
      if (startDate) params.append('startDate', startDate);
      if (endDate) params.append('endDate', endDate);

      const res = await fetch(`/api/results?${params.toString()}`);
      if (!res.ok) throw new Error('Failed to fetch drawings');
      return res.json() as Promise<DrawingsResponse>;
    }
  });

  const drawingsData: DrawingItem[] = drawingsDataObj?.drawings || [];
  const pagination: PaginationInfo = drawingsDataObj?.pagination || { page: 1, limit: 10, total: 0, pages: 1 };

  const renderPrizes = (prizes: Prize[]): React.ReactNode => {
    if (!prizes || prizes.length === 0) return null;
    // Group prizes by prize_name, merging all values into a single group
    const grouped = prizes.reduce<Record<string, string[]>>((acc, p) => {
      const vals = p.value.trim().split(/\s+/).filter(Boolean);
      if (!acc[p.prize_name]) acc[p.prize_name] = [];
      acc[p.prize_name].push(...vals);
      return acc;
    }, {});
    // Sort: DB first, then numeric ascending
    const orderedNames = Object.keys(grouped).sort((a, b) => {
      if (a === 'DB') return -1;
      if (b === 'DB') return 1;
      return parseInt(a, 10) - parseInt(b, 10);
    });
    return (
      <div className="flex flex-col divide-y divide-white/[0.04]">
        {orderedNames.map((prizeName, idx) => {
          const vals = grouped[prizeName];
          return (
            <div key={idx} className="flex items-center py-2.5 min-h-[36px] first:pt-0 last:pb-0 text-xs">
              <span className="text-text-secondary font-semibold w-[70px] shrink-0">
                {prizeName === 'DB' ? t('Đặc Biệt') : `${t('Giải')} ${prizeName}`}
              </span>
              <div className="flex flex-1 flex-wrap gap-1.5 justify-center">
                {vals.map((v, vidx) => (
                  <span 
                    key={vidx} 
                    className={`font-mono font-bold tracking-wider text-xs ${
                      prizeName === 'DB' 
                        ? 'text-neon-pink text-glow-pink text-sm' 
                        : prizeName === '1' 
                          ? 'text-neon-gold text-glow-gold' 
                          : 'text-neon-cyan text-glow-cyan'
                    }`}
                  >
                    {v}
                  </span>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    );
  };

  if (isLoading) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center min-h-[450px] bg-bg-surface-glass backdrop-blur-xl border border-white/5 rounded-2xl p-8">
        <div className="w-12 h-12 rounded-full border-[3px] border-white/5 border-t-neon-cyan animate-spin"></div>
        <p className="text-sm mt-4 text-text-secondary font-medium animate-pulse-slow">{t('loader_analyzing')}</p>
      </div>
    );
  }

  if (drawingsData.length === 0) {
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
    <div className="bg-bg-surface-glass backdrop-blur-xl border border-white/5 rounded-2xl p-6 flex flex-col gap-6 hover:border-white/10 transition-all duration-300">
      <div className="flex flex-col sm:flex-row justify-between sm:items-center border-b border-white/5 pb-4 gap-2">
        <div>
          <h3 className="text-base font-bold text-text-primary">
            {t('history_title')}
          </h3>
          <p className="text-xs text-text-secondary mt-1">{t('history_desc')}</p>
        </div>
        <span className="text-[11px] font-semibold px-3 py-1 bg-white/5 border border-white/10 text-text-secondary rounded-full w-fit">
          {t('history_showing', {
            start: (pagination.page - 1) * pagination.limit + 1,
            end: Math.min(pagination.page * pagination.limit, pagination.total),
            total: pagination.total
          })}
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
        {drawingsData.map((d) => (
          <div key={d.id} className="bg-white/[0.02] border border-white/5 hover:bg-white/[0.04] hover:border-white/10 hover:-translate-y-0.5 rounded-2xl p-5 flex flex-col justify-between gap-4 transition-all duration-200 shadow-md">
            <div className="flex flex-col gap-1.5 border-b border-white/5 pb-3">
              <div className="flex justify-between items-center gap-2">
                <span className="text-[10px] font-extrabold px-2 py-0.5 rounded bg-white/5 border border-white/10 text-text-secondary uppercase tracking-wider">
                  {d.region === 'MB' ? 'XSMB' : d.region === 'MN' ? 'XSMN' : 'XSMT'}
                </span>
                <span className="text-xs text-text-muted flex items-center gap-1 font-medium">
                  <Calendar size={12} className="text-text-muted" /> {d.date}
                </span>
              </div>
              <h4 className="text-base font-extrabold text-text-primary mt-1">{d.province}</h4>
            </div>
            <div className="bg-black/25 p-4 rounded-xl border border-white/[0.02] flex-1">
              {renderPrizes(d.prizes)}
            </div>
          </div>
        ))}
      </div>

      {/* Pagination Controls */}
      <div className="flex justify-between items-center mt-4 border-t border-white/5 pt-5">
        <button 
          disabled={pagination.page <= 1}
          onClick={() => {
            const newPage = pagination.page - 1;
            setDrawingsPage(newPage);
          }}
          className="flex items-center gap-1.5 text-xs font-bold px-4 py-2 bg-white/[0.04] border border-white/10 rounded-lg hover:bg-white/[0.08] transition-all duration-200 disabled:opacity-30 disabled:hover:bg-white/[0.04]"
        >
          <ChevronLeft size={14} /> {t('btn_prev')}
        </button>
        <span className="text-xs text-text-secondary font-bold">
          Page {pagination.page} of {pagination.pages}
        </span>
        <button 
          disabled={pagination.page >= pagination.pages}
          onClick={() => {
            const newPage = pagination.page + 1;
            setDrawingsPage(newPage);
          }}
          className="flex items-center gap-1.5 text-xs font-bold px-4 py-2 bg-white/[0.04] border border-white/10 rounded-lg hover:bg-white/[0.08] transition-all duration-200 disabled:opacity-30 disabled:hover:bg-white/[0.04]"
        >
          {t('btn_next')} <ChevronRight size={14} />
        </button>
      </div>
    </div>
  );
}
