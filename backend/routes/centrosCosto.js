const express = require('express');
const router = express.Router();
const { authMiddleware } = require('../middleware/auth');
const pool = require('../utils/database');

// Todas las rutas requieren autenticación
router.use(authMiddleware);

// GET - Obtener todos los centros de costo
router.get('/', async (req, res) => {
    try {
        const result = await pool.query(`
            SELECT id, codigo, nombre, descripcion, padre_id, nivel, activo, created_at
            FROM centros_costo 
            ORDER BY codigo
        `);
        res.json(result.rows);
    } catch (error) {
        console.error('Error en GET centros:', error);
        res.status(500).json({ error: error.message });
    }
});

// GET - Obtener centro por ID
router.get('/:id', async (req, res) => {
    try {
        const result = await pool.query('SELECT * FROM centros_costo WHERE id = $1', [req.params.id]);
        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Centro de costo no encontrado' });
        }
        res.json(result.rows[0]);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// POST - Crear centro de costo
router.post('/', async (req, res) => {
    const { codigo, nombre, descripcion, padre_id } = req.body;
    try {
        const result = await pool.query(
            `INSERT INTO centros_costo (codigo, nombre, descripcion, padre_id) 
             VALUES ($1, $2, $3, $4) RETURNING *`,
            [codigo, nombre, descripcion, padre_id || null]
        );
        res.status(201).json(result.rows[0]);
    } catch (error) {
        console.error('Error en POST centro:', error);
        res.status(500).json({ error: error.message });
    }
});

// PUT - Actualizar centro de costo
router.put('/:id', async (req, res) => {
    const { id } = req.params;
    const { codigo, nombre, descripcion, padre_id, activo } = req.body;
    try {
        const result = await pool.query(
            `UPDATE centros_costo 
             SET codigo = $1, nombre = $2, descripcion = $3, padre_id = $4, activo = $5 
             WHERE id = $6 RETURNING *`,
            [codigo, nombre, descripcion, padre_id || null, activo !== undefined ? activo : true, id]
        );
        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Centro de costo no encontrado' });
        }
        res.json(result.rows[0]);
    } catch (error) {
        console.error('Error en PUT centro:', error);
        res.status(500).json({ error: error.message });
    }
});

// DELETE - Eliminar centro de costo
router.delete('/:id', async (req, res) => {
    const { id } = req.params;
    try {
        const result = await pool.query('DELETE FROM centros_costo WHERE id = $1 RETURNING *', [id]);
        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Centro de costo no encontrado' });
        }
        res.json({ message: 'Centro de costo eliminado', id: parseInt(id) });
    } catch (error) {
        console.error('Error en DELETE centro:', error);
        res.status(500).json({ error: error.message });
    }
});

module.exports = router;
