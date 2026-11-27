const express = require('express');
const router = express.Router();
const { authMiddleware, checkRole, ROLES } = require('../middleware/auth');
const pool = require('../utils/database');
const { logISO } = require('../utils/logger');

router.use(authMiddleware);

// GET - Obtener todos los repuestos
router.get('/repuestos', async (req, res) => {
    try {
        const result = await pool.query(`
            SELECT r.*, c.nombre as categoria_nombre, p.nombre as proveedor_nombre
            FROM repuestos r
            LEFT JOIN categorias_repuestos c ON r.categoria_id = c.id
            LEFT JOIN proveedores p ON r.proveedor_id = p.id
            ORDER BY r.nombre
        `);
        res.json(result.rows);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// GET - Obtener categorías
router.get('/categorias', async (req, res) => {
    try {
        const result = await pool.query('SELECT * FROM categorias_repuestos ORDER BY nombre');
        res.json(result.rows);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// GET - Ver stock actual
router.get('/stock', async (req, res) => {
    try {
        const result = await pool.query('SELECT * FROM vista_stock_repuestos ORDER BY estado_stock, nombre');
        res.json(result.rows);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// GET - Repuestos con stock bajo
router.get('/stock-bajo', async (req, res) => {
    try {
        const result = await pool.query(`
            SELECT * FROM vista_stock_repuestos 
            WHERE estado_stock IN ('CRITICO', 'BAJO')
            ORDER BY estado_stock DESC
        `);
        res.json(result.rows);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// GET - Movimientos de un repuesto
router.get('/repuestos/:id/movimientos', async (req, res) => {
    const { id } = req.params;
    try {
        const result = await pool.query(`
            SELECT m.*, u.email as usuario, mt.fecha as mantenimiento_fecha
            FROM movimientos_inventario m
            LEFT JOIN usuarios u ON m.created_by = u.id
            LEFT JOIN mantenimientos mt ON m.mantenimiento_id = mt.id
            WHERE m.repuesto_id = $1
            ORDER BY m.created_at DESC
        `, [id]);
        res.json(result.rows);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// POST - Crear repuesto
router.post('/repuestos', checkRole([ROLES.SUPERUSUARIO, ROLES.ADMINISTRADOR]), async (req, res) => {
    const { codigo, nombre, descripcion, categoria_id, unidad_medida, stock_minimo, stock_actual, costo_unitario, precio_venta, ubicacion, proveedor_id, compatible_equipos } = req.body;
    try {
        const result = await pool.query(
            `INSERT INTO repuestos (codigo, nombre, descripcion, categoria_id, unidad_medida, stock_minimo, stock_actual, costo_unitario, precio_venta, ubicacion, proveedor_id, compatible_equipos)
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12) RETURNING *`,
            [codigo, nombre, descripcion, categoria_id, unidad_medida || 'UNIDAD', stock_minimo || 5, stock_actual || 0, costo_unitario, precio_venta, ubicacion, proveedor_id || null, compatible_equipos || null]
        );
        await logISO(req.user.id, 'CREAR_REPUESTO', 'repuestos', result.rows[0].id);
        res.status(201).json(result.rows[0]);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// POST - Entrada de inventario
router.post('/entrada', checkRole([ROLES.SUPERUSUARIO, ROLES.ADMINISTRADOR]), async (req, res) => {
    const { repuesto_id, cantidad, costo_unitario, observaciones } = req.body;
    const client = await pool.connect();
    
    try {
        await client.query('BEGIN');
        
        // Actualizar stock
        await client.query(
            'UPDATE repuestos SET stock_actual = stock_actual + $1, costo_unitario = $2 WHERE id = $3',
            [cantidad, costo_unitario, repuesto_id]
        );
        
        // Registrar movimiento
        const result = await client.query(
            `INSERT INTO movimientos_inventario (repuesto_id, tipo_movimiento, cantidad, costo_unitario, observaciones, created_by)
             VALUES ($1, 'ENTRADA', $2, $3, $4, $5) RETURNING *`,
            [repuesto_id, cantidad, costo_unitario, observaciones, req.user.id]
        );
        
        await logISO(req.user.id, 'ENTRADA_INVENTARIO', 'movimientos_inventario', result.rows[0].id);
        
        await client.query('COMMIT');
        res.status(201).json(result.rows[0]);
    } catch (error) {
        await client.query('ROLLBACK');
        res.status(500).json({ error: error.message });
    } finally {
        client.release();
    }
});

// POST - Salida de inventario (para mantenimiento)
router.post('/salida', async (req, res) => {
    const { repuesto_id, cantidad, mantenimiento_id, observaciones } = req.body;
    const client = await pool.connect();
    
    try {
        await client.query('BEGIN');
        
        // Verificar stock suficiente
        const stock = await client.query('SELECT stock_actual, costo_unitario FROM repuestos WHERE id = $1', [repuesto_id]);
        if (stock.rows[0].stock_actual < cantidad) {
            throw new Error('Stock insuficiente');
        }
        
        // Actualizar stock
        await client.query(
            'UPDATE repuestos SET stock_actual = stock_actual - $1 WHERE id = $2',
            [cantidad, repuesto_id]
        );
        
        // Registrar movimiento
        const costo_unitario = stock.rows[0].costo_unitario;
        const result = await client.query(
            `INSERT INTO movimientos_inventario (repuesto_id, tipo_movimiento, cantidad, costo_unitario, mantenimiento_id, observaciones, created_by)
             VALUES ($1, 'SALIDA', $2, $3, $4, $5, $6) RETURNING *`,
            [repuesto_id, cantidad, costo_unitario, mantenimiento_id, observaciones, req.user.id]
        );
        
        // Registrar en mantenimiento_repuestos
        await client.query(
            `INSERT INTO mantenimiento_repuestos (mantenimiento_id, repuesto_id, cantidad, costo_unitario)
             VALUES ($1, $2, $3, $4)`,
            [mantenimiento_id, repuesto_id, cantidad, costo_unitario]
        );
        
        // Actualizar costo total del mantenimiento
        await client.query(
            'UPDATE mantenimientos SET costo_total = costo_total + $1 WHERE id = $2',
            [cantidad * costo_unitario, mantenimiento_id]
        );
        
        await logISO(req.user.id, 'SALIDA_INVENTARIO', 'movimientos_inventario', result.rows[0].id);
        
        await client.query('COMMIT');
        res.status(201).json(result.rows[0]);
    } catch (error) {
        await client.query('ROLLBACK');
        res.status(500).json({ error: error.message });
    } finally {
        client.release();
    }
});

// GET - Repuestos por mantenimiento
router.get('/mantenimiento/:mantenimientoId', async (req, res) => {
    const { mantenimientoId } = req.params;
    try {
        const result = await pool.query(`
            SELECT mr.*, r.codigo, r.nombre, r.unidad_medida
            FROM mantenimiento_repuestos mr
            JOIN repuestos r ON mr.repuesto_id = r.id
            WHERE mr.mantenimiento_id = $1
        `, [mantenimientoId]);
        res.json(result.rows);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

module.exports = router;
