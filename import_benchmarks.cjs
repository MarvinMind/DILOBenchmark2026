#!/usr/bin/env node

/**
 * Import benchmark data from JSON file to D1 database
 * Usage: node import_benchmarks.js
 */

const fs = require('fs');
const path = require('path');

// Read the benchmark data
const dataPath = path.join(__dirname, 'public/static/benchmark_data.json');
const benchmarkData = JSON.parse(fs.readFileSync(dataPath, 'utf8'));

console.log(`📊 Found ${benchmarkData.length} benchmark records to import`);

// Generate SQL INSERT statements in batches
const BATCH_SIZE = 100;
const batches = [];

for (let i = 0; i < benchmarkData.length; i += BATCH_SIZE) {
  const batch = benchmarkData.slice(i, i + BATCH_SIZE);
  const values = batch.map(record => {
    // Extract and clean values
    const type = (record.TYPE || '').replace(/'/g, "''");
    const file = (record.FILE || '').replace(/'/g, "''");
    const region = (record.REGION || '').replace(/'/g, "''");
    const country = (record.COUNTRY || '').replace(/'/g, "''");
    const date = record.DATE ? new Date(record.DATE).toISOString().split('T')[0] : '';
    const stream = (record.STREAM || '').replace(/'/g, "''");
    const industry1 = (record['INDUSTRY 1'] || '').replace(/'/g, "''");
    const industry2 = (record['INDUSTRY 2'] || '').replace(/'/g, "''");
    const pathVal = (record.PATH || '').replace(/'/g, "''");
    
    // Numeric values with defaults
    const va = parseFloat(record.VA) || 0;
    const bva = parseFloat(record.BVA) || 0;
    const nva = parseFloat(record.NVA) || 0;
    const as_val = parseFloat(record.AS) || 0;
    const ps = parseFloat(record.PS) || 0;
    const tr = parseFloat(record.TR) || 0;
    const ad = parseFloat(record.AD) || 0;
    const mw = parseFloat(record.MW) || 0;
    const tl = parseFloat(record.TL) || 0;
    const av = parseFloat(record.AV) || 0;
    const br = parseFloat(record.BR) || 0;
    const pr = parseFloat(record.PR) || 0;
    const ro = parseFloat(record.RO) || 0;
    const do_val = parseFloat(record.DO) || 0;
    const work = parseFloat(record.WORK) || 0;
    const study = parseFloat(record.STUDY) || 0;
    const sk = parseFloat(record.SK) || 0;
    const mk = parseFloat(record.MK) || 0;
    const co = parseFloat(record.CO) || 0;
    
    return `('${type}', '${file}', '${region}', '${country}', '${date}', '${stream}', '${industry1}', '${industry2}', '${pathVal}', ${va}, ${bva}, ${nva}, ${as_val}, ${ps}, ${tr}, ${ad}, ${mw}, ${tl}, ${av}, ${br}, ${pr}, ${ro}, ${do_val}, ${work}, ${study}, ${sk}, ${mk}, ${co})`;
  }).join(',\n  ');
  
  const sql = `INSERT INTO benchmarks (
  type, file, region, country, date, stream, industry1, industry2, path,
  va, bva, nva, as_val, ps, tr, ad, mw, tl, av, br, pr, ro, do_val, work, study, sk, mk, co
) VALUES
  ${values};`;
  
  batches.push(sql);
}

console.log(`✅ Generated ${batches.length} SQL batch files`);

// Write SQL files
const outputDir = path.join(__dirname, 'import_sql');
if (!fs.existsSync(outputDir)) {
  fs.mkdirSync(outputDir);
}

// Write each batch to a separate file
batches.forEach((sql, index) => {
  const filename = path.join(outputDir, `batch_${String(index + 1).padStart(3, '0')}.sql`);
  fs.writeFileSync(filename, sql);
  console.log(`  📝 Written: batch_${String(index + 1).padStart(3, '0')}.sql (${sql.split('\n').length} lines)`);
});

// Create a master import script
const masterScript = batches.map((_, index) => 
  `-- Batch ${index + 1} of ${batches.length}\n` +
  `-- Records ${index * BATCH_SIZE + 1} to ${Math.min((index + 1) * BATCH_SIZE, benchmarkData.length)}\n` +
  `.read import_sql/batch_${String(index + 1).padStart(3, '0')}.sql`
).join('\n\n');

fs.writeFileSync(path.join(__dirname, 'import_all.sql'), masterScript);

console.log(`\n✅ Import files ready!`);
console.log(`\n📌 Next steps:`);
console.log(`1. Run locally (development):`);
console.log(`   npx wrangler d1 execute webapp-benchmarks --local --file=import_sql/batch_001.sql`);
console.log(`   (repeat for each batch file)`);
console.log(`\n2. Run in production:`);
console.log(`   npx wrangler d1 execute webapp-benchmarks --file=import_sql/batch_001.sql`);
console.log(`   (repeat for each batch file)`);
console.log(`\n3. Or use the combined script (for production only - may timeout):`);
console.log(`   npx wrangler d1 execute webapp-benchmarks --file=import_all.sql`);

// Also create a single-file version (may be too large)
const singleFileSQL = `-- Import all ${benchmarkData.length} benchmark records
-- Generated: ${new Date().toISOString()}

DELETE FROM benchmarks WHERE id > 3;

${batches.join('\n\n')}`;

fs.writeFileSync(path.join(__dirname, 'import_single.sql'), singleFileSQL);
console.log(`\n📝 Also created: import_single.sql (single file with all records)`);
