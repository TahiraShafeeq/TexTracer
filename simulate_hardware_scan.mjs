/**
 * simulate_hardware_scan.mjs
 * Simulates ESP32 / RFID hardware reader scans against the TexTracer backend.
 * Usage:
 *   node simulate_hardware_scan.mjs --tag=E280116060000204 --reader=RM_READER_1
 */

import http from 'http';

const args = process.argv.slice(2);
const tagArg = args.find(a => a.startsWith('--tag='));
const readerArg = args.find(a => a.startsWith('--reader='));
const keyArg = args.find(a => a.startsWith('--key='));

const rfidUid = tagArg ? tagArg.split('=')[1] : "E280116060000204";
const readerCode = readerArg ? readerArg.split('=')[1] : "RM_READER_1";
const readerKey = keyArg ? keyArg.split('=')[1] : (process.env.READER_KEY || "demo-reader-key");

const payload = JSON.stringify({
  rfidUid,
  readerCode,
  deviceTimestamp: new Date().toISOString()
});

const req = http.request({
  hostname: '127.0.0.1',
  port: 5000,
  path: '/api/scans/device',
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'Content-Length': Buffer.byteLength(payload),
    'X-Reader-Code': readerCode,
    'X-Reader-Key': readerKey
  }
}, (res) => {
  let data = '';
  res.on('data', chunk => data += chunk);
  res.on('end', () => {
    console.log(`[Hardware Simulator] Status: ${res.statusCode}`);
    console.log(`[Hardware Simulator] Response: ${data}`);
  });
});

req.on('error', (e) => {
  console.error(`[Hardware Simulator] Error: ${e.message}`);
});

req.write(payload);
req.end();
