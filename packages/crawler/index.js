import axios from 'axios';
import * as cheerio from 'cheerio';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const defaultCacheDir = path.join(__dirname, '.cache');

// Convert date format from dd/mm/yyyy or dd-mm-yyyy to yyyy-mm-dd
export function formatDateToSql(dateStr) {
  const clean = dateStr.trim();
  const parts = clean.split(/[-/]/);
  if (parts.length === 3) {
    // Pad with leading zeros if needed
    const day = parts[0].padStart(2, '0');
    const month = parts[1].padStart(2, '0');
    const year = parts[2];
    return `${year}-${month}-${day}`;
  }
  return dateStr;
}

// Convert date from Date object to dd-mm-yyyy for URL path
export function formatDateForUrl(dateObj) {
  const day = String(dateObj.getDate()).padStart(2, '0');
  const month = String(dateObj.getMonth() + 1).padStart(2, '0');
  const year = dateObj.getFullYear();
  return `${day}-${month}-${year}`;
}

const REGION_MAP = {
  'mien-bac': { code: 'MB', path: 'mien-bac', label: 'Miền Bắc' },
  'mien-nam': { code: 'MN', path: 'mien-nam', label: 'Miền Nam' },
  'mien-trung': { code: 'MT', path: 'mien-trung', label: 'Miền Trung' }
};

// Internal function to perform raw HTML fetch and parse operation
async function fetchAndParseDate(regionKey, dateStr) {
  const regionConfig = REGION_MAP[regionKey];
  if (!regionConfig) {
    throw new Error(`Invalid region: ${regionKey}`);
  }

  const url = `https://www.minhngoc.net.vn/ket-qua-xo-so/${regionConfig.path}/${dateStr}.html`;
  console.log(`[Crawler] Fetching URL from Web: ${url}`);

  const { data } = await axios.get(url, {
    headers: {
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/115.0.0.0 Safari/537.36',
      'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8',
      'Accept-Language': 'vi,en-US;q=0.7,en;q=0.3'
    },
    timeout: 10000
  });

  const $ = cheerio.load(data);
  const boxes = $('.box_kqxs');
  const drawings = [];

  boxes.each((idx, element) => {
    const box = $(element);
    
    // Extract title/date
    const titleLink = box.find('.top .title a').last();
    const rawDateStr = titleLink.text().trim(); // should be in format dd/mm/yyyy
    if (!rawDateStr || !/\d{2}[-/]\d{2}[-/]\d{4}/.test(rawDateStr)) {
      return; // skip invalid boxes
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

      const prizes = [];
      const prizeClasses = {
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

        const prizes = [];
        const prizeList = ['DB', '1', '2', '3', '4', '5', '6', '7', '8'];
        prizeList.forEach(prizeName => {
          let className = prizeName === 'DB' ? 'giaidb' : `giai${prizeName}`;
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

// Public function that handles caching
export async function crawlDate(regionKey, dateStr, options = {}) {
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
        return JSON.parse(cachedData);
      }
    } catch (err) {
      console.warn(`[Crawler] Failed to read cache: ${err.message}`);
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
    } catch (err) {
      console.warn(`[Crawler] Failed to write cache: ${err.message}`);
    }

    return drawings;
  } catch (error) {
    console.error(`[Crawler] Error crawling region ${regionKey} for date ${dateStr}:`, error.message);
    throw error;
  }
}

// Crawl historical range (date range) with caching options
export async function crawlRange(regionKey, daysCount = 100, onBatchSuccess = null, options = {}) {
  const regionConfig = REGION_MAP[regionKey];
  if (!regionConfig) {
    throw new Error(`Invalid region: ${regionKey}`);
  }

  console.log(`[Crawler] Starting crawl for region ${regionKey} spanning past ${daysCount} days (override: ${options.override === true})...`);
  let currentDate = new Date();
  let pagesToCrawl = Math.ceil(daysCount / 7) + 2; // Each page returns about 7-8 days of history
  const allDrawings = [];

  for (let i = 0; i < pagesToCrawl; i++) {
    const targetDateStr = formatDateForUrl(currentDate);
    try {
      const drawings = await crawlDate(regionKey, targetDateStr, options);
      allDrawings.push(...drawings);

      if (onBatchSuccess) {
        onBatchSuccess(drawings);
      }
      
      // Subtract 8 days to jump back to the next block of results
      currentDate.setDate(currentDate.getDate() - 8);
      
      // Delay to avoid spamming the host (skip delay on cache hit to speed up)
      const cacheFilePath = path.join(options.cacheDir || defaultCacheDir, `${regionKey}-${targetDateStr}.json`);
      const cacheHit = !options.override && fs.existsSync(cacheFilePath);
      
      if (!cacheHit) {
        await new Promise(resolve => setTimeout(resolve, 1500));
      }
    } catch (err) {
      console.error(`[Crawler] Skipping batch due to error at offset ${i}:`, err.message);
      // Wait longer on error
      await new Promise(resolve => setTimeout(resolve, 3000));
      currentDate.setDate(currentDate.getDate() - 8);
    }
  }

  console.log(`[Crawler] Crawl range finished. Total drawings processed: ${allDrawings.length}`);
  return allDrawings;
}
