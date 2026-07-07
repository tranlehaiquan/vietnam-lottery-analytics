import { crawlDate } from './crawler.js';
import { getDatabase } from './db.js';

async function runTest() {
  console.log('--- RUNNING CRAWLER TEST ---');
  try {
    // 1. Crawl Northern Lottery for July 5, 2026
    console.log('Testing Northern Lottery XSMB crawl...');
    const resultMB = await crawlDate('mien-bac', '05-07-2026');
    console.log('Northern crawl result:', resultMB);

    // 2. Crawl Southern Lottery for July 5, 2026
    console.log('\nTesting Southern Lottery XSMN crawl...');
    const resultMN = await crawlDate('mien-nam', '05-07-2026');
    console.log('Southern crawl result:', resultMN);

    // 3. Inspect database content
    const db = getDatabase();
    const drawings = db.prepare('SELECT * FROM drawings ORDER BY date DESC').all();
    console.log(`\nFound ${drawings.length} drawings in database:`);
    drawings.forEach(d => {
      const results = db.prepare('SELECT prize_name, value FROM prize_results WHERE drawing_id = ?').all(d.id);
      console.log(`- ID: ${d.id} | Region: ${d.region} | Province: ${d.province} | Date: ${d.date} | Prizes Count: ${results.length}`);
      if (results.length > 0) {
        console.log(`  Sample Prizes: Special = ${results.find(r => r.prize_name === 'DB')?.value}, G1 = ${results.find(r => r.prize_name === '1')?.value}`);
      }
    });

  } catch (err) {
    console.error('Test run failed:', err);
  }
}

runTest();
