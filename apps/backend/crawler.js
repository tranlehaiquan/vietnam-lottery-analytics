import { crawlDate as rawCrawlDate, crawlRange as rawCrawlRange } from '@vietnam-lottery/crawler';
import { insertDrawing, insertPrizeResult, clearDrawingResults } from './db.js';

// Helper function to save crawled drawings structures to SQLite database
function saveDrawingsToDb(drawings) {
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
export async function crawlDate(regionKey, dateStr, options = {}) {
  try {
    const drawings = await rawCrawlDate(regionKey, dateStr, options);
    const drawingsCount = saveDrawingsToDb(drawings);
    return { success: true, drawingsCount };
  } catch (error) {
    console.error(`Error saving drawings for region ${regionKey} on date ${dateStr}:`, error.message);
    throw error;
  }
}

// Wrapper for crawling historical range and syncing to the database (supports options like override)
export async function crawlRange(regionKey, daysCount = 100, options = {}) {
  try {
    if (regionKey === 'all') {
      console.log(`Starting crawl database sync for ALL regions spanning past ${daysCount} days (override: ${options.override === true})...`);
      let totalDrawingsScraped = 0;
      const regions = ['mien-bac', 'mien-nam', 'mien-trung'];
      for (const r of regions) {
        console.log(`\n--- Crawling region: ${r} ---`);
        await rawCrawlRange(r, daysCount, (batchDrawings) => {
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
    await rawCrawlRange(regionKey, daysCount, (batchDrawings) => {
      totalDrawingsScraped += saveDrawingsToDb(batchDrawings);
    }, options);

    console.log(`Crawl database sync finished. Total drawings processed: ${totalDrawingsScraped}`);
    return { totalDrawingsScraped };
  } catch (error) {
    console.error(`Error during crawlRange sync for region ${regionKey}:`, error.message);
    throw error;
  }
}
