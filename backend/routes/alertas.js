const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');
const pool = require('../utils/database');

// Middleware de autenticación
const authMiddleware = (req, res, next) => {
    const token = req.headers.authorization?.split(' ')[1];
    if (!token) {
        return res.status(401).json({ error: 'Token requerido' });
    }
    try {
        const decoded = jwt.verify(token, 'areconsa_super_secret_key_2025_Gonda0216');
        req.user = decoded;
        next();
    } catch (err) {
        return res.status(401).json({ error: 'Token inválido' });
    }
};

router.use(authMiddleware);

// GET - Alertas de vencimiento (CONSULTA DIRECTA a documentos_equipo)
router.get('/vencimientos', async (req, res) => {
    try {
        // 1. Documentos de EQUIPOS por vencer (30 días o menos)
        const equiposResult = await pool.query(`
            SELECT 
                'EQUIPO' as entidad_tipo,
                e.id as entidad_id,
                e.tipo || ' (' || e.placa || ')' as entidad_nombre,
                de.tipo_documento as documento,
                de.numero_documento as numero,
                de.fecha_expedicion,
                de.fecha_vencimiento,
                (de.fecha_vencimiento - CURRENT_DATE) as dias_aviso,
                de.id as documento_id
            FROM documentos_equipo de
            JOIN equipos e ON de.equipo_id = e.id
            WHERE de.fecha_vencimiento <= CURRENT_DATE + INTERVAL '30 days'
              AND de.fecha_vencimiento >= CURRENT_DATE
            ORDER BY de.fecha_vencimiento ASC
        `);

        // 2. Documentos de EMPLEADOS por vencer (si hay)
        const empleadosResult = await pool.query(`
            SELECT 
                'EMPLEADO' as entidad_tipo,
                emp.id as entidad_id,
                emp.nombres || ' ' || emp.apellidos as entidad_nombre,
                de.tipo_documento as documento,
                de.numero_documento as numero,
                de.fecha_expedicion,
                de.fecha_vencimiento,
                (de.fecha_vencimiento - CURRENT_DATE) as dias_aviso,
                de.id as documento_id
            FROM documentos_empleado de
            JOIN empleados emp ON de.empleado_id = emp.id
            WHERE de.fecha_vencimiento <= CURRENT_DATE + INTERVAL '30 days'
              AND de.fecha_vencimiento >= CURRENT_DATE
            ORDER BY de.fecha_vencimiento ASC
        `);

        // Combinar ambos resultados
        const alertas = [...equiposResult.rows, ...empleadosResult.rows];
        
        // Devolver como JSON
        res.json(alertas);
    } catch (error) {
        console.error('Error en alertas:', error);
        res.status(500).json({ error: error.message });
    }
});

// GET - Resumen de alertas (contadores)
router.get('/resumen', async (req, res) => {
    try {
        const result = await pool.query(`
            SELECT 
                COUNT(*) as total,
                COUNT(CASE WHEN dias_aviso <= 7 THEN 1 END) as urgentes,
                COUNT(CASE WHEN dias_aviso > 7 AND dias_aviso <= 15 THEN 1 END) as proximas
            FROM (
                SELECT (fecha_vencimiento - CURRENT_DATE) as dias_aviso
                FROM documentos_equipo
                WHERE fecha_vencimiento <= CURRENT_DATE + INTERVAL '30 days'
                  AND fecha_vencimiento >= CURRENT_DATE
                UNION ALL
                SELECT (fecha_vencimiento - CURRENT_DATE) as dias_aviso
                FROM documentos_empleado
                WHERE fecha_vencimiento <= CURRENT_DATE + INTERVAL '30 days'
                  AND fecha_vencimiento >= CURRENT_DATE
            ) as todas
        `);
        res.json(result.rows[0] || { total: 0, urgentes: 0, proximas: 0 });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

module.exports = router;
