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
    if (data) r.write(JSON.stringify(data));
    r.end();
  });
}

async function testFullLiveFlow() {
  // 1. Login as Warehouse Manager
  const loginRes = await req({
    hostname: '127.0.0.1', port: 5000, path: '/api/auth/login', method: 'POST',
    headers: { 'Content-Type': 'application/json' }
  }, { email: 'warehouse@textracer.local', password: 'ChangeMe!123' });

  const token = loginRes.body.data.token;
  console.log("1. Logged in as Warehouse Manager, Token acquired.");

  // 2. Fetch pending approvals (Gate 1 intake)
  const approvalsRes = await req({
    hostname: '127.0.0.1', port: 5000, path: '/api/approvals?gate=gate1_intake', method: 'GET',
    headers: { 'Authorization': `Bearer ${token}` }
  });
  console.log("2. Pending approvals count:", approvalsRes.body.data ? approvalsRes.body.data.length : 0);

  // 3. Check status of blockchain via Auditor
  const auditLogin = await req({
    hostname: '127.0.0.1', port: 5000, path: '/api/auth/login', method: 'POST',
    headers: { 'Content-Type': 'application/json' }
  }, { email: 'auditor@textracer.local', password: 'ChangeMe!123' });
  
  const auditToken = auditLogin.body.data.token;
  const statusRes = await req({
    hostname: '127.0.0.1', port: 5000, path: '/api/blockchain/status', method: 'GET',
    headers: { 'Authorization': `Bearer ${auditToken}` }
  });
  console.log("3. Blockchain Status endpoint:", statusRes.body);
}

testFullLiveFlow().catch(console.error);
