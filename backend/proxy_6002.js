const http = require('http');

// Servidor espejo en el puerto 6002 que redirige todo al 8082 internamente
http.createServer((req, res) => {
    const options = {
        hostname: '127.0.0.1',
        port: 8082,
        path: req.url,
        method: req.method,
        headers: req.headers
    };
    
    const proxyReq = http.request(options, (proxyRes) => {
        res.writeHead(proxyRes.statusCode, proxyRes.headers);
        proxyRes.pipe(res, { end: true });
    });
    
    req.pipe(proxyReq, { end: true });
    
    proxyReq.on('error', (err) => {
        res.writeHead(500, { 'Content-Type': 'text/plain' });
        res.end('Error de puente en puerto 6002: ' + err.message);
    });
}).listen(6002, '0.0.0.0', () => {
    console.log('⚡ Puente activo: escuchando en el puerto 6002 y redirigiendo al 8082');
});
