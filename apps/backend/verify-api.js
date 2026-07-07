import axios from 'axios';

async function verify() {
  console.log('--- STARTING SYSTEM INTEGRATION TEST ---');
  try {
    // 1. Trigger crawl for XSMB (past 30 days) via API
    console.log('\n1. Sending crawl request to Express API...');
    const crawlRes = await axios.post('http://localhost:5001/api/crawl', {
      region: 'mien-bac',
      days: 30
    });
    console.log('Crawl API Response:', crawlRes.data);

    // 2. Fetch computed analytics via API
    console.log('\n2. Fetching calculated analytics for Miền Bắc...');
    const analyticsRes = await axios.get('http://localhost:5001/api/analytics?region=MB');
    
    const data = analyticsRes.data;
    console.log('Analytics Response Summary:');
    console.log(`- Total drawings: ${data.totalDrawings}`);
    console.log(`- Total numbers scanned: ${data.totalTailsCount}`);
    
    // Sort and show top 5 hot numbers
    const hotNumbers = [...data.numberStats].sort((a,b) => b.count - a.count).slice(0, 5);
    console.log('\n🔥 Top 5 Hot Numbers in past 30 days:');
    hotNumbers.forEach(n => console.log(`  Number: ${n.number} | Count: ${n.count}x | Rate: ${n.percent}%`));

    // Sort and show top 5 gan (coldest gaps)
    const ganNumbers = data.ganStats.slice(0, 5);
    console.log('\n❄️ Top 5 Cold Gaps (Lô Gan):');
    ganNumbers.forEach(n => console.log(`  Number: ${n.number} | Gap: ${n.gap} drawings | Appearances: ${n.count}x`));

    // Show head stats
    console.log('\nDigit Heads Distribution:');
    data.headStats.forEach(h => console.log(`  Head: ${h.digit} | Count: ${h.count}x (${h.percent}%)`));

    // Show double numbers stats
    console.log('\nDouble Numbers (Lô Kép):');
    data.kepStats.forEach(k => console.log(`  Number: ${k.number} | Count: ${k.count}x | Gap: ${k.gap} draws`));

    console.log('\n--- SYSTEM INTEGRATION TEST SUCCESSFUL ---');
  } catch (error) {
    console.error('Integration test failed:', error.message);
    if (error.response) {
      console.error('Error payload:', error.response.data);
    }
  }
}

verify();
