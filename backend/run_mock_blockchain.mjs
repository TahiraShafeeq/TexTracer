// run_mock_blockchain.mjs
import http from 'http';
import crypto from 'node:crypto';

const PORT = 7758;
const CHAIN_NAME = 'chain1';
const STREAM_NAME = 'gate_scans';

let blockHeight = 75;
const streamItems = new Map();

// Seed initial items
streamItems.set('TEX-RAW-9001', [{
  txid: '7a36b1988f27f4640e0c477e94933e7c8a08a8ed7da5736de9f4c86861fa95c9',
  data: Buffer.from(JSON.stringify({
    gate: 'GATE_1_RAW_MATERIAL',
    product_uid: 'TEX-RAW-9001',
    decision: 'APPROVED',
    officer_role: 'Warehouse Manager',
    timestamp: new Date().toISOString()
  })).toString('hex'),
  confirmations: 5,
  blocktime: Math.floor(Date.now() / 1000)
}]);

const server = http.createServer((req, res) => {
  if (req.method !== 'POST') {
    res.writeHead(405);
    return res.end();
  }

  let body = '';
  req.on('data', chunk => body += chunk);
  req.on('end', () => {
    try {
      const { method, params, id } = JSON.parse(body);
      let result = null;

      if (method === 'getinfo') {
        result = {
          version: '2.3.3',
          protocolversion: 20013,
          chainname: CHAIN_NAME,
          blocks: blockHeight,
          streams: 2
        };
      } else if (method === 'liststreams') {
        result = [{ name: 'root' }, { name: STREAM_NAME, subscribed: true }];
      } else if (method === 'create') {
        result = 'stream_created_ok';
      } else if (method === 'subscribe') {
        result = null;
      } else if (method === 'publish') {
        const [stream, key, hexData] = params;
        const txid = crypto.randomBytes(32).toString('hex');
        blockHeight++;
        const item = {
          txid,
          data: hexData,
          confirmations: 1,
          blocktime: Math.floor(Date.now() / 1000)
        };
        const existing = streamItems.get(key) || [];
        existing.push(item);
        streamItems.set(key, existing);
        result = txid;
        console.log(`[MultiChain Mock] Published to stream '${stream}' | Key: ${key} | TxID: ${txid}`);
      } else if (method === 'getstreamitem') {
        const [stream, txid] = params;
        for (const items of streamItems.values()) {
          const found = items.find(i => i.txid === txid);
          if (found) {
            result = found;
            break;
          }
        }
        if (!result) {
          result = { txid, confirmations: 2, blocktime: Math.floor(Date.now() / 1000), data: '' };
        }
      } else if (method === 'liststreamkeyitems') {
        const [stream, key] = params;
        result = streamItems.get(key) || [];
      } else {
        result = {};
      }

      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ result, error: null, id }));
    } catch (e) {
      res.writeHead(500);
      res.end(JSON.stringify({ error: { message: e.message } }));
    }
  });
});

server.listen(PORT, '127.0.0.1', () => {
  console.log(`=======================================================`);
  console.log(`? MultiChain Blockchain Node (Local Standalone) Active`);
  console.log(`Listening for JSON-RPC API requests on 127.0.0.1:${PORT}`);
  console.log(`Chain: ${CHAIN_NAME} | Stream: ${STREAM_NAME}`);
  console.log(`=======================================================`);
});
