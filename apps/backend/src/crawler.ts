import { crawlDate as rawCrawlDate, crawlRange as rawCrawlRange } from '@vietnam-lottery/crawler';
import type { Drawing, CrawlOptions } from '@vietnam-lottery/crawler';
import { insertDrawing, insertPrizeResult, clearDrawingResults } from './db/queries/drawings.ts';

export interface CrawlResult {
  success?: boolean;
  drawingsCount?: number;
  totalDrawingsScraped: number;
}

// Helper function to save crawled drawings structures to database
async function saveDrawingsToDb(drawings: Drawing[]): Promise<number> {
  let count = 0;
  for (const d of drawings) {
    const drawingId = await insertDrawing({
      region: d.region,
      province: d.province,
      date: d.date
    });

    // Clear existing results for this drawing to prevent duplicates
    await clearDrawingResults(drawingId);

    // Save prize results
    for (const p of d.prizes) {
      await insertPrizeResult({
        drawingId,
        prizeName: p.prizeName,
        value: p.value
      });
    }
    count++;
  }
  return count;
}

// Wrapper for crawling historical range and syncing to the database
export async function crawlRange(
  regionKey: string,
  daysCount: number = 100,
  options: CrawlOptions = {}
): Promise<CrawlResult> {
  try {
    if (regionKey === 'all') {
      console.log(`Starting crawl database sync for ALL regions spanning past ${daysCount} days (override: ${options.override === true})...`);
      let totalDrawingsScraped = 0;
      const regions = ['mien-bac', 'mien-nam', 'mien-trung'];
      for (const r of regions) {
        console.log(`\n--- Crawling region: ${r} ---`);
        await rawCrawlRange(
          r,
          daysCount,
          async (batchDrawings: Drawing[]) => {
            totalDrawingsScraped += await saveDrawingsToDb(batchDrawings);
          },
          options
        );
        await new Promise((resolve) => setTimeout(resolve, 1000));
      }
      console.log(`\nCrawl database sync finished for ALL regions. Total drawings processed: ${totalDrawingsScraped}`);
      return { totalDrawingsScraped };
    }

    console.log(`Starting crawl database sync for region ${regionKey} spanning past ${daysCount} days (override: ${options.override === true})...`);
    let totalDrawingsScraped = 0;

    await rawCrawlRange(
      regionKey,
      daysCount,
      async (batchDrawings: Drawing[]) => {
        totalDrawingsScraped += await saveDrawingsToDb(batchDrawings);
      },
      options
    );

    console.log(`Crawl database sync finished. Total drawings processed: ${totalDrawingsScraped}`);
    return { totalDrawingsScraped };
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : String(error);
    console.error(`Error during crawlRange sync for region ${regionKey}:`, message);
    throw error;
  }
}
