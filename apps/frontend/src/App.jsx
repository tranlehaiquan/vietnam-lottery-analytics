import React, { useState, useEffect } from 'react';
import { 
  TrendingUp, 
  Calendar, 
  RefreshCw, 
  MapPin, 
  Search, 
  Percent, 
  AlertCircle, 
  ChevronLeft, 
  ChevronRight, 
  Hash, 
  Grid, 
  Award,
  Layers,
  Database,
  SlidersHorizontal,
  ChevronDown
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

export default function App() {
  // Tabs State
  const [activeTab, setActiveTab] = useState('overview');

  // Filters State
  const [region, setRegion] = useState('');
  const [province, setProvince] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  
  // Dynamic Options
  const [provinces, setProvinces] = useState([]);
  const [provincesList, setProvincesList] = useState([]); // All database provinces

  // Analytics & Data State
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(false);
  const [drawingsData, setDrawingsData] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, limit: 10, total: 0, pages: 1 });
  const [drawingsPage, setDrawingsPage] = useState(1);

  // Crawl State
  const [crawlRegion, setCrawlRegion] = useState('mien-bac');
  const [crawlDays, setCrawlDays] = useState(100);
  const [overrideCache, setOverrideCache] = useState(false);
  const [crawling, setCrawling] = useState(false);
  const [crawlLog, setCrawlLog] = useState('');

  // Fetch all provinces from DB
  const fetchProvinces = async () => {
    try {
      const res = await fetch('/api/provinces');
      const data = await res.json();
      setProvincesList(data);
    } catch (err) {
      console.error('Error fetching provinces:', err);
    }
  };

  // Fetch Analytics based on current filters
  const fetchAnalytics = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (region) params.append('region', region);
      if (province) params.append('province', province);
      if (startDate) params.append('startDate', startDate);
      if (endDate) params.append('endDate', endDate);

      const res = await fetch(`/api/analytics?${params.toString()}`);
      const data = await res.json();
      setAnalytics(data);
    } catch (err) {
      console.error('Error fetching analytics:', err);
    } finally {
      setLoading(false);
    }
  };

  // Fetch Paginated Results
  const fetchDrawings = async (page = 1) => {
    try {
      const params = new URLSearchParams({
        page: page.toString(),
        limit: '10'
      });
      if (region) params.append('region', region);
      if (province) params.append('province', province);
      if (startDate) params.append('startDate', startDate);
      if (endDate) params.append('endDate', endDate);

      const res = await fetch(`/api/results?${params.toString()}`);
      const data = await res.json();
      setDrawingsData(data.drawings || []);
      setPagination(data.pagination || { page: 1, limit: 10, total: 0, pages: 1 });
    } catch (err) {
      console.error('Error fetching drawings:', err);
    }
  };

  // Run initial loading
  useEffect(() => {
    fetchProvinces();
  }, []);

  // Update lists when filters change
  useEffect(() => {
    fetchAnalytics();
    fetchDrawings(1);
    setDrawingsPage(1);

    // Update dynamic province list based on selected region
    if (!region) {
      setProvinces(provincesList);
    } else {
      setProvinces(provincesList.filter(p => p.region === region));
    }
  }, [region, province, startDate, endDate, provincesList]);

  // Handle Crawling Trigger
  const handleCrawl = async () => {
    setCrawling(true);
    setCrawlLog('Connecting to crawler engine...');
    try {
      const res = await fetch('/api/crawl', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ region: crawlRegion, days: crawlDays, override: overrideCache })
      });
      const data = await res.json();
      if (res.ok) {
        setCrawlLog(`Success! Scraped ${data.drawingsCount || 0} drawing records for ${crawlRegion}.`);
        fetchProvinces();
        fetchAnalytics();
        fetchDrawings(1);
      } else {
        setCrawlLog(`Error: ${data.error || 'Unknown error'}`);
      }
    } catch (err) {
      setCrawlLog(`Network Error: ${err.message}`);
    } finally {
      setCrawling(false);
    }
  };

  // Reset Filters
  const handleResetFilters = () => {
    setRegion('');
    setProvince('');
    setStartDate('');
    setEndDate('');
  };

  // Render recent drawings cards for XSMB or XSMN/XSMT
  const renderPrizes = (prizes) => {
    if (!prizes || prizes.length === 0) return null;
    return (
      <div className="flex flex-col gap-2 py-1">
        {prizes.map((p, idx) => {
          const vals = p.value.trim().split(/\s+/);
          return (
            <div key={idx} className="flex justify-between items-center py-1.5 border-b border-white/[0.04] last:border-0 text-xs">
              <span className="text-text-secondary font-semibold min-w-[70px]">
                {p.prize_name === 'DB' ? 'Đặc Biệt' : `Giải ${p.prize_name}`}
              </span>
              <div className="flex flex-wrap gap-1.5 justify-end max-w-[220px]">
                {vals.map((v, vidx) => (
                  <span 
                    key={vidx} 
                    className={`font-mono font-bold tracking-wider text-xs ${
                      p.prize_name === 'DB' 
                        ? 'text-neon-pink text-glow-pink text-sm' 
                        : p.prize_name === '1' 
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

  // Helper colors for charts and UI
  const neonPalette = {
    cyan: '#00f0ff',
    green: '#00ff87',
    gold: '#ffd700',
    pink: '#ff0055',
    purple: '#9d4edd'
  };

  return (
    <div className="min-h-screen flex flex-col bg-bg-dark text-text-primary px-4 md:px-8 py-4 md:py-6">
      
      {/* HEADER NAVBAR */}
      <header className="bg-bg-surface-glass backdrop-blur-xl border border-white/5 rounded-2xl shadow-xl shadow-black/40 p-4 md:px-6 md:py-5 flex flex-col lg:flex-row justify-between items-center gap-6 mb-6">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-gradient-to-tr from-neon-cyan to-neon-green flex items-center justify-center font-black text-xl text-bg-dark shadow-lg shadow-neon-cyan/20">
            XS
          </div>
          <div>
            <h1 className="text-xl md:text-2xl font-extrabold tracking-tight bg-gradient-to-r from-neon-cyan to-neon-green bg-clip-text text-transparent flex items-center gap-2">
              XỔ SỐ ANALYTICS
            </h1>
            <p className="text-xs text-text-secondary font-medium tracking-wide">
              Premium Traditional Lottery Pattern Analysis Vietnam
            </p>
          </div>
        </div>

        {/* Tab Headers */}
        <nav className="flex flex-wrap gap-1.5 bg-black/20 p-1.5 rounded-xl border border-white/5 w-full lg:w-auto overflow-x-auto">
          {[
            { id: 'overview', label: 'Overview', icon: TrendingUp },
            { id: 'frequencies', label: 'Frequencies', icon: Percent },
            { id: 'headtail', label: 'Head & Tail', icon: Grid },
            { id: 'logan', label: 'Lô Gan (Gaps)', icon: AlertCircle },
            { id: 'kepsum', label: 'Kép & Sums', icon: Layers },
            { id: 'history', label: 'Drawing History', icon: Calendar },
          ].map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-2 px-3.5 py-2 text-xs md:text-sm font-semibold rounded-lg whitespace-nowrap transition-all duration-300 ${
                  isActive
                    ? 'bg-gradient-to-r from-neon-cyan to-neon-green text-bg-dark font-bold shadow-lg shadow-neon-cyan/15'
                    : 'text-text-secondary hover:text-text-primary hover:bg-white/5'
                }`}
              >
                <Icon size={14} className={isActive ? 'stroke-[2.5px]' : ''} />
                {tab.label}
              </button>
            );
          })}
        </nav>
      </header>

      {/* DASHBOARD GRID */}
      <div className="grid grid-cols-1 lg:grid-cols-[300px_1fr] flex-1 gap-6 items-start">
        
        {/* SIDEBAR FILTERS & CONTROLS */}
        <aside className="flex flex-col gap-6">
          
          {/* Data Filter Panel */}
          <div className="bg-bg-surface-glass backdrop-blur-xl border border-white/5 rounded-2xl shadow-xl shadow-black/40 p-5 flex flex-col gap-5 hover:border-white/10 transition-all duration-300">
            <h2 className="text-xs font-bold tracking-wider text-text-secondary uppercase flex items-center gap-2 border-b border-white/5 pb-3">
              <SlidersHorizontal size={14} className="text-neon-cyan" /> Filter controls
            </h2>
            
            {/* Region Selector */}
            <div className="flex flex-col gap-2">
              <label className="text-xs text-text-secondary font-semibold">Region</label>
              <div className="relative">
                <select 
                  value={region} 
                  onChange={(e) => { setRegion(e.target.value); setProvince(''); }}
                  className="w-full bg-black/40 border border-white/5 focus:border-neon-cyan focus:ring-1 focus:ring-neon-cyan text-text-primary rounded-lg px-3 py-2 text-sm outline-none transition-all duration-200 appearance-none"
                >
                  <option value="">All Regions</option>
                  <option value="MB">Northern (XSMB)</option>
                  <option value="MN">Southern (XSMN)</option>
                  <option value="MT">Central (XSMT)</option>
                </select>
                <ChevronDown size={14} className="absolute right-3 top-3 text-text-secondary pointer-events-none" />
              </div>
            </div>

            {/* Province Selector */}
            <div className="flex flex-col gap-2">
              <label className="text-xs text-text-secondary font-semibold">Province</label>
              <div className="relative">
                <select 
                  value={province} 
                  onChange={(e) => setProvince(e.target.value)}
                  className="w-full bg-black/40 border border-white/5 focus:border-neon-cyan focus:ring-1 focus:ring-neon-cyan text-text-primary rounded-lg px-3 py-2 text-sm outline-none transition-all duration-200 appearance-none"
                >
                  <option value="">All Provinces</option>
                  {provinces.map((p, idx) => (
                    <option key={idx} value={p.province}>{p.province} ({p.region})</option>
                  ))}
                </select>
                <ChevronDown size={14} className="absolute right-3 top-3 text-text-secondary pointer-events-none" />
              </div>
            </div>

            {/* Date Filters */}
            <div className="flex flex-col gap-2">
              <label className="text-xs text-text-secondary font-semibold">From Date</label>
              <input 
                type="date" 
                value={startDate} 
                onChange={(e) => setStartDate(e.target.value)} 
                className="w-full bg-black/40 border border-white/5 focus:border-neon-cyan focus:ring-1 focus:ring-neon-cyan text-text-primary rounded-lg px-3 py-2 text-sm outline-none transition-all duration-200"
              />
            </div>
            <div className="flex flex-col gap-2">
              <label className="text-xs text-text-secondary font-semibold">To Date</label>
              <input 
                type="date" 
                value={endDate} 
                onChange={(e) => setEndDate(e.target.value)} 
                className="w-full bg-black/40 border border-white/5 focus:border-neon-cyan focus:ring-1 focus:ring-neon-cyan text-text-primary rounded-lg px-3 py-2 text-sm outline-none transition-all duration-200"
              />
            </div>

            <button 
              onClick={handleResetFilters}
              className="mt-2 w-full text-xs font-semibold py-2.5 bg-white/[0.04] border border-white/10 text-text-primary rounded-lg hover:bg-white/[0.08] hover:border-white/20 transition-all duration-300"
            >
              Reset Filters
            </button>
          </div>

          {/* Crawler Panel */}
          <div className="bg-bg-surface-glass backdrop-blur-xl border border-white/5 rounded-2xl shadow-xl shadow-black/40 p-5 flex flex-col gap-5 hover:border-white/10 transition-all duration-300">
            <h2 className="text-xs font-bold tracking-wider text-text-secondary uppercase flex items-center gap-2 border-b border-white/5 pb-3">
              <Database size={14} className="text-neon-green" /> Crawler Engine
            </h2>

            <div className="flex flex-col gap-2">
              <label className="text-xs text-text-secondary font-semibold">Select Region</label>
              <div className="relative">
                <select 
                  value={crawlRegion} 
                  onChange={(e) => setCrawlRegion(e.target.value)}
                  className="w-full bg-black/40 border border-white/5 focus:border-neon-green focus:ring-1 focus:ring-neon-green text-text-primary rounded-lg px-3 py-2 text-sm outline-none transition-all duration-200 appearance-none"
                >
                  <option value="mien-bac">Northern (XSMB)</option>
                  <option value="mien-nam">Southern (XSMN)</option>
                  <option value="mien-trung">Central (XSMT)</option>
                </select>
                <ChevronDown size={14} className="absolute right-3 top-3 text-text-secondary pointer-events-none" />
              </div>
            </div>

            <div className="flex flex-col gap-2">
              <label className="text-xs text-text-secondary font-semibold">Depth Range</label>
              <div className="relative">
                <select 
                  value={crawlDays} 
                  onChange={(e) => setCrawlDays(parseInt(e.target.value))}
                  className="w-full bg-black/40 border border-white/5 focus:border-neon-green focus:ring-1 focus:ring-neon-green text-text-primary rounded-lg px-3 py-2 text-sm outline-none transition-all duration-200 appearance-none"
                >
                  <option value={30}>Past 30 Days (Fast)</option>
                  <option value={100}>Past 100 Days (Default)</option>
                  <option value={180}>Past 6 Months</option>
                  <option value={365}>Past 1 Year (Deep)</option>
                </select>
                <ChevronDown size={14} className="absolute right-3 top-3 text-text-secondary pointer-events-none" />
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
                Override Local Cache
              </label>
            </div>

            <button
              onClick={handleCrawl}
              disabled={crawling}
              className={`w-full py-2.5 px-4 rounded-xl font-bold flex items-center justify-center gap-2 transition-all duration-300 shadow-lg ${
                crawling 
                  ? 'bg-text-muted/20 text-text-muted cursor-not-allowed border border-white/5' 
                  : 'bg-gradient-to-r from-neon-cyan to-neon-green text-bg-dark hover:brightness-110 shadow-neon-cyan/15 hover:shadow-neon-cyan/25'
              }`}
            >
              <RefreshCw size={15} className={crawling ? 'animate-spin' : ''} />
              {crawling ? 'Crawling Data...' : 'Crawl Database'}
            </button>

            {crawlLog && (
              <div className="mt-1 text-[11px] font-mono bg-black/50 border border-white/5 p-3 rounded-lg text-text-secondary whitespace-pre-wrap max-h-36 overflow-y-auto leading-relaxed scrollbar-thin">
                {crawlLog}
              </div>
            )}
          </div>
        </aside>

        {/* MAIN PANEL CONTENT */}
        <main className="flex flex-col gap-6">
          {loading ? (
            <div className="flex-1 flex flex-col items-center justify-center min-h-[450px] bg-bg-surface-glass backdrop-blur-xl border border-white/5 rounded-2xl p-8">
              <div className="w-12 h-12 rounded-full border-[3px] border-white/5 border-t-neon-cyan animate-spin"></div>
              <p className="text-sm mt-4 text-text-secondary font-medium animate-pulse-slow">Analyzing lottery patterns in database...</p>
            </div>
          ) : !analytics || analytics.totalDrawings === 0 ? (
            <div className="bg-bg-surface-glass backdrop-blur-xl border border-white/5 rounded-2xl shadow-xl p-10 text-center flex flex-col items-center justify-center min-h-[450px]">
              <div className="w-16 h-16 bg-neon-pink/10 border border-neon-pink/20 rounded-2xl flex items-center justify-center mb-6">
                <AlertCircle size={32} className="text-neon-pink text-glow-pink" />
              </div>
              <h3 className="text-lg font-bold text-text-primary">No Lottery Data Available</h3>
              <p className="text-sm text-text-secondary mt-2 max-w-sm leading-relaxed">
                Use the <span className="font-semibold text-neon-green">Crawler Engine</span> on the sidebar to fetch results from the past 100 days to begin analysis.
              </p>
            </div>
          ) : (
            <>
              {/* STATS OVERVIEW CARDS */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                
                <div className="bg-bg-surface-glass backdrop-blur-xl border border-white/5 rounded-2xl p-5 flex items-center justify-between hover:border-white/10 transition-all duration-300">
                  <div>
                    <span className="text-xs text-text-secondary uppercase tracking-wider font-semibold">Total Drawings</span>
                    <h3 className="text-3xl font-extrabold text-neon-cyan mt-1.5 text-glow-cyan">{analytics.totalDrawings}</h3>
                  </div>
                  <div className="p-3 bg-cyan-500/5 rounded-xl border border-cyan-500/10">
                    <Calendar size={22} className="text-neon-cyan text-glow-cyan" />
                  </div>
                </div>

                <div className="bg-bg-surface-glass backdrop-blur-xl border border-white/5 rounded-2xl p-5 flex items-center justify-between hover:border-white/10 transition-all duration-300">
                  <div>
                    <span className="text-xs text-text-secondary uppercase tracking-wider font-semibold">Numbers Scanned</span>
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
                        <span className="text-xs text-text-secondary uppercase tracking-wider font-semibold">Hottest Number</span>
                        <h3 className="text-3xl font-extrabold text-neon-gold mt-1.5 text-glow-gold">
                          {hottest?.number} <span className="text-xs font-semibold text-text-secondary">({hottest?.count}x)</span>
                        </h3>
                      </div>
                      <div className="p-3 bg-yellow-500/5 rounded-xl border border-yellow-500/10">
                        <Award size={22} className="text-neon-gold text-glow-gold" />
                      </div>
                    </div>
                  );
                })()}

                {/* Longest Gap (Gan nhất) */}
                {(() => {
                  const gan = analytics.ganStats[0];
                  return (
                    <div className="bg-bg-surface-glass backdrop-blur-xl border border-white/5 rounded-2xl p-5 flex items-center justify-between hover:border-white/10 transition-all duration-300">
                      <div>
                        <span className="text-xs text-text-secondary uppercase tracking-wider font-semibold">Coldest Gap</span>
                        <h3 className="text-3xl font-extrabold text-neon-pink mt-1.5 text-glow-pink">
                          {gan?.number} <span className="text-xs font-semibold text-text-secondary">({gan?.gap} draws)</span>
                        </h3>
                      </div>
                      <div className="p-3 bg-red-500/5 rounded-xl border border-red-500/10">
                        <AlertCircle size={22} className="text-neon-pink text-glow-pink" />
                      </div>
                    </div>
                  );
                })()}
              </div>

              {/* TAB CONTENT OVERVIEWS */}
              
              {/* 1. OVERVIEW TAB */}
              {activeTab === 'overview' && (
                <div className="grid grid-cols-1 lg:grid-cols-[320px_1fr] gap-6">
                  {/* Top 5 Hot & Cold */}
                  <div className="bg-bg-surface-glass backdrop-blur-xl border border-white/5 rounded-2xl p-6 flex flex-col gap-6 hover:border-white/10 transition-all duration-300">
                    <h3 className="text-base font-bold text-text-primary border-b border-white/5 pb-3">Frequency Extremes</h3>
                    
                    {/* Top 5 Hot */}
                    <div>
                      <h4 className="text-xs font-bold uppercase text-neon-gold tracking-wider mb-3">🔥 Top 5 Hottest Numbers</h4>
                      <div className="flex flex-col gap-2">
                        {[...analytics.numberStats].sort((a,b) => b.count - a.count).slice(0, 5).map((n, i) => (
                          <div key={i} className="flex justify-between items-center bg-white/[0.02] hover:bg-white/[0.04] border border-white/5 rounded-xl px-4 py-2.5 transition-all duration-200">
                            <span className="font-extrabold text-lg text-neon-gold text-glow-gold">{n.number}</span>
                            <span className="text-xs text-text-secondary font-medium">{n.count} apps ({n.percent}%)</span>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Top 5 Cold */}
                    <div>
                      <h4 className="text-xs font-bold uppercase text-neon-pink tracking-wider mb-3">❄️ Top 5 Coldest Numbers</h4>
                      <div className="flex flex-col gap-2">
                        {[...analytics.numberStats].sort((a,b) => a.count - b.count).slice(0, 5).map((n, i) => (
                          <div key={i} className="flex justify-between items-center bg-white/[0.02] hover:bg-white/[0.04] border border-white/5 rounded-xl px-4 py-2.5 transition-all duration-200">
                            <span className="font-extrabold text-lg text-neon-pink text-glow-pink">{n.number}</span>
                            <span className="text-xs text-text-secondary font-medium">{n.count} apps ({n.percent}%)</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Visual Chart of Number Frequencies (Top 25) */}
                  <div className="bg-bg-surface-glass backdrop-blur-xl border border-white/5 rounded-2xl p-6 flex flex-col hover:border-white/10 transition-all duration-300">
                    <h3 className="text-base font-bold text-text-primary border-b border-white/5 pb-3 mb-5">
                      Hottest 25 Numbers Distribution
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
              )}

              {/* 2. FREQUENCIES TAB (10x10 Heatmap) */}
              {activeTab === 'frequencies' && (
                <div className="flex flex-col gap-6">
                  <div className="bg-bg-surface-glass backdrop-blur-xl border border-white/5 rounded-2xl p-6 hover:border-white/10 transition-all duration-300">
                    <div className="flex flex-col sm:flex-row justify-between sm:items-center border-b border-white/5 pb-4 mb-6 gap-2">
                      <div>
                        <h3 className="text-base font-bold text-text-primary">
                          10x10 Frequency Heatmap (00-99)
                        </h3>
                        <p className="text-xs text-text-secondary mt-1">Darker blue indicates higher frequency of appearances.</p>
                      </div>
                      <span className="text-[11px] font-semibold px-2.5 py-1 bg-yellow-500/10 border border-yellow-500/20 text-neon-gold rounded-full w-fit">
                        Gold border = Double (Kép)
                      </span>
                    </div>

                    <div className="grid grid-cols-5 sm:grid-cols-10 gap-2.5">
                      {analytics.numberStats.map((item, idx) => {
                        // Dynamically calculate opacity based on counts
                        const maxCount = Math.max(...analytics.numberStats.map(n => n.count)) || 1;
                        const minCount = Math.min(...analytics.numberStats.map(n => n.count)) || 0;
                        const relativeWeight = (item.count - minCount) / (maxCount - minCount);
                        const alpha = 0.08 + relativeWeight * 0.47; // range between 0.08 and 0.55

                        return (
                          <div 
                            key={idx} 
                            className="aspect-square flex flex-col items-center justify-center rounded-xl border font-semibold transition-all duration-300 cursor-pointer hover:scale-110 hover:z-10 hover:border-neon-cyan hover:shadow-lg hover:shadow-neon-cyan/20"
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
                      Full Probability Rankings (00-99)
                    </h3>
                    <div className="max-h-[500px] overflow-y-auto border border-white/5 rounded-xl scrollbar-thin">
                      <table className="w-full border-collapse text-left">
                        <thead>
                          <tr className="border-b border-white/5 bg-black/20 sticky top-0 backdrop-blur">
                            <th className="px-5 py-3.5 text-xs font-bold text-text-secondary uppercase tracking-wider">Rank</th>
                            <th className="px-5 py-3.5 text-xs font-bold text-text-secondary uppercase tracking-wider">Number</th>
                            <th className="px-5 py-3.5 text-xs font-bold text-text-secondary uppercase tracking-wider">Appearances</th>
                            <th className="px-5 py-3.5 text-xs font-bold text-text-secondary uppercase tracking-wider">Occurrence %</th>
                            <th className="px-5 py-3.5 text-xs font-bold text-text-secondary uppercase tracking-wider">Current Gap</th>
                            <th className="px-5 py-3.5 text-xs font-bold text-text-secondary uppercase tracking-wider">Double (Kép)</th>
                            <th className="px-5 py-3.5 text-xs font-bold text-text-secondary uppercase tracking-wider">Digit Sum</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-white/[0.02] bg-white/[0.01]">
                          {[...analytics.numberStats].sort((a,b) => b.count - a.count).map((item, index) => (
                            <tr key={item.number} className="hover:bg-white/[0.02] transition-colors duration-150">
                              <td className="px-5 py-3.5 text-sm text-text-secondary font-semibold">{index + 1}</td>
                              <td className="px-5 py-3.5 font-black text-neon-cyan text-base text-glow-cyan">{item.number}</td>
                              <td className="px-5 py-3.5 text-sm font-medium">{item.count} times</td>
                              <td className="px-5 py-3.5 text-sm font-medium">{item.percent}%</td>
                              <td className="px-5 py-3.5 text-sm font-medium text-text-secondary">{item.gap} draws ago</td>
                              <td className="px-5 py-3.5">
                                {item.isKep ? (
                                  <span className="px-2.5 py-0.5 rounded bg-yellow-500/10 border border-yellow-500/20 text-neon-gold text-xs font-bold uppercase tracking-wider">
                                    Kép
                                  </span>
                                ) : (
                                  <span className="text-text-muted text-xs font-medium">No</span>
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
              )}

              {/* 3. HEAD & TAIL TAB */}
              {activeTab === 'headtail' && (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  
                  {/* Head Frequencies */}
                  <div className="bg-bg-surface-glass backdrop-blur-xl border border-white/5 rounded-2xl p-6 flex flex-col hover:border-white/10 transition-all duration-300">
                    <h3 className="text-base font-bold text-text-primary border-b border-white/5 pb-3 mb-5">
                      Head (Tens Digit) Distributions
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
                            <th className="px-5 py-3 text-xs font-bold text-text-secondary uppercase">Head Digit</th>
                            <th className="px-5 py-3 text-xs font-bold text-text-secondary uppercase">Count</th>
                            <th className="px-5 py-3 text-xs font-bold text-text-secondary uppercase">Distribution %</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-white/[0.02] bg-white/[0.01]">
                          {analytics.headStats.map(h => (
                            <tr key={h.digit} className="hover:bg-white/[0.02] transition-colors">
                              <td className="px-5 py-3 font-bold text-neon-cyan text-base text-glow-cyan">{h.digit}</td>
                              <td className="px-5 py-3 text-sm font-medium">{h.count} times</td>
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
                      Tail (Units Digit) Distributions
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
                            <th className="px-5 py-3 text-xs font-bold text-text-secondary uppercase">Tail Digit</th>
                            <th className="px-5 py-3 text-xs font-bold text-text-secondary uppercase">Count</th>
                            <th className="px-5 py-3 text-xs font-bold text-text-secondary uppercase">Distribution %</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-white/[0.02] bg-white/[0.01]">
                          {analytics.tailStats.map(t => (
                            <tr key={t.digit} className="hover:bg-white/[0.02] transition-colors">
                              <td className="px-5 py-3 font-bold text-neon-green text-base text-glow-green">{t.digit}</td>
                              <td className="px-5 py-3 text-sm font-medium">{t.count} times</td>
                              <td className="px-5 py-3 text-sm font-medium text-text-secondary">{t.percent}%</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              )}

              {/* 4. LÔ GAN TAB */}
              {activeTab === 'logan' && (
                <div className="flex flex-col gap-6">
                  <div className="bg-bg-surface-glass backdrop-blur-xl border border-white/5 rounded-2xl p-6 hover:border-white/10 transition-all duration-300">
                    <div className="flex flex-col sm:flex-row justify-between sm:items-center border-b border-white/5 pb-4 mb-5 gap-2">
                      <div>
                        <h3 className="text-base font-bold text-text-primary">
                          Lô Gan Analysis (Cold numbers / Inactive streak)
                        </h3>
                        <p className="text-xs text-text-secondary mt-1">Identifies numbers with the longest streak since their last drawing appearance.</p>
                      </div>
                      <span className="text-xs text-neon-pink font-semibold text-glow-pink">Ordered by consecutive missing drawings</span>
                    </div>

                    <div className="border border-white/5 rounded-xl overflow-hidden">
                      <table className="w-full border-collapse text-left">
                        <thead>
                          <tr className="border-b border-white/5 bg-black/20">
                            <th className="px-5 py-3.5 text-xs font-bold text-text-secondary uppercase">Rank</th>
                            <th className="px-5 py-3.5 text-xs font-bold text-text-secondary uppercase">Number</th>
                            <th className="px-5 py-3.5 text-xs font-bold text-text-secondary uppercase">Missing Period</th>
                            <th className="px-5 py-3.5 text-xs font-bold text-text-secondary uppercase">Appearances Rate</th>
                            <th className="px-5 py-3.5 text-xs font-bold text-text-secondary uppercase">Total Apps</th>
                            <th className="px-5 py-3.5 text-xs font-bold text-text-secondary uppercase">Status Level</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-white/[0.02] bg-white/[0.01]">
                          {analytics.ganStats.slice(0, 20).map((item, index) => {
                            let statusClass = 'text-text-secondary';
                            let label = 'Normal';
                            if (item.gap >= 25) {
                              statusClass = 'text-neon-pink font-bold animate-pulse-slow text-glow-pink';
                              label = 'Extreme Cold';
                            } else if (item.gap >= 15) {
                              statusClass = 'text-neon-gold font-semibold text-glow-gold';
                              label = 'Cold Gan';
                            } else if (item.gap >= 8) {
                              statusClass = 'text-neon-cyan font-medium text-glow-cyan';
                              label = 'Cooling';
                            }

                            return (
                              <tr key={item.number} className="hover:bg-white/[0.015] transition-colors duration-150">
                                <td className="px-5 py-3.5 text-sm text-text-secondary font-semibold">{index + 1}</td>
                                <td className="px-5 py-3.5 font-black text-neon-cyan text-base text-glow-cyan">{item.number}</td>
                                <td className={`px-5 py-3.5 text-sm ${statusClass}`}>{item.gap} drawings</td>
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
              )}

              {/* 5. KÉP & SUMS TAB */}
              {activeTab === 'kepsum' && (
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                  {/* Lô Kép table */}
                  <div className="bg-bg-surface-glass backdrop-blur-xl border border-white/5 rounded-2xl p-6 flex flex-col lg:col-span-1 hover:border-white/10 transition-all duration-300">
                    <h3 className="text-base font-bold text-text-primary border-b border-white/5 pb-3 mb-4">
                      Double Numbers (Lô Kép)
                    </h3>
                    <div className="border border-white/5 rounded-xl overflow-hidden">
                      <table className="w-full border-collapse text-left">
                        <thead>
                          <tr className="border-b border-white/5 bg-black/20">
                            <th className="px-4 py-3 text-xs font-bold text-text-secondary uppercase">Number</th>
                            <th className="px-4 py-3 text-xs font-bold text-text-secondary uppercase">Count</th>
                            <th className="px-4 py-3 text-xs font-bold text-text-secondary uppercase">Percent %</th>
                            <th className="px-4 py-3 text-xs font-bold text-text-secondary uppercase">Gap</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-white/[0.02] bg-white/[0.01]">
                          {analytics.kepStats.map(item => (
                            <tr key={item.number} className="hover:bg-white/[0.02] transition-colors">
                              <td className="px-4 py-3 font-bold text-neon-gold text-base text-glow-gold">{item.number}</td>
                              <td className="px-4 py-3 text-sm font-medium">{item.count}x</td>
                              <td className="px-4 py-3 text-sm font-medium text-text-secondary">{item.percent}%</td>
                              <td className={`px-4 py-3 text-sm font-semibold ${item.gap >= 10 ? 'text-neon-pink text-glow-pink' : 'text-text-secondary'}`}>
                                {item.gap} draws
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
                      Digit Sum (Tổng đề) Modulo-10 Frequency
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
                            <th className="px-5 py-3.5 text-xs font-bold text-text-secondary uppercase">Digit Sum</th>
                            <th className="px-5 py-3.5 text-xs font-bold text-text-secondary uppercase">Match Numbers</th>
                            <th className="px-5 py-3.5 text-xs font-bold text-text-secondary uppercase">Appearances</th>
                            <th className="px-5 py-3.5 text-xs font-bold text-text-secondary uppercase">Percent %</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-white/[0.02] bg-white/[0.01]">
                          {analytics.sumStats.map(s => {
                            // Compile example numbers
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
                                <td className="px-5 py-3.5 font-bold text-neon-pink text-base text-glow-pink">Tổng {s.sum}</td>
                                <td className="px-5 py-3.5 text-xs text-text-secondary truncate max-w-xs">{examples.slice(0, 7).join(', ')}...</td>
                                <td className="px-5 py-3.5 text-sm font-medium">{s.count} times</td>
                                <td className="px-5 py-3.5 text-sm font-semibold text-text-secondary">{s.percent}%</td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              )}

              {/* 6. DRAWING HISTORY TAB */}
              {activeTab === 'history' && (
                <div className="bg-bg-surface-glass backdrop-blur-xl border border-white/5 rounded-2xl p-6 flex flex-col gap-6 hover:border-white/10 transition-all duration-300">
                  <div className="flex flex-col sm:flex-row justify-between sm:items-center border-b border-white/5 pb-4 gap-2">
                    <div>
                      <h3 className="text-base font-bold text-text-primary">
                        Raw Drawing Results Log
                      </h3>
                      <p className="text-xs text-text-secondary mt-1">Browse the latest individual drawing cards in chronological order.</p>
                    </div>
                    <span className="text-[11px] font-semibold px-3 py-1 bg-white/5 border border-white/10 text-text-secondary rounded-full w-fit">
                      Showing {(pagination.page - 1) * pagination.limit + 1} - {Math.min(pagination.page * pagination.limit, pagination.total)} of {pagination.total} results
                    </span>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
                    {drawingsData.map((d, index) => (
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
                        fetchDrawings(newPage);
                      }}
                      className="flex items-center gap-1.5 text-xs font-bold px-4 py-2 bg-white/[0.04] border border-white/10 rounded-lg hover:bg-white/[0.08] transition-all duration-200 disabled:opacity-30 disabled:hover:bg-white/[0.04]"
                    >
                      <ChevronLeft size={14} /> Previous
                    </button>
                    <span className="text-xs text-text-secondary font-bold">
                      Page {pagination.page} of {pagination.pages}
                    </span>
                    <button 
                      disabled={pagination.page >= pagination.pages}
                      onClick={() => {
                        const newPage = pagination.page + 1;
                        setDrawingsPage(newPage);
                        fetchDrawings(newPage);
                      }}
                      className="flex items-center gap-1.5 text-xs font-bold px-4 py-2 bg-white/[0.04] border border-white/10 rounded-lg hover:bg-white/[0.08] transition-all duration-200 disabled:opacity-30 disabled:hover:bg-white/[0.04]"
                    >
                      Next <ChevronRight size={14} />
                    </button>
                  </div>
                </div>
              )}
            </>
          )}
        </main>
      </div>

      {/* FOOTER */}
      <footer className="mt-12 border-t border-white/5 py-6 text-center text-xs text-text-muted font-medium tracking-wide">
        <p>&copy; 2026 Vietnam Traditional Lottery Pattern Analyzer. Built with React & Tailwind CSS.</p>
      </footer>
    </div>
  );
}
