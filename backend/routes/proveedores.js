const express = require('express');
const router = express.Router();
const { authMiddleware } = require('../middleware/auth');
const pool = require('../utils/database');

// Aplicar middleware de autenticación a todas las rutas
router.use(authMiddleware);

// GET - Obtener todos los proveedores
router.get('/', async (req, res) => {
    try {
        const result = await pool.query('SELECT * FROM proveedores WHERE activo = true ORDER BY nombre');
        res.json(result.rows);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// GET - Obtener proveedor por ID
router.get('/:id', async (req, res) => {
    try {
        const result = await pool.query('SELECT * FROM proveedores WHERE id = $1', [req.params.id]);
        if (result.rows.length === 0) return res.status(404).json({ error: 'Proveedor no encontrado' });
        res.json(result.rows[0]);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// POST - Crear proveedor
router.post('/', async (req, res) => {
    const { codigo, nombre, contacto_nombre, contacto_telefono, contacto_email, direccion, nit, tipo_servicio, calificacion } = req.body;
    try {
        const result = await pool.query(
            `INSERT INTO proveedores (codigo, nombre, contacto_nombre, contacto_telefono, contacto_email, direccion, nit, tipo_servicio, calificacion)
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9) RETURNING *`,
            [codigo, nombre, contacto_nombre, contacto_telefono, contacto_email, direccion, nit, tipo_servicio, calificacion || 3]
        );
        res.status(201).json(result.rows[0]);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// PUT - Actualizar proveedor
router.put('/:id', async (req, res) => {
    const { codigo, nombre, contacto_nombre, contacto_telefono, contacto_email, direccion, nit, tipo_servicio, calificacion, activo } = req.body;
    try {
        const result = await pool.query(
            `UPDATE proveedores 
             SET codigo = $1, nombre = $2, contacto_nombre = $3, contacto_telefono = $4, 
                 contacto_email = $5, direccion = $6, nit = $7, tipo_servicio = $8, calificacion = $9, activo = $10
             WHERE id = $11 RETURNING *`,
            [codigo, nombre, contacto_nombre, contacto_telefono, contacto_email, direccion, nit, tipo_servicio, calificacion, activo, req.params.id]
        );
        if (result.rows.length === 0) return res.status(404).json({ error: 'Proveedor no encontrado' });
        res.json(result.rows[0]);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// DELETE - Eliminar proveedor
router.delete('/:id', async (req, res) => {
    try {
        const result = await pool.query('UPDATE proveedores SET activo = false WHERE id = $1 RETURNING *', [req.params.id]);
        if (result.rows.length === 0) return res.status(404).json({ error: 'Proveedor no encontrado' });
        res.json({ message: 'Proveedor eliminado correctamente' });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

module.exports = router;
