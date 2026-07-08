import axios from 'axios';
import * as cheerio from 'cheerio';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const defaultCacheDir = path.join(__dirname, '.cache');

// --- Types ---

export interface Prize {
  prizeName: string;
  value: string;
}

export interface Drawing {
  region: string;
  province: string;
  date: string;
  prizes: Prize[];
}

export interface CrawlOptions {
  override?: boolean;
  cacheDir?: string;
}

interface RegionConfig {
  code: string;
  path: string;
  label: string;
}

// --- Constants ---

const REGION_MAP: Record<string, RegionConfig> = {
  'mien-bac': { code: 'MB', path: 'mien-bac', label: 'Miền Bắc' },
  'mien-nam': { code: 'MN', path: 'mien-nam', label: 'Miền Nam' },
  'mien-trung': { code: 'MT', path: 'mien-trung', label: 'Miền Trung' }
};

// --- Helpers ---

// Convert date format from dd/mm/yyyy or dd-mm-yyyy to yyyy-mm-dd
export function formatDateToSql(dateStr: string): string {
  const clean = dateStr.trim();
  const parts = clean.split(/[-/]/);
  if (parts.length === 3) {
    const day = parts[0].padStart(2, '0');
    const month = parts[1].padStart(2, '0');
    const year = parts[2];
    return `${year}-${month}-${day}`;
  }
  return dateStr;
}

// Convert date from Date object to dd-mm-yyyy for URL path
export function formatDateForUrl(dateObj: Date): string {
  const day = String(dateObj.getDate()).padStart(2, '0');
  const month = String(dateObj.getMonth() + 1).padStart(2, '0');
  const year = dateObj.getFullYear();
  return `${day}-${month}-${year}`;
}

// --- Internal fetch & parse ---

async function fetchAndParseDate(regionKey: string, dateStr: string): Promise<Drawing[]> {
  const regionConfig = REGION_MAP[regionKey];
  if (!regionConfig) {
    throw new Error(`Invalid region: ${regionKey}`);
  }

  const url = `https://www.minhngoc.net.vn/ket-qua-xo-so/${regionConfig.path}/${dateStr}.html`;
  console.log(`[Crawler] Fetching URL from Web: ${url}`);

  const { data } = await axios.get<string>(url, {
    headers: {
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/115.0.0.0 Safari/537.36',
      'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8',
      'Accept-Language': 'vi,en-US;q=0.7,en;q=0.3'
    },
    timeout: 10000
  });

  const $ = cheerio.load(data);
  const boxes = $('.box_kqxs');
  const drawings: Drawing[] = [];

  boxes.each((_idx, element) => {
    const box = $(element);
    
    // Extract title/date
    const titleLink = box.find('.top .title a').last();
    const rawDateStr = titleLink.text().trim();
    if (!rawDateStr || !/\d{2}[-/]\d{2}[-/]\d{4}/.test(rawDateStr)) {
      return;
    }

    const sqlDate = formatDateToSql(rawDateStr);

    // Determine region code based on title
    const titleText = box.find('.top .title').text().toLowerCase();
    let detectedRegion = regionConfig.code;
    if (titleText.includes('miền bắc')) detectedRegion = 'MB';
    else if (titleText.includes('miền nam')) detectedRegion = 'MN';
    else if (titleText.includes('miền trung')) detectedRegion = 'MT';

    if (detectedRegion === 'MB') {
      // Northern Lottery Structure
      const table = box.find('table.bkqtinhmienbac');
      if (table.length === 0) return;

      const prizes: Prize[] = [];
      const prizeClasses: Record<string, string> = {
        'DB': '.giaidb',
        '1': '.giai1',
        '2': '.giai2',
        '3': '.giai3',
        '4': '.giai4',
        '5': '.giai5',
        '6': '.giai6',
        '7': '.giai7'
      };

      for (const [prizeName, cssClass] of Object.entries(prizeClasses)) {
        const cells = table.find(cssClass);
        cells.find('div').each((_, div) => {
          const num = $(div).text().trim();
          if (num) {
            prizes.push({ prizeName, value: num });
          }
        });
      }

      drawings.push({
        region: 'MB',
        province: 'Miền Bắc',
        date: sqlDate,
        prizes
      });
    } else {
      // Southern / Central Lottery Structure (Multi-province columns)
      const provinceTables = box.find('table.rightcl');
      if (provinceTables.length === 0) return;

      provinceTables.each((_, provTableEl) => {
        const provTable = $(provTableEl);
        const provName = provTable.find('.tinh a').text().trim() || provTable.find('.tinh').text().trim();
        if (!provName) return;

        const prizes: Prize[] = [];
        const prizeList = ['DB', '1', '2', '3', '4', '5', '6', '7', '8'];
        prizeList.forEach(prizeName => {
          const className = prizeName === 'DB' ? 'giaidb' : `giai${prizeName}`;
          const cell = provTable.find(`.${className}`);
          cell.find('div').each((_, div) => {
            const num = $(div).text().trim();
            if (num) {
              prizes.push({ prizeName, value: num });
            }
          });
        });

        drawings.push({
          region: detectedRegion,
          province: provName,
          date: sqlDate,
          prizes
        });
      });
    }
  });

  return drawings;
}

