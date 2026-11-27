const express = require('express');
const { createProxyMiddleware } = require('http-proxy-middleware');
const path = require('path');

const app = express();
const PORT = 8080;

// Servir archivos estáticos del frontend
app.use(express.static('/home/areconsa/areconsa-system/frontend/areconsa'));

// Proxy para API
app.use('/api', createProxyMiddleware({
    target: 'http://localhost:6001',
    changeOrigin: true,
    pathRewrite: { '^/api': '/api' }
}));

// Redireccionar raíz
app.get('/', (req, res) => {
    res.redirect('/areconsa/login.html');
});

app.listen(PORT, '0.0.0.0', () => {
    console.log(`🚀 Servidor Areconsa unificado en puerto ${PORT}`);
    console.log(`   Frontend: http://localhost:${PORT}/areconsa/login.html`);
    console.log(`   API: http://localhost:${PORT}/api/health`);
});
