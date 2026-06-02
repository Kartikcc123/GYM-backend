const http = require('http');

const runAudit = async () => {
    console.log('--- STARTING SUPER ADMIN BACKEND AUDIT ---');

    // 1. Test Login
    const loginData = JSON.stringify({ email: 'super@admin.com', password: 'password123' });
    const loginOptions = {
        hostname: 'localhost',
        port: 5000,
        path: '/api/v1/superadmin/login',
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'Content-Length': Buffer.byteLength(loginData)
        }
    };

    let token = '';

    const loginPromise = new Promise((resolve, reject) => {
        const req = http.request(loginOptions, (res) => {
            let data = '';
            res.on('data', chunk => data += chunk);
            res.on('end', () => {
                const parsed = JSON.parse(data);
                if (parsed.success && parsed.token) {
                    token = parsed.token;
                    console.log('✅ JWT Authentication Works (Login Successful)');
                    resolve(parsed);
                } else {
                    console.log('❌ Login Failed:', parsed);
                    reject('Login failed');
                }
            });
        });
        req.on('error', e => reject(e));
        req.write(loginData);
        req.end();
    });

    await loginPromise;

    // 2. Test Dashboard (Protected)
    const dashOptions = {
        hostname: 'localhost',
        port: 5000,
        path: '/api/v1/superadmin/dashboard',
        method: 'GET',
        headers: {
            'Authorization': `Bearer ${token}`
        }
    };

    const dashPromise = new Promise((resolve, reject) => {
        const req = http.request(dashOptions, (res) => {
            let data = '';
            res.on('data', chunk => data += chunk);
            res.on('end', () => {
                const parsed = JSON.parse(data);
                if (parsed.success) {
                    console.log('✅ Protected Dashboard Route OK');
                    console.log('   Data:', parsed.data);
                    resolve(parsed);
                } else {
                    console.log('❌ Dashboard Failed:', parsed);
                    reject('Dashboard failed');
                }
            });
        });
        req.on('error', e => reject(e));
        req.end();
    });

    await dashPromise;

    // 3. Test Gyms
    const gymOptions = {
        hostname: 'localhost',
        port: 5000,
        path: '/api/v1/superadmin/gyms',
        method: 'GET',
        headers: { 'Authorization': `Bearer ${token}` }
    };

    const gymPromise = new Promise((resolve, reject) => {
        const req = http.request(gymOptions, (res) => {
            let data = '';
            res.on('data', chunk => data += chunk);
            res.on('end', () => {
                try {
                    const parsed = JSON.parse(data);
                    if (parsed.success) {
                        console.log('✅ Gyms Route OK (Valid JSON returned)');
                        resolve();
                    }
                } catch (e) {
                    console.log('❌ Gyms returned invalid JSON');
                    reject();
                }
            });
        });
        req.end();
    });

    await gymPromise;

    console.log('--- AUDIT COMPLETE ---');
};

runAudit();
