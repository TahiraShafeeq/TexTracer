const http = require('http');

function request(options, data) {
  return new Promise((resolve, reject) => {
    const req = http.request(options, (res) => {
      let body = '';
      res.on('data', chunk => body += chunk);
      res.on('end', () => {
        try { resolve({ status: res.statusCode, body: JSON.parse(body) }); }
        catch { resolve({ status: res.statusCode, body }); }
      });
    });
    req.on('error', reject);
    if (data) req.write(JSON.stringify(data));
    req.end();
  });
}

async function verifyLiveFlow() {
  console.log("=== 1. Checking Backend Health ===");
  try {
    const health = await request({ hostname: '127.0.0.1', port: 5000, path: '/api/health', method: 'GET' });
    console.log("Health status:", health.body);
  } catch (e) {
    console.log("Backend not currently responding on 5000:", e.message);
  }
}

verifyLiveFlow();
