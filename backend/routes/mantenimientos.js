const express = require('express');
const router = express.Router();
const { authMiddleware, checkRole, ROLES } = require('../middleware/auth');
const pool = require('../utils/database');
const { logISO } = require('../utils/logger');

// Aplicar middleware de autenticación a todas las rutas
router.use(authMiddleware);

// GET - Obtener todos los mantenimientos
router.get('/', async (req, res) => {
    try {
        const result = await pool.query(`
            SELECT m.*, 
                   e.tipo as equipo_tipo, 
                   e.placa as equipo_placa,
                   cc.nombre as centro_costo_nombre
            FROM mantenimientos m
            LEFT JOIN equipos e ON m.equipo_id = e.id
            LEFT JOIN centros_costo cc ON m.centro_costo_id = cc.id
            ORDER BY m.fecha DESC
        `);
        res.json(result.rows);
    } catch (error) {
        console.error('Error al obtener mantenimientos:', error);
        res.status(500).json({ error: error.message });
    }
});

// GET - Obtener mantenimiento por ID
router.get('/:id', async (req, res) => {
    try {
        const result = await pool.query(`
            SELECT m.*, e.tipo as equipo_tipo, cc.nombre as centro_costo_nombre
            FROM mantenimientos m
            LEFT JOIN equipos e ON m.equipo_id = e.id
            LEFT JOIN centros_costo cc ON m.centro_costo_id = cc.id
            WHERE m.id = $1
        `, [req.params.id]);
        if (result.rows.length === 0) return res.status(404).json({ error: 'Mantenimiento no encontrado' });
        res.json(result.rows[0]);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// POST - Crear mantenimiento
router.post('/', async (req, res) => {
    const { equipo_id, tipo, fecha, descripcion, costo_total, centro_costo_id } = req.body;
    const client = await pool.connect();
    
    try {
        await client.query('BEGIN');
        
        const result = await client.query(
            `INSERT INTO mantenimientos (equipo_id, tipo, fecha, descripcion, costo_total, centro_costo_id, estado, porcentaje_completado)
             VALUES ($1, $2, $3, $4, $5, $6, 'PENDIENTE', 0) RETURNING *`,
            [equipo_id, tipo, fecha, descripcion, costo_total || 0, centro_costo_id || null]
        );
        
        const mantenimientoId = result.rows[0].id;
        
        // Crear actividades según el tipo de mantenimiento
        const plantillas = await client.query(
            'SELECT id FROM plantillas_actividades WHERE tipo_mantenimiento = $1 ORDER BY orden',
            [tipo]
        );
        
        for (const plantilla of plantillas.rows) {
            await client.query(
                `INSERT INTO mantenimiento_actividades (mantenimiento_id, actividad_id, completado)
                 VALUES ($1, $2, false)`,
                [mantenimientoId, plantilla.id]
            );
        }
        
        await logISO(req.user.id, 'CREAR_MANTENIMIENTO', 'mantenimientos', mantenimientoId);
        
        await client.query('COMMIT');
        res.status(201).json(result.rows[0]);
    } catch (error) {
        await client.query('ROLLBACK');
        console.error('Error al crear mantenimiento:', error);
        res.status(500).json({ error: error.message });
    } finally {
        client.release();
    }
});

// PUT - Actualizar mantenimiento
router.put('/:id', checkRole([ROLES.SUPERUSUARIO, ROLES.ADMINISTRADOR]), async (req, res) => {
    const { equipo_id, tipo, fecha, descripcion, costo_total, centro_costo_id } = req.body;
    try {
        const result = await pool.query(
            `UPDATE mantenimientos 
             SET equipo_id = $1, tipo = $2, fecha = $3, descripcion = $4, costo_total = $5, centro_costo_id = $6
             WHERE id = $7 RETURNING *`,
            [equipo_id, tipo, fecha, descripcion, costo_total, centro_costo_id, req.params.id]
        );
        if (result.rows.length === 0) return res.status(404).json({ error: 'Mantenimiento no encontrado' });
        await logISO(req.user.id, 'ACTUALIZAR_MANTENIMIENTO', 'mantenimientos', req.params.id);
        res.json(result.rows[0]);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// DELETE - Eliminar mantenimiento
router.delete('/:id', checkRole([ROLES.SUPERUSUARIO]), async (req, res) => {
    try {
        const result = await pool.query('DELETE FROM mantenimientos WHERE id = $1 RETURNING *', [req.params.id]);
        if (result.rows.length === 0) return res.status(404).json({ error: 'Mantenimiento no encontrado' });
        await logISO(req.user.id, 'ELIMINAR_MANTENIMIENTO', 'mantenimientos', req.params.id);
        res.json({ message: 'Mantenimiento eliminado correctamente' });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

module.exports = router;
