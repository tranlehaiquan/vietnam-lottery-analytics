import { getDatabase } from './db.js';

export function getProvinces() {
  const db = getDatabase();
  const query = db.prepare('SELECT DISTINCT region, province FROM drawings ORDER BY region, province');
  return query.all();
}

export function computeAnalytics({ region, province, startDate, endDate }) {
  const db = getDatabase();

  // Build dynamic query
  let sql = `
    SELECT d.id as drawing_id, d.region, d.province, d.date, r.prize_name, r.value
    FROM drawings d
    JOIN prize_results r ON d.id = r.drawing_id
    WHERE 1=1
  `;
  const params = [];

  if (region) {
    sql += ' AND d.region = ?';
    params.push(region);
  }
  if (province) {
    sql += ' AND d.province = ?';
    params.push(province);
  }
  if (startDate) {
    sql += ' AND d.date >= ?';
    params.push(startDate);
  }
  if (endDate) {
    sql += ' AND d.date <= ?';
    params.push(endDate);
  }

  // Sort chronologically (newest first for gap calculation)
  sql += ' ORDER BY d.date DESC, d.id DESC';

  const rows = db.prepare(sql).all(...params);

  // Group by drawing to compute drawing-level statistics and chronological order
  const drawingsMap = new Map();
  for (const row of rows) {
    if (!drawingsMap.has(row.drawing_id)) {
      drawingsMap.set(row.drawing_id, {
        id: row.drawing_id,
        date: row.date,
        region: row.region,
        province: row.province,
        tails: []
      });
    }
    const tail = row.value.slice(-2); // Get the 2-digit tail
    if (tail.length === 2 && /^\d+$/.test(tail)) {
      drawingsMap.get(row.drawing_id).tails.push(tail);
    }
  }

  // Convert map to array sorted by date descending (newest first)
  const drawings = Array.from(drawingsMap.values()).sort((a, b) => {
    return b.date.localeCompare(a.date) || b.id - a.id;
  });

  const totalDrawings = drawings.length;
  let totalTailsCount = 0;

  // Initialize statistics maps
  const frequencies = {}; // 00-99 -> count
  const headFrequencies = {}; // 0-9 -> count
  const tailFrequencies = {}; // 0-9 -> count
  const sumFrequencies = {}; // 0-9 -> count
  const gaps = {}; // 00-99 -> gap (drawings since last appearance)

  // Initialize lists
  for (let i = 0; i < 100; i++) {
    const numStr = String(i).padStart(2, '0');
    frequencies[numStr] = 0;
    gaps[numStr] = -1; // -1 means never appeared in the dataset
  }
  for (let i = 0; i < 10; i++) {
    const dStr = String(i);
    headFrequencies[dStr] = 0;
    tailFrequencies[dStr] = 0;
    sumFrequencies[dStr] = 0;
  }

  // Chronological traversal to count frequencies and calculate gaps
  // Since drawings is sorted newest-first:
  // Index 0 is the latest drawing.
  // The first time we encounter a number `XX` at drawings index `k`, its current gap is `k`.
  drawings.forEach((drawing, index) => {
    const seenInDrawing = new Set();
    
    drawing.tails.forEach(tail => {
      totalTailsCount++;
      frequencies[tail]++;
      
      // Update head frequency (tens digit)
      const head = tail[0];
      headFrequencies[head]++;

      // Update tail frequency (units digit)
      const tDigit = tail[1];
      tailFrequencies[tDigit]++;

      // Update sum frequency (modulo 10)
      const sum = String((parseInt(head) + parseInt(tDigit)) % 10);
      sumFrequencies[sum]++;

      seenInDrawing.add(tail);
    });

    // Calculate gap for numbers seen in this drawing
    seenInDrawing.forEach(tail => {
      if (gaps[tail] === -1) {
        gaps[tail] = index; // Gap in terms of number of drawings
      }
    });
  });

  // For numbers that never appeared, set their gap to totalDrawings
  for (let i = 0; i < 100; i++) {
    const numStr = String(i).padStart(2, '0');
    if (gaps[numStr] === -1) {
      gaps[numStr] = totalDrawings;
    }
  }

  // Format response data
  const numberStats = [];
  for (let i = 0; i < 100; i++) {
    const numStr = String(i).padStart(2, '0');
    const count = frequencies[numStr];
    const percent = totalTailsCount > 0 ? (count / totalTailsCount) * 100 : 0;
    const isKep = numStr[0] === numStr[1];
    const sumVal = (parseInt(numStr[0]) + parseInt(numStr[1])) % 10;

    numberStats.push({
      number: numStr,
      count,
      percent: parseFloat(percent.toFixed(3)),
      gap: gaps[numStr],
      isKep,
      sum: sumVal
    });
  }

  const headStats = Object.keys(headFrequencies).map(digit => ({
    digit,
    count: headFrequencies[digit],
    percent: totalTailsCount > 0 ? parseFloat(((headFrequencies[digit] / totalTailsCount) * 100).toFixed(3)) : 0
  }));

  const tailStats = Object.keys(tailFrequencies).map(digit => ({
    digit,
    count: tailFrequencies[digit],
    percent: totalTailsCount > 0 ? parseFloat(((tailFrequencies[digit] / totalTailsCount) * 100).toFixed(3)) : 0
  }));

  const sumStats = Object.keys(sumFrequencies).map(sum => ({
    sum: parseInt(sum),
    count: sumFrequencies[sum],
    percent: totalTailsCount > 0 ? parseFloat(((sumFrequencies[sum] / totalTailsCount) * 100).toFixed(3)) : 0
  }));

  // Lô Kép subset
  const kepStats = numberStats.filter(item => item.isKep);

  // Top Gaps (Lô Gan)
  const ganStats = [...numberStats].sort((a, b) => b.gap - a.gap);

  return {
    totalDrawings,
    totalTailsCount,
    numberStats, // 00-99
    headStats,   // 0-9 heads
    tailStats,   // 0-9 tails
    sumStats,    // 0-9 sums
    kepStats,    // double numbers
    ganStats     // sorted by gap
  };
}