// --- Public API ---

// Crawl a single date with file-based caching
export async function crawlDate(regionKey: string, dateStr: string, options: CrawlOptions = {}): Promise<Drawing[]> {
  const override = options.override === true;
  const cacheDir = options.cacheDir || defaultCacheDir;
  
  const cacheKey = `${regionKey}-${dateStr}.json`;
  const cacheFilePath = path.join(cacheDir, cacheKey);

  // Check cache first
  if (!override) {
    try {
      if (fs.existsSync(cacheFilePath)) {
        console.log(`[Crawler] Cache HIT for ${regionKey} / ${dateStr}`);
        const cachedData = fs.readFileSync(cacheFilePath, 'utf8');
        return JSON.parse(cachedData) as Drawing[];
      }
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : String(err);
      console.warn(`[Crawler] Failed to read cache: ${message}`);
    }
  }

  // Fetch fresh data
  try {
    const drawings = await fetchAndParseDate(regionKey, dateStr);

    // Save to cache file
    try {
      if (!fs.existsSync(cacheDir)) {
        fs.mkdirSync(cacheDir, { recursive: true });
      }
      fs.writeFileSync(cacheFilePath, JSON.stringify(drawings, null, 2), 'utf8');
      console.log(`[Crawler] Cached ${drawings.length} drawings locally to ${cacheKey}`);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : String(err);
      console.warn(`[Crawler] Failed to write cache: ${message}`);
    }

    return drawings;
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : String(error);
    console.error(`[Crawler] Error crawling region ${regionKey} for date ${dateStr}:`, message);
    throw error;
  }
}

// Crawl historical range (date range) with caching options
export async function crawlRange(
  regionKey: string,
  daysCount: number = 100,
  onBatchSuccess: ((drawings: Drawing[]) => void) | null = null,
  options: CrawlOptions = {}
): Promise<Drawing[]> {
  const regionConfig = REGION_MAP[regionKey];
  if (!regionConfig) {
    throw new Error(`Invalid region: ${regionKey}`);
  }

  console.log(`[Crawler] Starting crawl for region ${regionKey} spanning past ${daysCount} days (override: ${options.override === true})...`);
  const currentDate = new Date();
  const pagesToCrawl = Math.ceil(daysCount / 7) + 2;
  const allDrawings: Drawing[] = [];

  // Generate target dates list
  const datesToCrawl: string[] = [];
  const tempDate = new Date(currentDate);
  for (let i = 0; i < pagesToCrawl; i++) {
    datesToCrawl.push(formatDateForUrl(tempDate));
    tempDate.setDate(tempDate.getDate() - 8);
  }

  const concurrencyLimit = 3;
  const chunkDelayMs = 2000;
  const cacheDir = options.cacheDir || defaultCacheDir;

  for (let i = 0; i < datesToCrawl.length; i += concurrencyLimit) {
    const chunk = datesToCrawl.slice(i, i + concurrencyLimit);
    
    // Check if there is any cache miss in this chunk to warrant a rate-limit sleep
    let hasCacheMiss = false;
    for (const dateStr of chunk) {
      const cacheFilePath = path.join(cacheDir, `${regionKey}-${dateStr}.json`);
      const cacheHit = !options.override && fs.existsSync(cacheFilePath);
      if (!cacheHit) {
        hasCacheMiss = true;
      }
    }

    console.log(`[Crawler] Processing dates batch: ${chunk.join(', ')}`);

    const chunkPromises = chunk.map(async (dateStr) => {
      try {
        const drawings = await crawlDate(regionKey, dateStr, options);
        return drawings;
      } catch (err: unknown) {
        const message = err instanceof Error ? err.message : String(err);
        console.error(`[Crawler] Skipping batch due to error for date ${dateStr}:`, message);
        return [];
      }
    });

    const chunkResults = await Promise.all(chunkPromises);
    for (const drawings of chunkResults) {
      if (drawings.length > 0) {
        allDrawings.push(...drawings);
        if (onBatchSuccess) {
          onBatchSuccess(drawings);
        }
      }
    }

    // Rate limiting delay between network request chunks
    if (i + concurrencyLimit < datesToCrawl.length && hasCacheMiss) {
      console.log(`[Crawler] Pausing for ${chunkDelayMs}ms to rate-limit requests...`);
      await new Promise(resolve => setTimeout(resolve, chunkDelayMs));
    }
  }

  console.log(`[Crawler] Crawl range finished. Total drawings processed: ${allDrawings.length}`);
  return allDrawings;
}
