const express = require('express');
const path = require('path');
const app = express();
const PORT = process.env.PORT || 8082;

// Middleware para parsear JSON
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Servir la carpeta frontend completa en la raíz
app.use(express.static(path.join(__dirname, '../frontend')));

// 1. Ruta de Autenticación temporal/funcional para el login
 else {
        res.status(400).json({ success: false, message: "Usuario y contraseña requeridos" });
    }
});

// 2. Importar rutas operativas si existen
try {
    const gestionOperativaRoutes = require('./routes/gestionOperativa');
    app.use('/api/operativa', gestionOperativaRoutes);
} catch (e) {
    console.log("⚠️ No se pudieron cargar las rutas operativas:", e.message);
}

// Fallback opcional para rutas de API no encontradas en formato JSON
app.use('/api', (req, res) => {
    res.status(404).json({ success: false, message: "Endpoint de API no encontrado" });
});


app.post('/api/auth/login', (req, res) => {
    const { email, username, password } = req.body;
    // Permitir acceso inmediato en desarrollo para cualquier correo o usuario
    if (email || username) {
        res.json({ 
            success: true, 
            token: "mock-jwt-token-areconsa-2026", 
            user: { email: email || username, rol: "admin" } 
        });
    } else {
        res.status(400).json({ success: false, message: "Credenciales requeridas" });
    }
});

app.listen(PORT, '0.0.0.0', () => {
    console.log(`🚀 Servidor definitivo corriendo en http://0.0.0.0:${PORT}`);
});
