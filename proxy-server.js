const express = require('express');
const { createProxyMiddleware } = require('http-proxy-middleware');
const path = require('path');

const app = express();
const PORT = 8081;

// Servir archivos estáticos
app.use(express.static('/home/areconsa/areconsa-system/frontend/areconsa'));

// Proxy para API
app.use('/api', createProxyMiddleware({
    target: 'http://localhost:6001',
    changeOrigin: true
}));

// Redireccionar raíz
app.get('/', (req, res) => {
    res.redirect('/areconsa/login.html');
});

app.listen(PORT, '0.0.0.0', () => {
    console.log(`✅ Proxy Areconsa corriendo en puerto ${PORT}`);
    console.log(`   Frontend: http://localhost:${PORT}/areconsa/login.html`);
    console.log(`   API: http://localhost:${PORT}/api`);
});
