const express = require('express');
const router = express.Router();
const { authMiddleware } = require('../middleware/auth');
const pool = require('../utils/database');

router.use(authMiddleware);

router.get('/', async (req, res) => {
    try {
        const result = await pool.query(`
            SELECT d.*, cc.nombre as centro_costo_nombre 
            FROM documentos_iso d
            LEFT JOIN centros_costo cc ON d.centro_costo_id = cc.id
            WHERE d.activo = true
            ORDER BY d.tipo, d.codigo
        `);
        res.json(result.rows);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

router.get('/:id', async (req, res) => {
    try {
        const result = await pool.query('SELECT * FROM documentos_iso WHERE id = $1 AND activo = true', [req.params.id]);
        if (result.rows.length === 0) return res.status(404).json({ error: 'Documento no encontrado' });
        res.json(result.rows[0]);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

router.post('/', async (req, res) => {
    const { codigo, titulo, tipo, version, descripcion, centro_costo_id } = req.body;
    try {
        const result = await pool.query(
            `INSERT INTO documentos_iso (codigo, titulo, tipo, version, descripcion, centro_costo_id, created_by)
             VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING *`,
            [codigo, titulo, tipo, version || '1.0', descripcion, centro_costo_id || null, req.user.id]
        );
        res.status(201).json(result.rows[0]);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

router.put('/:id', async (req, res) => {
    const { codigo, titulo, tipo, version, descripcion, centro_costo_id, activo } = req.body;
    try {
        const result = await pool.query(
            `UPDATE documentos_iso 
             SET codigo = $1, titulo = $2, tipo = $3, version = $4, descripcion = $5, centro_costo_id = $6, activo = $7
             WHERE id = $8 RETURNING *`,
            [codigo, titulo, tipo, version, descripcion, centro_costo_id, activo !== undefined ? activo : true, req.params.id]
        );
        if (result.rows.length === 0) return res.status(404).json({ error: 'Documento no encontrado' });
        res.json(result.rows[0]);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

router.delete('/:id', async (req, res) => {
    try {
        const result = await pool.query('UPDATE documentos_iso SET activo = false WHERE id = $1 RETURNING *', [req.params.id]);
        if (result.rows.length === 0) return res.status(404).json({ error: 'Documento no encontrado' });
        res.json({ message: 'Documento eliminado correctamente' });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

module.exports = router;
