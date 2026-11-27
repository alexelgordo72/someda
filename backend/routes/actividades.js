const express = require('express');
const router = express.Router();
const { authMiddleware } = require('../middleware/auth');
const pool = require('../utils/database');
const { logISO } = require('../utils/logger');

router.use(authMiddleware);

// GET - Obtener plantillas por tipo
router.get('/plantillas/:tipo', async (req, res) => {
    const { tipo } = req.params;
    try {
        const result = await pool.query(
            'SELECT * FROM plantillas_actividades WHERE tipo_mantenimiento = $1 ORDER BY orden',
            [tipo]
        );
        res.json(result.rows);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// GET - Obtener actividades de un mantenimiento
router.get('/mantenimiento/:mantenimientoId', async (req, res) => {
    const { mantenimientoId } = req.params;
    try {
        const result = await pool.query(`
            SELECT ma.*, pa.nombre, pa.descripcion, pa.orden,
                   COALESCE(ma.repuestos_usados, '[]') as repuestos_usados,
                   COALESCE(ma.fotos, '{}') as fotos
            FROM mantenimiento_actividades ma
            JOIN plantillas_actividades pa ON ma.actividad_id = pa.id
            WHERE ma.mantenimiento_id = $1
            ORDER BY pa.orden
        `, [mantenimientoId]);
        res.json(result.rows);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// POST - Completar una actividad con repuestos
router.post('/completar', async (req, res) => {
    const { mantenimiento_id, actividad_id, observaciones, repuestos, tiempo_inicio, tiempo_fin } = req.body;
    const client = await pool.connect();
    
    try {
        await client.query('BEGIN');
        
        // Actualizar la actividad
        await client.query(
            `UPDATE mantenimiento_actividades 
             SET completado = true, 
                 fecha_completado = CURRENT_TIMESTAMP, 
                 observaciones = $1,
                 repuestos_usados = $2,
                 tiempo_inicio = $3,
                 tiempo_fin = $4
             WHERE mantenimiento_id = $5 AND actividad_id = $6`,
            [observaciones, JSON.stringify(repuestos || []), tiempo_inicio, tiempo_fin, mantenimiento_id, actividad_id]
        );
        
        // Actualizar stock de repuestos usados
        if (repuestos && repuestos.length > 0) {
            for (const repuesto of repuestos) {
                await client.query(
                    'UPDATE repuestos SET stock_actual = stock_actual - $1 WHERE id = $2',
                    [repuesto.cantidad, repuesto.repuesto_id]
                );
            }
        }
        
        // Calcular porcentaje completado
        const totalResult = await client.query(
            'SELECT COUNT(*) as total FROM mantenimiento_actividades WHERE mantenimiento_id = $1',
            [mantenimiento_id]
        );
        const completadasResult = await client.query(
            'SELECT COUNT(*) as completadas FROM mantenimiento_actividades WHERE mantenimiento_id = $1 AND completado = true',
            [mantenimiento_id]
        );
        
        const total = parseInt(totalResult.rows[0].total);
        const completadas = parseInt(completadasResult.rows[0].completadas);
        const porcentaje = total > 0 ? Math.round((completadas / total) * 100) : 0;
        
        // Actualizar porcentaje del mantenimiento
        await client.query(
            'UPDATE mantenimientos SET porcentaje_completado = $1 WHERE id = $2',
            [porcentaje, mantenimiento_id]
        );
        
        // Actualizar estado según porcentaje
        if (porcentaje === 100) {
            await client.query(
                'UPDATE mantenimientos SET estado = $1, fecha_cierre = CURRENT_DATE WHERE id = $2',
                ['COMPLETADO', mantenimiento_id]
            );
        } else if (completadas > 0) {
            await client.query(
                'UPDATE mantenimientos SET estado = $1 WHERE id = $2',
                ['EN_PROCESO', mantenimiento_id]
            );
        }
        
        await logISO(req.user.id, 'COMPLETAR_ACTIVIDAD', 'mantenimiento_actividades', actividad_id);
        
        await client.query('COMMIT');
        res.json({ 
            success: true, 
            porcentaje: porcentaje,
            estado: porcentaje === 100 ? 'COMPLETADO' : (completadas > 0 ? 'EN_PROCESO' : 'PENDIENTE')
        });
    } catch (error) {
        await client.query('ROLLBACK');
        console.error('Error al completar actividad:', error);
        res.status(500).json({ error: error.message });
    } finally {
        client.release();
    }
});

module.exports = router;
