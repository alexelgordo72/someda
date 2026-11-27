const express = require('express');
const router = express.Router();
const { authMiddleware } = require('../middleware/auth');
const pool = require('../utils/database');

router.use(authMiddleware);

// GET - Documentos de un equipo
router.get('/equipo/:equipoId', async (req, res) => {
    const { equipoId } = req.params;
    try {
        const result = await pool.query(
            'SELECT * FROM documentos_equipo WHERE equipo_id = $1 ORDER BY fecha_vencimiento ASC',
            [equipoId]
        );
        res.json(result.rows);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// POST - Agregar documento a equipo
router.post('/equipo/:equipoId', async (req, res) => {
    const { equipoId } = req.params;
    const { tipo_documento, numero_documento, fecha_expedicion, fecha_vencimiento } = req.body;
    try {
        const result = await pool.query(
            `INSERT INTO documentos_equipo (equipo_id, tipo_documento, numero_documento, fecha_expedicion, fecha_vencimiento)
             VALUES ($1, $2, $3, $4, $5) RETURNING *`,
            [equipoId, tipo_documento, numero_documento, fecha_expedicion, fecha_vencimiento]
        );
        res.status(201).json(result.rows[0]);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

module.exports = router;

// DELETE - Eliminar documento
router.delete('/equipo/:id', authMiddleware, async (req, res) => {
    const { id } = req.params;
    try {
        const result = await pool.query('DELETE FROM documentos_equipo WHERE id = $1 RETURNING *', [id]);
        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Documento no encontrado' });
        }
        res.json({ message: 'Documento eliminado', id: parseInt(id) });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// DELETE para documentos de empleados
router.delete('/empleado/:id', authMiddleware, async (req, res) => {
    const { id } = req.params;
    try {
        const result = await pool.query('DELETE FROM documentos_empleado WHERE id = $1 RETURNING *', [id]);
        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Documento no encontrado' });
        }
        res.json({ message: 'Documento eliminado', id: parseInt(id) });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});
