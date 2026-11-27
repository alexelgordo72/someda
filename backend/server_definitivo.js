const express = require('express');
const path = require('path');
const { Pool } = require('pg');

const app = express();
const PORT = process.env.PORT || 8082;

// Conexión con la nueva contraseña garantizada
const pool = new Pool({
    user: 'postgres',
    host: 'localhost',
    database: 'areconsa_db',
    password: 'Admin123!',
    port: 5432,
});

app.use((req, res, next) => {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
    if (req.method === 'OPTIONS') return res.sendStatus(200);
    next();
});

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use(express.static(path.join(__dirname, '../frontend')));

app.post('/api/auth/login', (req, res) => {
    const { email, username } = req.body;
    res.json({ 
        success: true, 
        token: "mock-token-areconsa", 
        user: { email: email || username || "admin@areconsa.com", rol: "admin" } 
    });
});

app.get('/api/operativa/clientes-lista', async (req, res) => {
    try {
        const result = await pool.query('SELECT * FROM clientes ORDER BY id ASC');
        res.json({ success: true, data: result.rows });
    } catch (err) {
        console.error("Error consultando clientes:", err.message);
        res.status(500).json({ success: false, message: "Error cargando clientes: " + err.message });
    }
});

app.get('/api/operativa/proyectos/siguiente-codigo', async (req, res) => {
    try {
        const result = await pool.query('SELECT COUNT(*) as total FROM proyectos');
        const nextId = parseInt(result.rows[0].total) + 1;
        const codigo = `PR-${String(nextId).padStart(4, '0')}`;
        res.json({ success: true, codigo: codigo });
    } catch (err) {
        res.json({ success: true, codigo: "PR-0001" });
    }
});

try {
    const gestionOperativaRoutes = require('./routes/gestionOperativa');
    app.use('/api/operativa', gestionOperativaRoutes);
} catch (e) {
    console.log("ℹ️ Usando rutas operativas integradas.");
}

app.listen(PORT, '0.0.0.0', () => {
    console.log(`🚀 Servidor definitivo activo en http://0.0.0.0:${PORT}`);
});
