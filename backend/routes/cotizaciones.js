const express = require('express');
const router = express.Router();
const { authMiddleware, checkRole, ROLES } = require('../middleware/auth');
const pool = require('../utils/database');

router.use(authMiddleware);

// GET - Obtener todas las cotizaciones
router.get('/', async (req, res) => {
    try {
        const result = await pool.query(`
            SELECT c.*, cl.razon_social as cliente_nombre, e.tipo as equipo_tipo
            FROM cotizaciones c
            LEFT JOIN clientes cl ON c.cliente_id = cl.id
            LEFT JOIN equipos e ON c.equipo_id = e.id
            ORDER BY c.fecha_emision DESC
        `);
        res.json(result.rows);
    } catch (error) {
        console.error('Error GET cotizaciones:', error);
        res.status(500).json({ error: error.message });
    }
});

// GET - Obtener cotización por ID
router.get('/:id', async (req, res) => {
    try {
        const result = await pool.query('SELECT * FROM cotizaciones WHERE id = $1', [req.params.id]);
        if (result.rows.length === 0) return res.status(404).json({ error: 'Cotización no encontrada' });
        res.json(result.rows[0]);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// POST - Crear cotización
router.post('/', async (req, res) => {
    const { cliente_id, equipo_id, numero_cotizacion, valor_total, detalles } = req.body;
    
    // Convertir detalles a JSONB si es string
    let detallesJson = detalles;
    if (typeof detalles === 'string') {
        try {
            detallesJson = JSON.parse(detalles);
        } catch(e) {
            detallesJson = { descripcion: detalles };
        }
    } else if (!detallesJson) {
        detallesJson = {};
    }
    
    try {
        const result = await pool.query(
            `INSERT INTO cotizaciones (cliente_id, equipo_id, numero_cotizacion, valor_total, detalles, estado)
             VALUES ($1, $2, $3, $4, $5, 'pendiente') RETURNING *`,
            [cliente_id, equipo_id, numero_cotizacion, valor_total || 0, detallesJson]
        );
        res.status(201).json(result.rows[0]);
    } catch (error) {
        console.error('Error POST cotizaciones:', error);
        res.status(500).json({ error: error.message });
    }
});

// PUT - Actualizar cotización
router.put('/:id', checkRole([ROLES.SUPERUSUARIO, ROLES.ADMINISTRADOR]), async (req, res) => {
    const { cliente_id, equipo_id, valor_total, detalles, estado } = req.body;
    
    // Convertir detalles a JSONB si es string
    let detallesJson = detalles;
    if (typeof detalles === 'string') {
        try {
            detallesJson = JSON.parse(detalles);
        } catch(e) {
            detallesJson = { descripcion: detalles };
        }
    }
    
    try {
        const result = await pool.query(
            `UPDATE cotizaciones 
             SET cliente_id = $1, equipo_id = $2, valor_total = $3, detalles = $4, estado = $5
             WHERE id = $6 RETURNING *`,
            [cliente_id, equipo_id, valor_total, detallesJson, estado, req.params.id]
        );
        if (result.rows.length === 0) return res.status(404).json({ error: 'Cotización no encontrada' });
        res.json(result.rows[0]);
    } catch (error) {
        console.error('Error PUT cotizaciones:', error);
        res.status(500).json({ error: error.message });
    }
});

// DELETE - Eliminar cotización
router.delete('/:id', checkRole([ROLES.SUPERUSUARIO]), async (req, res) => {
    try {
        const result = await pool.query('DELETE FROM cotizaciones WHERE id = $1 RETURNING *', [req.params.id]);
        if (result.rows.length === 0) return res.status(404).json({ error: 'Cotización no encontrada' });
        res.json({ message: 'Cotización eliminada correctamente' });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// POST - Convertir cotización a orden de trabajo
router.post('/:id/convertir', async (req, res) => {
    const client = await pool.connect();
    
    try {
        await client.query('BEGIN');
        
        const cotizacion = await client.query('SELECT * FROM cotizaciones WHERE id = $1', [req.params.id]);
        if (cotizacion.rows.length === 0) throw new Error('Cotización no encontrada');
        
        const cot = cotizacion.rows[0];
        
        const orden = await client.query(
            `INSERT INTO ordenes_trabajo (cliente_id, equipo_id, fecha_inicio, valor_total, estado)
             VALUES ($1, $2, CURRENT_DATE, $3, 'activa') RETURNING *`,
            [cot.cliente_id, cot.equipo_id, cot.valor_total]
        );
        
        await client.query('UPDATE cotizaciones SET estado = $1 WHERE id = $2', ['convertida', req.params.id]);
        await client.query('UPDATE equipos SET estado = $1 WHERE id = $2', ['alquilado', cot.equipo_id]);
        
        await client.query('COMMIT');
        res.json({ message: 'Cotización convertida a orden de trabajo', orden: orden.rows[0] });
    } catch (error) {
        await client.query('ROLLBACK');
        console.error('Error convertir cotización:', error);
        res.status(500).json({ error: error.message });
    } finally {
        client.release();
    }
});

module.exports = router;
