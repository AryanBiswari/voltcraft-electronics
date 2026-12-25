import fs from 'fs';
import path from 'path';
import { closePool, pool } from './pool';

async function migrate(): Promise<void> {
  const schemaPath = path.resolve(__dirname, 'schema.sql');
  const sql = fs.readFileSync(schemaPath, 'utf-8');

  console.log('Running database schema migration...');
  await pool.query(sql);
  console.log('Schema migration completed successfully.');
}

migrate()
  .catch((err) => {
    console.error('Migration failed:', err);
    process.exitCode = 1;
  })
  .finally(async () => {
    await closePool();
  });
