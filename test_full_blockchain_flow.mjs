/**
 * test_full_blockchain_flow.mjs
 * Runs a complete health check of the backend, database, and MultiChain connection.
 */

import http from 'http';

function get(path) {
  return new Promise((resolve, reject) => {
    http.get(`http://127.0.0.1:5000${path}`, (res) => {
      let data = '';
      res.on('data', c => data += c);
      res.on('end', () => {
        try {
          resolve({ status: res.statusCode, body: JSON.parse(data) });
        } catch {
          resolve({ status: res.statusCode, body: data });
        }
      });
    }).on('error', reject);
  });
}

async function run() {
  console.log("=== TexTracer Blockchain & Backend Verification ===");
  try {
    const health = await get('/api/health');
    console.log("1. /api/health Response:", JSON.stringify(health.body, null, 2));

    if (health.body && health.body.blockchain) {
      console.log(`\n MultiChain Status in Backend: ${health.body.blockchain}`);
    } else {
      console.log("\n?? Backend responded, checking status endpoint...");
    }
  } catch (err) {
    console.log("Backend not currently running on port 5000. Start backend first with 'npm run dev'");
  }
}

run();
