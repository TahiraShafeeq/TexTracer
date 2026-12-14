const http = require('http');

function req(options, data) {
  return new Promise((resolve, reject) => {
    const r = http.request(options, (res) => {
      let b = '';
      res.on('data', c => b += c);
      res.on('end', () => {
        try { resolve({ status: res.statusCode, body: JSON.parse(b) }); }
        catch { resolve({ status: res.statusCode, body: b }); }
      });
    });
    r.on('error', reject);
    if (data) reqData = JSON.stringify(data);
    if (data) r.write(JSON.stringify(data));
    r.end();
  });
}

async function verifyEndpoint() {
  const loginRes = await req({
    hostname: '127.0.0.1', port: 5000, path: '/api/auth/login', method: 'POST',
    headers: { 'Content-Type': 'application/json' }
  }, { email: 'auditor@textracer.local', password: 'ChangeMe!123' });

  const token = loginRes.body.data.token;
  
  // Product ID of P1093 from your screenshot
  const pid = '88f22533-52e0-4a25-a8c3-53dc7a1a8dc2';
  const vRes = await req({
    hostname: '127.0.0.1', port: 5000, path: `/api/products/${pid}/verification`, method: 'GET',
    headers: { 'Authorization': `Bearer ${token}` }
  });
  console.log("Verification payload returned to Frontend:", JSON.stringify(vRes.body, null, 2));
}

verifyEndpoint().catch(console.error);
