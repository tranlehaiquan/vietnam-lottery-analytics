import React, { useState, useEffect } from 'react';
import { useSearch, useNavigate } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import { useQuery } from '@tanstack/react-query';
import { Search, Calendar, MapPin, Award, Sparkles } from 'lucide-react';

interface PrizeBreakdownItem {
  prizeName: string;
  count: number;
}

interface GeoBreakdownItem {
  region: string;
  province: string;
  count: number;
}

interface HistoryItem {
  id: number;
  region: string;
  province: string;
  date: string;
  prizeName: string;
  value: string;
}

interface SearchResponse {
  stats: {
    totalWins: number;
    lastSeen: string | null;
  };
  prizeBreakdown: PrizeBreakdownItem[];
  geoBreakdown: GeoBreakdownItem[];
  historyList: HistoryItem[];
}

export function SearchNumberPage() {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const searchParams = useSearch({ strict: false }) as Record<string, string>;

  // Global filters from query params
  const region = searchParams.region || '';
  const province = searchParams.province || '';
  const startDate = searchParams.startDate || '';
  const endDate = searchParams.endDate || '';

  // Local state for the input
  const [inputVal, setInputVal] = useState(searchParams.number || '');
  const [errorText, setErrorText] = useState('');

  // Sync input value with query param changes (e.g. if user clicks a link from another page)
  useEffect(() => {
    if (searchParams.number) {
      setInputVal(searchParams.number);
      setErrorText('');
    }
  }, [searchParams.number]);

  const activeNumber = searchParams.number || '';

  // Fetch stats for the search number
  const { data, isLoading } = useQuery<SearchResponse>({
    queryKey: ['number-search', activeNumber, region, province, startDate, endDate],
    queryFn: async () => {
      if (!activeNumber || activeNumber.length < 2 || activeNumber.length > 6) return null;
      const params = new URLSearchParams();
      params.append('number', activeNumber);
      if (region) params.append('region', region);
      if (province) params.append('province', province);
      if (startDate) params.append('startDate', startDate);
      if (endDate) params.append('endDate', endDate);

      const res = await fetch(`/api/number-search?${params.toString()}`);
      if (!res.ok) throw new Error('Search request failed');
      return res.json() as Promise<SearchResponse>;
    },
    enabled: !!activeNumber && activeNumber.length >= 2 && activeNumber.length <= 6
  });

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanNum = inputVal.trim();
    if (!cleanNum || cleanNum.length < 2 || cleanNum.length > 6 || !/^\d+$/.test(cleanNum)) {
      setErrorText(t('err_invalid_length'));
      return;
    }
    setErrorText('');
    navigate({
      search: (old) => ({ ...old, number: cleanNum })
    });
  };

  // Helper to format date
  const formatDate = (dateStr: string | null) => {
    if (!dateStr) return 'N/A';
    if (i18n.language === 'vi') {
      const parts = dateStr.split('-');
      if (parts.length === 3) {
        return `${parts[2]}/${parts[1]}/${parts[0]}`;
      }
    }
    return dateStr;
  };

  // Helper to compute gap days since last seen
  const getGapDays = (dateStr: string | null) => {
    if (!dateStr) return null;
    const diff = new Date().getTime() - new Date(dateStr).getTime();
    const days = Math.floor(diff / (1000 * 60 * 60 * 24));
    return days >= 0 ? days : 0;
  };

  return (
    <div className="flex flex-col gap-6 w-full animate-fadeIn">
      {/* Title Header */}
      <div className="bg-bg-surface-glass backdrop-blur-xl border border-white/5 rounded-2xl p-6 shadow-xl shadow-black/30">
        <h1 className="text-xl md:text-2xl font-extrabold flex items-center gap-2 text-glow-cyan">
          <Sparkles className="text-neon-cyan" size={22} />
          {t('search_number_title')}
        </h1>
        <p className="text-xs md:text-sm text-text-secondary mt-1.5 leading-relaxed max-w-3xl">
          {t('search_number_desc')}
        </p>
      </div>

      {/* Input Search Form */}
      <form onSubmit={handleSearchSubmit} className="flex flex-col md:flex-row gap-3 items-stretch">
        <div className="relative flex-1">
          <input
            type="text"
            value={inputVal}
            onChange={(e) => setInputVal(e.target.value.replace(/\D/g, ''))}
            placeholder={t('placeholder_search_number')}
            maxLength={6}
            className="w-full h-full min-h-[48px] bg-black/40 border border-white/10 hover:border-white/20 focus:border-neon-cyan focus:ring-1 focus:ring-neon-cyan text-text-primary rounded-xl pl-11 pr-4 text-sm outline-none transition-all duration-200"
          />
          <Search className="absolute left-4 top-4 text-text-muted" size={16} />
        </div>
        <button
          type="submit"
          className="px-6 py-3 bg-gradient-to-r from-neon-cyan to-neon-green text-bg-dark font-extrabold rounded-xl shadow-lg shadow-neon-cyan/15 hover:shadow-neon-cyan/25 transition-all duration-300 whitespace-nowrap cursor-pointer hover:scale-[1.02]"
        >
          {t('btn_reset_filters') === 'Reset Filters' ? 'Search Number' : 'Tra Cứu'}
        </button>
      </form>

      {errorText && (
        <div className="text-xs text-neon-pink font-semibold flex items-center gap-1.5 -mt-3 pl-1">
          <span>⚠️</span> {errorText}
        </div>
      )}

      {/* Loader / Empty States */}
      {!activeNumber && (
        <div className="text-center py-16 bg-bg-surface-glass border border-white/5 rounded-2xl">
          <p className="text-sm text-text-secondary">
            {t('placeholder_search_number')}
          </p>
        </div>
      )}

      {activeNumber && isLoading && (
        <div className="text-center py-20">
          <div className="inline-block w-8 h-8 border-4 border-neon-cyan border-t-transparent rounded-full animate-spin"></div>
          <p className="text-xs text-text-secondary mt-3 font-semibold uppercase tracking-wider">{t('loader_analyzing')}</p>
        </div>
      )}

      {activeNumber && data && (
        <>
          {/* Key Stats Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* Total wins */}
            <div className="bg-bg-surface-glass border border-white/5 rounded-2xl p-5 hover:border-white/10 transition-all duration-300">
              <span className="text-[10px] uppercase tracking-wider text-text-muted font-bold block">{t('stat_total_wins')}</span>
              <span className="text-3xl font-black text-neon-cyan text-glow-cyan block mt-1.5">{data.stats.totalWins} {t('overview_apps')}</span>
            </div>

            {/* Last seen */}
            <div className="bg-bg-surface-glass border border-white/5 rounded-2xl p-5 hover:border-white/10 transition-all duration-300">
              <span className="text-[10px] uppercase tracking-wider text-text-muted font-bold block">{t('stat_last_seen')}</span>
              <span className="text-xl font-bold text-text-primary block mt-2.5 flex items-center gap-1.5">
                <Calendar size={16} className="text-neon-green" />
                {formatDate(data.stats.lastSeen)}
              </span>
            </div>

            {/* Gap days */}
            <div className="bg-bg-surface-glass border border-white/5 rounded-2xl p-5 hover:border-white/10 transition-all duration-300">
              <span className="text-[10px] uppercase tracking-wider text-text-muted font-bold block">{t('stat_gap_days')}</span>
              <span className="text-xl font-bold text-text-primary block mt-2.5 flex items-center gap-1.5">
                <span className="text-neon-pink">⏱️</span>
                {data.stats.lastSeen ? `${getGapDays(data.stats.lastSeen)} ${t('stat_gap_days_unit')}` : 'N/A'}
              </span>
            </div>
          </div>

          {/* Breakdown Grids */}
          {data.stats.totalWins > 0 ? (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Prize Level Breakdown */}
              <div className="bg-bg-surface-glass border border-white/5 rounded-2xl p-5">
                <h3 className="text-sm font-bold text-text-primary flex items-center gap-2 border-b border-white/5 pb-3">
                  <Award size={16} className="text-neon-cyan" /> {t('prize_distribution')}
                </h3>
                <div className="flex flex-col gap-3.5 mt-4">
                  {data.prizeBreakdown.map((item) => {
                    const pct = Math.round((item.count / data.stats.totalWins) * 100);
                    return (
                      <div key={item.prizeName} className="flex flex-col gap-1.5">
                        <div className="flex justify-between text-xs font-semibold">
                          <span className="text-text-secondary">
                            {item.prizeName === 'DB' ? 'Đặc Biệt (DB)' : `Giải ${item.prizeName}`}
                          </span>
                          <span className="text-text-primary">{item.count} {t('overview_apps')} ({pct}%)</span>
                        </div>
                        <div className="w-full bg-black/40 h-2 rounded-full overflow-hidden border border-white/5">
                          <div
                            className="bg-neon-cyan h-full rounded-full transition-all duration-500"
                            style={{ width: `${pct}%` }}
                          ></div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Geography distribution */}
              <div className="bg-bg-surface-glass border border-white/5 rounded-2xl p-5">
                <h3 className="text-sm font-bold text-text-primary flex items-center gap-2 border-b border-white/5 pb-3">
                  <MapPin size={16} className="text-neon-green" /> {t('geo_distribution')}
                </h3>
                <div className="flex flex-col gap-2 mt-4 max-h-[280px] overflow-y-auto pr-1">
                  {data.geoBreakdown.map((item, idx) => {
                    const regionLabel = item.region === 'MB' ? 'Bắc' : item.region === 'MN' ? 'Nam' : 'Trung';
                    return (
                      <div
                        key={`${item.region}-${item.province}`}
                        className="flex justify-between items-center py-2 border-b border-white/[0.03] text-xs font-medium"
                      >
                        <div className="flex items-center gap-2">
                          <span className="text-text-muted">#{idx + 1}</span>
                          <span className="text-text-primary">{item.province}</span>
                          <span className="px-1.5 py-0.5 bg-white/5 text-[10px] text-text-secondary rounded">Miền {regionLabel}</span>
                        </div>
                        <span className="font-bold text-neon-green">{item.count} {t('overview_apps')}</span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          ) : (
            <div className="text-center py-12 bg-bg-surface-glass border border-white/5 rounded-2xl">
              <p className="text-sm text-text-secondary">
                {t('search_no_results', { number: activeNumber })}
              </p>
            </div>
          )}

          {/* Historical Logs List */}
          {data.historyList.length > 0 && (
            <div className="bg-bg-surface-glass border border-white/5 rounded-2xl p-5 shadow-xl">
              <h3 className="text-sm font-bold text-text-primary flex items-center gap-2 border-b border-white/5 pb-3 mb-4">
                <Calendar size={16} className="text-neon-cyan" />
                {t('btn_reset_filters') === 'Reset Filters' ? 'Recent Winning History (Last 100)' : 'Lịch Sử Trúng Thưởng Gần Đây (Tối đa 100)'}
              </h3>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-white/5 text-[10px] font-bold text-text-muted uppercase tracking-wider">
                      <th className="pb-3 pr-2">{t('table_date')}</th>
                      <th className="pb-3 px-2">{t('table_region')}</th>
                      <th className="pb-3 px-2">{t('table_province')}</th>
                      <th className="pb-3 px-2">{t('label_target_prize') === 'Target Prize Category' ? 'Prize Level' : 'Hạng Giải'}</th>
                      <th className="pb-3 pl-2 text-right">{t('table_matching_value')}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/[0.03]">
                    {data.historyList.map((item) => {
                      const prefix = item.value.slice(0, -activeNumber.length);
                      const suffix = item.value.slice(-activeNumber.length);

                      return (
                        <tr key={item.id} className="text-xs hover:bg-white/[0.01] transition-colors">
                          <td className="py-3 pr-2 text-text-primary font-medium">{formatDate(item.date)}</td>
                          <td className="py-3 px-2">
                            <span className="px-1.5 py-0.5 bg-white/5 text-[10px] text-text-secondary rounded">
                              {item.region === 'MB' ? 'XSMB' : item.region === 'MN' ? 'XSMN' : 'XSMT'}
                            </span>
                          </td>
                          <td className="py-3 px-2 text-text-secondary font-medium">{item.province}</td>
                          <td className="py-3 px-2">
                            <span className="font-semibold text-text-secondary">
                              {item.prizeName === 'DB' ? 'Đặc Biệt (DB)' : `Giải ${item.prizeName}`}
                            </span>
                          </td>
                          <td className="py-3 pl-2 text-right font-black text-sm tracking-wide text-text-primary">
                            <span>
                              <span className="opacity-40">{prefix}</span>
                              <span className="text-neon-cyan text-glow-cyan">{suffix}</span>
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
