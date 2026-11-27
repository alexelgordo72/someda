const express = require('express');
const router = express.Router();
const { authMiddleware, checkRole, ROLES } = require('../middleware/auth');
const pool = require('../utils/database');
const { logISO } = require('../utils/logger');

router.use(authMiddleware);

// GET - Tipos de combustible
router.get('/tipos', async (req, res) => {
    try {
        const result = await pool.query('SELECT * FROM tipos_combustible ORDER BY nombre');
        res.json(result.rows);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// GET - Registros de combustible por equipo
router.get('/equipo/:equipoId', async (req, res) => {
    const { equipoId } = req.params;
    try {
        const result = await pool.query(`
            SELECT cr.*, tc.nombre as tipo_combustible_nombre, cc.nombre as centro_costo_nombre,
                   u.email as creado_por
            FROM combustible_registros cr
            LEFT JOIN tipos_combustible tc ON cr.tipo_combustible_id = tc.id
            LEFT JOIN centros_costo cc ON cr.centro_costo_id = cc.id
            LEFT JOIN usuarios u ON cr.created_by = u.id
            WHERE cr.equipo_id = $1
            ORDER BY cr.fecha DESC
        `, [equipoId]);
        res.json(result.rows);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// GET - Resumen de combustible por equipo
router.get('/resumen', async (req, res) => {
    try {
        const result = await pool.query('SELECT * FROM vista_resumen_combustible ORDER BY equipo_tipo');
        res.json(result.rows);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// GET - Estadísticas de combustible
router.get('/estadisticas', async (req, res) => {
    try {
        const result = await pool.query(`
            SELECT 
                SUM(galones) as total_galones,
                SUM(valor_total) as total_gastado,
                COUNT(*) as total_cargas,
                AVG(valor_galon) as promedio_galon,
                DATE_TRUNC('month', fecha) as mes
            FROM combustible_registros
            WHERE fecha >= DATE_TRUNC('month', CURRENT_DATE - INTERVAL '6 months')
            GROUP BY DATE_TRUNC('month', fecha)
            ORDER BY mes DESC
        `);
        res.json(result.rows);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// POST - Crear registro de combustible
router.post('/', async (req, res) => {
    const { equipo_id, fecha, galones, tipo_combustible_id, valor_galon, kilometraje, centro_costo_id, observaciones } = req.body;
    
    // Validaciones
    if (!equipo_id || !fecha || !galones || !tipo_combustible_id || !valor_galon) {
        return res.status(400).json({ error: 'Faltan campos requeridos' });
    }
    
    if (galones <= 0) {
        return res.status(400).json({ error: 'Los galones deben ser mayores a 0' });
    }
    
    if (valor_galon <= 0) {
        return res.status(400).json({ error: 'El valor del galón debe ser mayor a 0' });
    }
    
    try {
        const result = await pool.query(
            `INSERT INTO combustible_registros 
             (equipo_id, fecha, galones, tipo_combustible_id, valor_galon, kilometraje, centro_costo_id, observaciones, created_by)
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9) RETURNING *`,
            [equipo_id, fecha, galones, tipo_combustible_id, valor_galon, kilometraje || null, centro_costo_id || null, observaciones || null, req.user.id]
        );
        
        await logISO(req.user.id, 'CREAR_REGISTRO_COMBUSTIBLE', 'combustible_registros', result.rows[0].id);
        res.status(201).json(result.rows[0]);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// PUT - Actualizar registro de combustible
router.put('/:id', checkRole([ROLES.SUPERUSUARIO, ROLES.ADMINISTRADOR]), async (req, res) => {
    const { id } = req.params;
    const { fecha, galones, tipo_combustible_id, valor_galon, kilometraje, centro_costo_id, observaciones } = req.body;
    
    try {
        const result = await pool.query(
            `UPDATE combustible_registros 
             SET fecha = $1, galones = $2, tipo_combustible_id = $3, valor_galon = $4, 
                 kilometraje = $5, centro_costo_id = $6, observaciones = $7
             WHERE id = $8 RETURNING *`,
            [fecha, galones, tipo_combustible_id, valor_galon, kilometraje, centro_costo_id, observaciones, id]
        );
        
        if (result.rows.length === 0) return res.status(404).json({ error: 'Registro no encontrado' });
        
        await logISO(req.user.id, 'ACTUALIZAR_REGISTRO_COMBUSTIBLE', 'combustible_registros', id);
        res.json(result.rows[0]);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// DELETE - Eliminar registro de combustible
router.delete('/:id', checkRole([ROLES.SUPERUSUARIO]), async (req, res) => {
    const { id } = req.params;
    try {
        const result = await pool.query('DELETE FROM combustible_registros WHERE id = $1 RETURNING *', [id]);
        if (result.rows.length === 0) return res.status(404).json({ error: 'Registro no encontrado' });
        
        await logISO(req.user.id, 'ELIMINAR_REGISTRO_COMBUSTIBLE', 'combustible_registros', id);
        res.json({ message: 'Registro eliminado correctamente' });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// GET - Reporte de combustible en Excel
router.get('/reporte/excel', async (req, res) => {
    const ExcelJS = require('exceljs');
    
    try {
        const result = await pool.query(`
            SELECT 
                e.tipo as equipo,
                e.placa,
                cr.fecha,
                cr.galones,
                tc.nombre as tipo_combustible,
                cr.valor_galon,
                cr.valor_total,
                cr.kilometraje,
                cc.nombre as centro_costo,
                cr.observaciones
            FROM combustible_registros cr
            JOIN equipos e ON cr.equipo_id = e.id
            LEFT JOIN tipos_combustible tc ON cr.tipo_combustible_id = tc.id
            LEFT JOIN centros_costo cc ON cr.centro_costo_id = cc.id
            ORDER BY cr.fecha DESC
        `);
        
        const workbook = new ExcelJS.Workbook();
        const worksheet = workbook.addWorksheet('Combustible');
        
        worksheet.columns = [
            { header: 'Equipo', key: 'equipo', width: 20 },
            { header: 'Placa', key: 'placa', width: 15 },
            { header: 'Fecha', key: 'fecha', width: 12 },
            { header: 'Galones', key: 'galones', width: 12 },
            { header: 'Tipo', key: 'tipo_combustible', width: 15 },
            { header: 'Valor/Galón', key: 'valor_galon', width: 15 },
            { header: 'Total', key: 'valor_total', width: 15 },
            { header: 'Kilometraje', key: 'kilometraje', width: 12 },
            { header: 'Centro Costo', key: 'centro_costo', width: 20 },
            { header: 'Observaciones', key: 'observaciones', width: 30 }
        ];
        
        result.rows.forEach(row => worksheet.addRow(row));
        
        res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
        res.setHeader('Content-Disposition', 'attachment; filename=combustible.xlsx');
        await workbook.xlsx.write(res);
        res.end();
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

module.exports = router;
