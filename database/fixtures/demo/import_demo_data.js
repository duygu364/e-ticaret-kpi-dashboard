'use strict';

/**
 * Demo verilerini doğrudan import pipeline üzerinden yükler.
 * HTTP API'yi bypass eder — sunum hazırlığı için.
 *
 * Çalıştır: node database/fixtures/demo/import_demo_data.js
 * (Proje kök dizininden çalıştırılmalı)
 */

const path = require('path');

// node_modules backend altında — NODE_PATH ile çöz
process.env.NODE_PATH = path.join(__dirname, '../../../backend/node_modules');
require('module').Module._initPaths();

const envPath = path.join(__dirname, '../../../backend/.env');
require('dotenv').config({ path: envPath });

const BACKEND = path.join(__dirname, '../../../backend/src');

const { pool }      = require(path.join(BACKEND, 'config/database'));
const importModel   = require(path.join(BACKEND, 'models/import'));
const { parseCsv } = require(path.join(BACKEND, 'importer/parsers/csvParser'));
const validator     = require(path.join(BACKEND, 'importer/validator'));
const { runImport } = require(path.join(BACKEND, 'importer/importer'));
const { runAllKpi } = require(path.join(BACKEND, 'kpi/runner'));

const MAPPINGS = {
  channel_mapping: require(path.join(BACKEND, 'importer/config/channelMappingMapping')),
  campaigns:       require(path.join(BACKEND, 'importer/config/campaignsMapping')),
  ga4_traffic:     require(path.join(BACKEND, 'importer/config/ga4TrafficMapping')),
};

const DEMO_FILES = [
  { file: 'kanal_eslemesi_demo.csv',       sourceTable: 'channel_mapping' },
  { file: 'kampanyalar_q2_2025.csv',       sourceTable: 'campaigns'       },
  { file: 'ga4_trafik_nisan2025_bulk.csv', sourceTable: 'ga4_traffic'     },
];

const DEMO_DIR    = __dirname;
const ADMIN_USER_ID = 2;

async function importFile({ file, sourceTable }) {
  const filePath = path.join(DEMO_DIR, file);
  const mapping  = MAPPINGS[sourceTable];

  console.log(`\n► ${file} (${sourceTable})`);

  const importId = await importModel.create({
    userId: ADMIN_USER_ID,
    sourceTable,
    filename: file,
    fileType: 'csv',
  });
  console.log(`  Import ID: ${importId}`);

  const { rows } = await parseCsv(filePath);
  console.log(`  Parse: ${rows.length} satır`);

  const { validRows, invalidRows } = await validator.validateRows(rows, mapping);
  console.log(`  Geçerli: ${validRows.length} | Hatalı: ${invalidRows.length}`);
  if (invalidRows.length > 0) console.log('  İlk hata:', JSON.stringify(invalidRows[0]).slice(0, 120));

  const result = await runImport({ rows: validRows, mapping, importId });
  console.log(`  ✓ başarılı=${result.successRows}, hatalı=${result.errorRows}`);
  return result;
}

async function main() {
  console.log('=== Sporthink Demo Veri Import ===');
  for (const demo of DEMO_FILES) {
    try {
      await importFile(demo);
    } catch (err) {
      console.error(`  ✗ HATA (${demo.file}):`, err.message);
    }
  }

  console.log('\n► KPI yeniden hesaplanıyor...');
  try {
    const results = await runAllKpi(ADMIN_USER_ID);
    results.forEach(r => console.log(`  ${r.table}: ${r.rows} satır (${r.durationMs}ms)`));
    console.log('\n✓ Tamamlandı.');
  } catch (err) {
    console.error('KPI hatası:', err.message);
  }

  await pool.end();
}

main().catch(err => { console.error('FATAL:', err); process.exit(1); });
