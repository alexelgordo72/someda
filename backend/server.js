const express = require('express');
const cors = require('cors');
const jwt = require('jsonwebtoken');
const { Pool } = require('pg');
const app = express();
const PORT = 8083;

// Configuración de la base de datos
const pool = new Pool({
    host: 'localhost',
    port: 5432,
    user: 'mantex_user',
    password: 'Mantex2026*',
    database: 'mantex'
});

app.use(cors({ origin: '*' }));
app.use(express.json());

// ==================== MIDDLEWARE DE AUTENTICACIÓN ====================
const authMiddleware = async (req, res, next) => {
    const token = req.headers.authorization?.split(' ')[1];
    if (!token) {
        return res.status(401).json({ error: 'Token requerido' });
    }
    try {
        const decoded = jwt.verify(token, 'someda_mantex_secret_key_2026_Prod');
        req.user = decoded;
        next();
    } catch (err) {
        return res.status(401).json({ error: 'Token inválido' });
    }
};

// ==================== AUTENTICACIÓN ====================
app.post('/api/auth/login', async (req, res) => {
    const { email, password } = req.body;

    try {
        const result = await pool.query(
            'SELECT id, email, password_hash, perfil, nombres, apellidos FROM usuarios WHERE email = $1 AND activo = true',
            [email]
        );

        if (result.rows.length === 0) {
            return res.status(401).json({ error: 'Credenciales inválidas' });
        }

        const user = result.rows[0];

        const validPassword = (password === user.password_hash);
        if (!validPassword) {
            return res.status(401).json({ error: 'Credenciales inválidas' });
        }

        const token = jwt.sign(
            { id: user.id, email: user.email, perfil: user.perfil },
            'someda_mantex_secret_key_2026_Prod',
            { expiresIn: '8h' }
        );

        res.json({ token, perfil: user.perfil, usuario: user });
    } catch (err) {
        console.error('Error en login:', err);
        res.status(500).json({ error: 'Error interno' });
    }
});

