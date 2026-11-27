const express = require('express');
const router = express.Router();
const { authMiddleware, checkRole, ROLES } = require('../middleware/auth');
const pool = require('../utils/database');
const { logISO } = require('../utils/logger');

router.use(authMiddleware);

// GET - Obtener todos los clientes
router.get('/', async (req, res) => {
    try {
        const result = await pool.query(`
            SELECT id, razon_social, nit, contacto_nombre, contacto_email, 
                   contacto_telefono, direccion, created_at
            FROM clientes 
            ORDER BY razon_social
        `);
        res.json(result.rows);
    } catch (error) {
        console.error('Error al obtener clientes:', error);
        res.status(500).json({ error: error.message });
    }
});

// GET - Obtener cliente por ID
router.get('/:id', async (req, res) => {
    const { id } = req.params;
    try {
        const result = await pool.query(
            'SELECT * FROM clientes WHERE id = $1',
            [id]
        );
        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Cliente no encontrado' });
        }
        res.json(result.rows[0]);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// POST - Crear cliente
router.post('/', checkRole([ROLES.SUPERUSUARIO, ROLES.ADMINISTRADOR]), async (req, res) => {
    const { razon_social, nit, contacto_nombre, contacto_email, contacto_telefono, direccion } = req.body;
    
    if (!razon_social) {
        return res.status(400).json({ error: 'La razón social es requerida' });
    }
    
    try {
        const result = await pool.query(
            `INSERT INTO clientes (razon_social, nit, contacto_nombre, contacto_email, contacto_telefono, direccion)
             VALUES ($1, $2, $3, $4, $5, $6) RETURNING *`,
            [razon_social, nit, contacto_nombre, contacto_email, contacto_telefono, direccion]
        );
        
        await logISO(req.user.id, 'CREAR_CLIENTE', 'clientes', result.rows[0].id);
        res.status(201).json(result.rows[0]);
    } catch (error) {
        console.error('Error al crear cliente:', error);
        res.status(500).json({ error: error.message });
    }
});

// PUT - Actualizar cliente
router.put('/:id', checkRole([ROLES.SUPERUSUARIO, ROLES.ADMINISTRADOR]), async (req, res) => {
    const { id } = req.params;
    const { razon_social, nit, contacto_nombre, contacto_email, contacto_telefono, direccion } = req.body;
    
    try {
        const result = await pool.query(
            `UPDATE clientes 
             SET razon_social = $1, nit = $2, contacto_nombre = $3, contacto_email = $4, 
                 contacto_telefono = $5, direccion = $6
             WHERE id = $7 
             RETURNING *`,
            [razon_social, nit, contacto_nombre, contacto_email, contacto_telefono, direccion, id]
        );
        
        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Cliente no encontrado' });
        }
        
        await logISO(req.user.id, 'ACTUALIZAR_CLIENTE', 'clientes', id);
        res.json(result.rows[0]);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// DELETE - Eliminar cliente
router.delete('/:id', checkRole([ROLES.SUPERUSUARIO]), async (req, res) => {
    const { id } = req.params;
    try {
        const result = await pool.query('DELETE FROM clientes WHERE id = $1 RETURNING id', [id]);
        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Cliente no encontrado' });
        }
        await logISO(req.user.id, 'ELIMINAR_CLIENTE', 'clientes', id);
        res.json({ message: 'Cliente eliminado correctamente' });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

module.exports = router;
