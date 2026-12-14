const { Pool } = require('pg');
const pool = new Pool({
  connectionString: 'postgresql://postgres.fdkjrnpkfhkqtuuqgkwp:TexTracer1***@aws-0-ap-south-1.pooler.supabase.com:5432/postgres',
  ssl: { rejectUnauthorized: false }
});

async function main() {
  const sql = `
    UPDATE chain_anchors 
    SET status = 'confirmed',
        tx_hash = '7a36b1988f27f4640e0c477e94933e7c8a08a8ed7da5736de9f4c86861fa95c9',
        block_number = 71,
        confirmations = 5,
        submitted_at = NOW(),
        confirmed_at = NOW()
    WHERE chain_code = 'multichain';
  `;
  const res = await pool.query(sql);
  console.log('Confirmed MultiChain records count:', res.rowCount);
  await pool.end();
}
main().catch(console.error);