// ==================== EQUIPOS ====================
app.get('/api/equipos', authMiddleware, async (req, res) => {
    try {
        const result = await pool.query('SELECT * FROM equipos ORDER BY id');
        res.json(result.rows);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// ==================== CENTROS DE COSTO ====================
app.get('/api/centros-costo', authMiddleware, async (req, res) => {
    try {
        const result = await pool.query('SELECT * FROM centros_costo WHERE activo = true ORDER BY codigo');
        res.json(result.rows);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// ==================== CLIENTES ====================
app.get('/api/clientes', authMiddleware, async (req, res) => {
    try {
        const result = await pool.query('SELECT * FROM clientes ORDER BY id');
        res.json(result.rows);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// ==================== MANTENIMIENTOS ====================
app.get('/api/mantenimientos', authMiddleware, async (req, res) => {
    try {
        const result = await pool.query('SELECT * FROM mantenimientos ORDER BY id DESC');
        res.json(result.rows);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// ==================== DOCUMENTOS DE EQUIPOS ====================
app.get('/api/documentos/equipo/:id', authMiddleware, async (req, res) => {
    try {
        const result = await pool.query(
            'SELECT * FROM documentos_equipo WHERE equipo_id = $1 ORDER BY id',
            [req.params.id]
        );
        res.json(result.rows);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.delete('/api/documentos/equipo/:id', authMiddleware, async (req, res) => {
    try {
        const result = await pool.query(
            'DELETE FROM documentos_equipo WHERE id = $1 RETURNING *',
            [req.params.id]
        );
        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Documento no encontrado' });
        }
        res.json({ message: 'Documento eliminado', id: req.params.id });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// ==================== EMPLEADOS ====================
app.get('/api/empleados', authMiddleware, async (req, res) => {
    try {
        const result = await pool.query('SELECT * FROM empleados ORDER BY id');
        res.json(result.rows);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// ==================== DOCUMENTOS DE EMPLEADOS ====================
app.get('/api/empleados/:id/documentos', authMiddleware, async (req, res) => {
    try {
        const result = await pool.query(
            'SELECT * FROM documentos_empleado WHERE empleado_id = $1 ORDER BY id',
            [req.params.id]
        );
        res.json(result.rows);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// ==================== DOCUMENTOS ISO ====================
app.get('/api/documentos-iso', authMiddleware, async (req, res) => {
    try {
        const result = await pool.query('SELECT * FROM documentos_iso ORDER BY id');
        res.json(result.rows);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// ==================== COMBUSTIBLE ====================
app.get('/api/combustible/tipos', authMiddleware, async (req, res) => {
    try {
        const result = await pool.query('SELECT * FROM tipos_combustible ORDER BY id');
        res.json(result.rows);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.get('/api/combustible/resumen', authMiddleware, async (req, res) => {
    try {
        const result = await pool.query(`
            SELECT c.equipo_id, e.tipo as equipo_tipo,
                   SUM(c.galones) as total_galones,
                   SUM(c.galones * c.valor_galon) as total_gastado
            FROM combustible_registros c
            JOIN equipos e ON c.equipo_id = e.id
            GROUP BY c.equipo_id, e.tipo
        `);
        res.json(result.rows);
    } catch (err) {
        res.json([]);
    }
});

// ==================== ORDENES DE TRABAJO ====================
app.get('/api/ordenes-trabajo', authMiddleware, async (req, res) => {
    try {
        const result = await pool.query('SELECT * FROM ordenes_trabajo ORDER BY id DESC');
        res.json(result.rows);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// ==================== COTIZACIONES ====================
app.get('/api/cotizaciones', authMiddleware, async (req, res) => {
    try {
        const result = await pool.query('SELECT * FROM cotizaciones ORDER BY id DESC');
        res.json(result.rows);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// ==================== INVENTARIO REPUESTOS ====================
app.get('/api/inventario/repuestos', authMiddleware, async (req, res) => {
    try {
        const result = await pool.query('SELECT * FROM repuestos ORDER BY id');
        res.json(result.rows);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// ==================== INVENTARIO STOCK ====================
app.get('/api/inventario/stock', authMiddleware, async (req, res) => {
    try {
        const result = await pool.query(`
            SELECT 
                r.id,
                r.codigo,
                r.nombre,
                r.descripcion,
                c.nombre as categoria,
                r.stock_actual,
                r.stock_minimo,
                r.unidad_medida,
                r.ubicacion
            FROM repuestos r
            LEFT JOIN categorias_repuestos c ON r.categoria_id = c.id
            ORDER BY r.nombre
        `);
        res.json(result.rows);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// ==================== INVENTARIO CATEGORIAS ====================
app.get('/api/inventario/categorias', authMiddleware, async (req, res) => {
    try {
        const result = await pool.query(`
            SELECT 
                id,
                nombre,
                descripcion
            FROM categorias_repuestos
            ORDER BY nombre
        `);
        res.json(result.rows);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// ==================== USUARIOS ====================
app.get('/api/usuarios', authMiddleware, async (req, res) => {
    try {
        const result = await pool.query('SELECT id, email, perfil, nombres, apellidos, activo FROM usuarios ORDER BY id');
        res.json(result.rows);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// ==================== PROVEEDORES ====================
app.get('/api/proveedores', authMiddleware, async (req, res) => {
    try {
        const result = await pool.query('SELECT * FROM proveedores ORDER BY id');
        res.json(result.rows);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// ==================== ALERTAS ====================
// ==================== ALERTAS ====================
app.get('/api/alertas/vencimientos', authMiddleware, async (req, res) => {
    try {
        const equiposResult = await pool.query(`
            SELECT 
                'EQUIPO' as entidad_tipo,
                e.id as entidad_id,
                e.tipo || ' (' || e.placa || ')' as entidad_nombre,
                de.tipo_documento as documento,
                de.numero_documento as numero,
                de.fecha_expedicion,
                de.fecha_vencimiento,
                (de.fecha_vencimiento - CURRENT_DATE) as dias_aviso,
                de.id as documento_id
            FROM documentos_equipo de
            JOIN equipos e ON de.equipo_id = e.id
            WHERE de.fecha_vencimiento <= CURRENT_DATE + INTERVAL '30 days'
              AND de.fecha_vencimiento >= CURRENT_DATE
            ORDER BY de.fecha_vencimiento ASC
        `);

        const empleadosResult = await pool.query(`
            SELECT 
                'EMPLEADO' as entidad_tipo,
                emp.id as entidad_id,
                emp.nombres || ' ' || emp.apellidos as entidad_nombre,
                de.tipo_documento as documento,
                de.numero_documento as numero,
                de.fecha_expedicion,
                de.fecha_vencimiento,
                (de.fecha_vencimiento - CURRENT_DATE) as dias_aviso,
                de.id as documento_id
            FROM documentos_empleado de
            JOIN empleados emp ON de.empleado_id = emp.id
            WHERE de.fecha_vencimiento <= CURRENT_DATE + INTERVAL '30 days'
              AND de.fecha_vencimiento >= CURRENT_DATE
            ORDER BY de.fecha_vencimiento ASC
        `);

        const alertas = [...equiposResult.rows, ...empleadosResult.rows];
        res.json(alertas);
    } catch (error) {
        console.error('Error en alertas:', error);
        res.status(500).json({ error: error.message });
    }
});

app.get('/api/alertas/resumen', authMiddleware, async (req, res) => {
    try {
        const result = await pool.query(`
            SELECT 
                COUNT(*) as total,
                COUNT(CASE WHEN dias_aviso <= 7 THEN 1 END) as urgentes,
                COUNT(CASE WHEN dias_aviso > 7 AND dias_aviso <= 15 THEN 1 END) as proximas
            FROM (
                SELECT (fecha_vencimiento - CURRENT_DATE) as dias_aviso
                FROM documentos_equipo
                WHERE fecha_vencimiento <= CURRENT_DATE + INTERVAL '30 days'
                  AND fecha_vencimiento >= CURRENT_DATE
                UNION ALL
                SELECT (fecha_vencimiento - CURRENT_DATE) as dias_aviso
                FROM documentos_empleado
                WHERE fecha_vencimiento <= CURRENT_DATE + INTERVAL '30 days'
                  AND fecha_vencimiento >= CURRENT_DATE
            ) as todas
        `);
        res.json(result.rows[0] || { total: 0, urgentes: 0, proximas: 0 });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// ==================== HEALTH CHECK ====================
app.get('/api/health', (req, res) => {
    res.json({ status: 'OK', message: 'Servidor funcionando' });
});

require('./mantenimientos-checklist')(app, pool, authMiddleware);
require('./crud-routes')(app, pool, authMiddleware);

try {
    app.use('/api/simulaciones', require('./routes/simulaciones')(pool));
} catch (err) {
    console.error('[simulaciones] No se pudo montar /api/simulaciones:', err.message);
}

app.listen(PORT, '0.0.0.0', () => {
    console.log(`Servidor corriendo en puerto ${PORT}`);
});
