import { crawlDate as rawCrawlDate, crawlRange as rawCrawlRange } from '@vietnam-lottery/crawler';
import type { Drawing, CrawlOptions } from '@vietnam-lottery/crawler';
import { insertDrawing, insertPrizeResult, clearDrawingResults } from './db.ts';

// --- Types ---

interface CrawlResult {
  success?: boolean;
  drawingsCount?: number;
  totalDrawingsScraped: number;
}

// Helper function to save crawled drawings structures to SQLite database
function saveDrawingsToDb(drawings: Drawing[]): number {
  let count = 0;
  for (const d of drawings) {
    const drawingId = insertDrawing({
      region: d.region,
      province: d.province,
      date: d.date
    });

    // Clear existing results for this drawing to prevent duplicates
    clearDrawingResults(drawingId);

    // Save prize results
    for (const p of d.prizes) {
      insertPrizeResult({
        drawingId,
        prizeName: p.prizeName,
        value: p.value
      });
    }
    count++;
  }
  return count;
}

// Wrapper for crawling a specific date and saving to the database (supports options like override)
export async function crawlDate(regionKey: string, dateStr: string, options: CrawlOptions = {}): Promise<CrawlResult> {
  try {
    const drawings = await rawCrawlDate(regionKey, dateStr, options);
    const drawingsCount = saveDrawingsToDb(drawings);
    return { success: true, drawingsCount, totalDrawingsScraped: drawingsCount };
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : String(error);
    console.error(`Error saving drawings for region ${regionKey} on date ${dateStr}:`, message);
    throw error;
  }
}

// Wrapper for crawling historical range and syncing to the database (supports options like override)
export async function crawlRange(regionKey: string, daysCount: number = 100, options: CrawlOptions = {}): Promise<CrawlResult> {
  try {
    if (regionKey === 'all') {
      console.log(`Starting crawl database sync for ALL regions spanning past ${daysCount} days (override: ${options.override === true})...`);
      let totalDrawingsScraped = 0;
      const regions = ['mien-bac', 'mien-nam', 'mien-trung'];
      for (const r of regions) {
        console.log(`\n--- Crawling region: ${r} ---`);
        await rawCrawlRange(r, daysCount, (batchDrawings: Drawing[]) => {
          totalDrawingsScraped += saveDrawingsToDb(batchDrawings);
        }, options);
        // Short pause between regions if not fully loaded from cache
        await new Promise(resolve => setTimeout(resolve, 1000));
      }
      console.log(`\nCrawl database sync finished for ALL regions. Total drawings processed: ${totalDrawingsScraped}`);
      return { totalDrawingsScraped };
    }

    console.log(`Starting crawl database sync for region ${regionKey} spanning past ${daysCount} days (override: ${options.override === true})...`);
    let totalDrawingsScraped = 0;
    
    // Scrape batches and persist them instantly
    await rawCrawlRange(regionKey, daysCount, (batchDrawings: Drawing[]) => {
      totalDrawingsScraped += saveDrawingsToDb(batchDrawings);
    }, options);

    console.log(`Crawl database sync finished. Total drawings processed: ${totalDrawingsScraped}`);
    return { totalDrawingsScraped };
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : String(error);
    console.error(`Error during crawlRange sync for region ${regionKey}:`, message);
    throw error;
  }
}
