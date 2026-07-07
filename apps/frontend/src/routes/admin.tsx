import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { RefreshCw, Database, ChevronDown } from 'lucide-react';

interface CrawlResponse {
  message: string;
  drawingsCount?: number;
  totalDrawingsScraped?: number;
}

export function AdminPage() {
  const { t } = useTranslation();
  const queryClient = useQueryClient();

  // Crawl State
  const [crawlRegion, setCrawlRegion] = useState<string>('mien-bac');
  const [crawlDays, setCrawlDays] = useState<number>(100);
  const [overrideCache, setOverrideCache] = useState<boolean>(false);
  const [crawlLog, setCrawlLog] = useState<string>('');

  // Crawl Mutation
  const crawlMutation = useMutation<CrawlResponse, Error>({
    mutationFn: async () => {
      setCrawlLog(t('Crawler connected. Initializing...'));
      const res = await fetch('/api/crawl', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ region: crawlRegion, days: crawlDays, override: overrideCache })
      });
      const data = await res.json() as CrawlResponse;
      if (!res.ok) throw new Error((data as unknown as { error?: string }).error || 'Crawl failed');
      return data;
    },
    onSuccess: (data: CrawlResponse) => {
      setCrawlLog(t('Crawl Success! Scraped {{count}} drawings.', { count: data.drawingsCount || 0 }));
      queryClient.invalidateQueries({ queryKey: ['provinces'] });
      queryClient.invalidateQueries({ queryKey: ['analytics'] });
      queryClient.invalidateQueries({ queryKey: ['drawings'] });
    },
    onError: (err: Error) => {
      setCrawlLog(`${t('Error')}: ${err.message}`);
    }
  });

  return (
    <div className="max-w-xl mx-auto w-full">
      <div className="bg-bg-surface-glass backdrop-blur-xl border border-white/5 rounded-2xl shadow-xl shadow-black/40 p-6 flex flex-col gap-6 hover:border-white/10 transition-all duration-300">
        <h2 className="text-base font-bold tracking-wider text-text-primary uppercase flex items-center gap-2 border-b border-white/5 pb-4">
          <Database size={18} className="text-neon-green" /> {t('crawler_engine')}
        </h2>

        <div className="flex flex-col gap-2">
          <label className="text-xs text-text-secondary font-semibold">{t('label_select_region')}</label>
          <div className="relative">
            <select 
              value={crawlRegion} 
              onChange={(e) => setCrawlRegion(e.target.value)}
              className="w-full bg-black/40 border border-white/5 focus:border-neon-green focus:ring-1 focus:ring-neon-green text-text-primary rounded-lg px-3 py-2.5 text-sm outline-none transition-all duration-200 appearance-none cursor-pointer"
            >
              <option value="mien-bac">{t('option_northern_crawl')}</option>
              <option value="mien-nam">{t('option_southern_crawl')}</option>
              <option value="mien-trung">{t('option_central_crawl')}</option>
              <option value="all">{t('option_all_regions_crawl')}</option>
            </select>
            <ChevronDown size={14} className="absolute right-3 top-3.5 text-text-secondary pointer-events-none" />
          </div>
        </div>

        <div className="flex flex-col gap-2">
          <label className="text-xs text-text-secondary font-semibold">{t('label_depth_range')}</label>
          <div className="relative">
            <select 
              value={crawlDays} 
              onChange={(e) => setCrawlDays(parseInt(e.target.value))}
              className="w-full bg-black/40 border border-white/5 focus:border-neon-green focus:ring-1 focus:ring-neon-green text-text-primary rounded-lg px-3 py-2.5 text-sm outline-none transition-all duration-200 appearance-none cursor-pointer"
            >
              <option value={30}>{t('option_depth_30')}</option>
              <option value={100}>{t('option_depth_100')}</option>
              <option value={180}>{t('option_depth_180')}</option>
              <option value={365}>{t('option_depth_365')}</option>
            </select>
            <ChevronDown size={14} className="absolute right-3 top-3.5 text-text-secondary pointer-events-none" />
          </div>
        </div>

        <div className="flex items-center gap-2 py-1">
          <input 
            id="override-cache"
            type="checkbox" 
            checked={overrideCache} 
            onChange={(e) => setOverrideCache(e.target.checked)}
            className="w-4 h-4 rounded border-white/10 bg-black/40 text-neon-cyan focus:ring-neon-cyan focus:ring-offset-bg-dark accent-neon-cyan cursor-pointer"
          />
          <label htmlFor="override-cache" className="text-xs text-text-secondary font-semibold select-none cursor-pointer hover:text-text-primary transition-colors">
            {t('label_override_cache')}
          </label>
        </div>

        <button
          onClick={() => crawlMutation.mutate()}
          disabled={crawlMutation.isPending}
          className={`w-full py-3 px-4 rounded-xl font-bold flex items-center justify-center gap-2 transition-all duration-300 shadow-lg ${
            crawlMutation.isPending 
              ? 'bg-text-muted/20 text-text-muted cursor-not-allowed border border-white/5' 
              : 'bg-gradient-to-r from-neon-cyan to-neon-green text-bg-dark hover:brightness-110 shadow-neon-cyan/15 hover:shadow-neon-cyan/25'
          }`}
        >
          <RefreshCw size={15} className={crawlMutation.isPending ? 'animate-spin' : ''} />
          {crawlMutation.isPending ? t('btn_crawling') : t('btn_crawl_db')}
        </button>

        {crawlLog && (
          <div className="mt-1 text-[11px] font-mono bg-black/50 border border-white/5 p-3 rounded-lg text-text-secondary whitespace-pre-wrap max-h-48 overflow-y-auto leading-relaxed scrollbar-thin">
            {crawlLog}
          </div>
        )}
      </div>
    </div>
  );
}
