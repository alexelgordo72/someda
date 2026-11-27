const express = require('express');
const router = express.Router();
const { authMiddleware, checkRole, ROLES } = require('../middleware/auth');
const pool = require('../utils/database');

router.use(authMiddleware);

router.get('/', async (req, res) => {
    try {
        const result = await pool.query(`
            SELECT ot.*, c.razon_social as cliente_nombre, e.tipo as equipo_tipo, e.placa
            FROM ordenes_trabajo ot
            LEFT JOIN clientes c ON ot.cliente_id = c.id
            LEFT JOIN equipos e ON ot.equipo_id = e.id
            ORDER BY ot.fecha_inicio DESC
        `);
        res.json(result.rows);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

router.get('/:id', async (req, res) => {
    try {
        const result = await pool.query(`
            SELECT ot.*, c.razon_social as cliente_nombre, e.tipo as equipo_tipo
            FROM ordenes_trabajo ot
            LEFT JOIN clientes c ON ot.cliente_id = c.id
            LEFT JOIN equipos e ON ot.equipo_id = e.id
            WHERE ot.id = $1
        `, [req.params.id]);
        if (result.rows.length === 0) return res.status(404).json({ error: 'Orden no encontrada' });
        res.json(result.rows[0]);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

router.post('/', async (req, res) => {
    const { cliente_id, equipo_id, fecha_inicio, fecha_fin, horas_trabajadas, valor_total } = req.body;
    const client = await pool.connect();
    try {
        await client.query('BEGIN');
        const result = await client.query(
            `INSERT INTO ordenes_trabajo (cliente_id, equipo_id, fecha_inicio, fecha_fin, horas_trabajadas, valor_total, estado)
             VALUES ($1, $2, $3, $4, $5, $6, 'activa') RETURNING *`,
            [cliente_id, equipo_id, fecha_inicio, fecha_fin, horas_trabajadas, valor_total]
        );
        await client.query('UPDATE equipos SET estado = $1 WHERE id = $2', ['alquilado', equipo_id]);
        await client.query('COMMIT');
        res.status(201).json(result.rows[0]);
    } catch (error) {
        await client.query('ROLLBACK');
        res.status(500).json({ error: error.message });
    } finally {
        client.release();
    }
});

router.put('/:id', checkRole([ROLES.SUPERUSUARIO, ROLES.ADMINISTRADOR]), async (req, res) => {
    const { cliente_id, equipo_id, fecha_inicio, fecha_fin, horas_trabajadas, valor_total, estado } = req.body;
    try {
        const result = await pool.query(
            `UPDATE ordenes_trabajo SET cliente_id=$1, equipo_id=$2, fecha_inicio=$3, fecha_fin=$4, horas_trabajadas=$5, valor_total=$6, estado=$7 WHERE id=$8 RETURNING *`,
            [cliente_id, equipo_id, fecha_inicio, fecha_fin, horas_trabajadas, valor_total, estado, req.params.id]
        );
        if (result.rows.length === 0) return res.status(404).json({ error: 'Orden no encontrada' });
        res.json(result.rows[0]);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

router.delete('/:id', checkRole([ROLES.SUPERUSUARIO]), async (req, res) => {
    try {
        const result = await pool.query('DELETE FROM ordenes_trabajo WHERE id = $1 RETURNING *', [req.params.id]);
        if (result.rows.length === 0) return res.status(404).json({ error: 'Orden no encontrada' });
        res.json({ message: 'Orden eliminada' });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

module.exports = router;
