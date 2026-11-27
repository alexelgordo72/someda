const express = require('express');
const router = express.Router();
const { authMiddleware } = require('../middleware/auth');
const pool = require('../utils/database');

router.use(authMiddleware);

// GET - Todos los empleados
router.get('/', async (req, res) => {
    try {
        const result = await pool.query('SELECT * FROM empleados ORDER BY nombres');
        res.json(result.rows);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// GET - Documentos de un empleado
router.get('/:id/documentos', async (req, res) => {
    const { id } = req.params;
    try {
        const result = await pool.query(
            'SELECT * FROM documentos_empleado WHERE empleado_id = $1 ORDER BY fecha_vencimiento ASC',
            [id]
        );
        res.json(result.rows);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// POST - Agregar documento a empleado
router.post('/:id/documentos', async (req, res) => {
    const { id } = req.params;
    const { tipo_documento, numero_documento, fecha_expedicion, fecha_vencimiento } = req.body;
    try {
        const result = await pool.query(
            `INSERT INTO documentos_empleado (empleado_id, tipo_documento, numero_documento, fecha_expedicion, fecha_vencimiento)
             VALUES ($1, $2, $3, $4, $5) RETURNING *`,
            [id, tipo_documento, numero_documento, fecha_expedicion, fecha_vencimiento]
        );
        res.status(201).json(result.rows[0]);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

module.exports = router;
