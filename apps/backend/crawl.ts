import { crawlRange } from './src/crawler.ts';

async function run(): Promise<void> {
  const rawArgs = process.argv.slice(2);
  
  // Parse flags and standard arguments
  const flags = rawArgs.filter(arg => arg.startsWith('-'));
  const args = rawArgs.filter(arg => !arg.startsWith('-'));

  const region = args[0] || 'mien-bac';
  const days = parseInt(args[1], 10) || 100;
  const override = flags.includes('--override') || flags.includes('-o');

  console.log(`=== STARTING CRAWL CLI SCRIPT ===`);
  console.log(`Target Region: ${region}`);
  console.log(`Spanning: ${days} days`);
  console.log(`Override Cache: ${override}`);
  console.log(`---------------------------------`);

  try {
    const result = await crawlRange(region, days, { override });
    console.log(`---------------------------------`);
    console.log(`=== CRAWL SUCCESS ===`);
    console.log(`Successfully parsed and saved ${result.totalDrawingsScraped} drawings to SQLite.`);
    process.exit(0);
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    console.log(`---------------------------------`);
    console.error(`=== CRAWL CRITICAL ERROR ===`);
    console.error(message);
    process.exit(1);
  }
}

run();
