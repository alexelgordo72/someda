module.exports = function registerMantenimientoChecklist(app, pool, authMiddleware) {
    const parseItems = (raw) => {
        if (Array.isArray(raw)) return raw;
        if (typeof raw === 'string') { try { return JSON.parse(raw) || []; } catch (e) { return []; } }
        return [];
    };

    async function recalcularMantenimiento(client, mantId) {
        const allActs = await client.query(
            `SELECT completado, repuestos_usados FROM mantenimiento_actividades WHERE mantenimiento_id = $1`,
            [mantId]
        );
        const total = allActs.rows.length;
        const hechas = allActs.rows.filter(r => r.completado).length;
        const pct = total > 0 ? Math.round((hechas / total) * 100) : 0;
        const estado = pct === 100 ? 'COMPLETADO' : (pct > 0 ? 'EN_PROCESO' : 'PENDIENTE');

        let costoTotal = 0;
        const resumen = [];
        for (const row of allActs.rows) {
            for (const it of parseItems(row.repuestos_usados)) {
                costoTotal += (Number(it.cantidad) || 0) * (Number(it.costo_unitario) || 0);
                resumen.push(it);
            }
        }
        await client.query(
            `UPDATE mantenimientos SET porcentaje_completado = $1, estado = $2, costo_total = $3,
             repuestos_usados = $4, fecha_cierre = CASE WHEN $1 = 100 THEN CURRENT_DATE ELSE NULL END
             WHERE id = $5`,
            [pct, estado, costoTotal, JSON.stringify(resumen), mantId]
        );
        return { porcentaje_completado: pct, estado, costo_total: costoTotal };
    }

    // Repuestos disponibles en inventario (stock > 0)
    app.get('/api/inventario/disponibles', authMiddleware, async (req, res) => {
        try {
            const r = await pool.query(
                `SELECT id, codigo, nombre, unidad_medida, stock_actual, costo_unitario
                 FROM repuestos WHERE COALESCE(stock_actual, 0) > 0 ORDER BY nombre ASC`
            );
            res.json(r.rows);
        } catch (err) {
            res.status(500).json({ error: err.message });
        }
    });

    // Crear mantenimiento + checklist automático
    app.post('/api/mantenimientos', authMiddleware, async (req, res) => {
        try {
            const { equipo_id, tipo, fecha, descripcion, costo_total, centro_costo_id, tecnicos_ids } = req.body;
            const mantRes = await pool.query(
                `INSERT INTO mantenimientos (equipo_id, tipo, fecha, descripcion, costo_total, centro_costo_id, estado, porcentaje_completado)
                 VALUES ($1, $2, $3, $4, $5, $6, 'PENDIENTE', 0) RETURNING *`,
                [equipo_id || null, tipo, fecha || new Date(), descripcion || '', costo_total || 0, centro_costo_id || null]
            );
            const mant = mantRes.rows[0];
            await pool.query(
                `INSERT INTO mantenimiento_actividades (mantenimiento_id, actividad_id, completado)
                 SELECT $1, id, false FROM plantillas_actividades WHERE tipo_mantenimiento = $2 ORDER BY orden`,
                [mant.id, tipo]
            );
            
            if (Array.isArray(tecnicos_ids) && tecnicos_ids.length > 0) {
                for (const empId of tecnicos_ids) {
                    await pool.query(
                        `INSERT INTO mantenimiento_tecnicos (mantenimiento_id, empleado_id) VALUES ($1, $2) ON CONFLICT DO NOTHING`,
                        [mant.id, empId]
                    );
                }
            }
            res.status(201).json(mant);
        } catch (err) {
            res.status(500).json({ error: err.message });
        }
    });

    // Listar actividades del checklist
    app.get('/api/mantenimientos/:id/actividades', authMiddleware, async (req, res) => {
        try {
            const result = await pool.query(
                `SELECT ma.id, ma.mantenimiento_id, ma.completado, ma.observaciones, ma.repuestos_usados,
                        ma.fecha_completado, pa.nombre, pa.orden, pa.obligatorio
                 FROM mantenimiento_actividades ma
                 JOIN plantillas_actividades pa ON pa.id = ma.actividad_id
                 WHERE ma.mantenimiento_id = $1 ORDER BY pa.orden ASC`,
                [req.params.id]
            );
            res.json(result.rows.map(r => ({ ...r, repuestos_usados: parseItems(r.repuestos_usados) })));
        } catch (err) {
            res.status(500).json({ error: err.message });
        }
    });

    // Actualizar completado / observaciones
    app.put('/api/mantenimientos/:id/actividades/:actId', authMiddleware, async (req, res) => {
        const client = await pool.connect();
        try {
            const { completado, observaciones } = req.body;
            const sets = [], vals = [];
            if (completado !== undefined) {
                vals.push(!!completado);
                sets.push(`completado = $${vals.length}`, `fecha_completado = CASE WHEN $${vals.length} THEN CURRENT_TIMESTAMP ELSE NULL END`);
            }
            if (observaciones !== undefined) {
                vals.push(observaciones);
                sets.push(`observaciones = $${vals.length}`);
            }
            if (sets.length > 0) {
                vals.push(req.params.actId, req.params.id);
                await client.query(
                    `UPDATE mantenimiento_actividades SET ${sets.join(', ')} WHERE id = $${vals.length - 1} AND mantenimiento_id = $${vals.length}`,
                    vals
                );
            }
            const stats = await recalcularMantenimiento(client, req.params.id);
            res.json({ ok: true, ...stats });
        } catch (err) {
            res.status(500).json({ error: err.message });
        } finally {
            client.release();
        }
    });

    // Agregar repuesto desde inventario (valida stock, descuenta y registra SALIDA)
    app.post('/api/mantenimientos/:id/actividades/:actId/repuestos', authMiddleware, async (req, res) => {
        const client = await pool.connect();
        try {
            const { repuesto_id, cantidad } = req.body;
            const cant = Number(cantidad);
            if (!repuesto_id || !cant || cant <= 0) return res.status(400).json({ error: 'Seleccione un repuesto y cantidad válida' });

            await client.query('BEGIN');
            const repRes = await client.query('SELECT * FROM repuestos WHERE id = $1 FOR UPDATE', [repuesto_id]);
            if (repRes.rows.length === 0) { await client.query('ROLLBACK'); return res.status(404).json({ error: 'Repuesto no encontrado' }); }

            const rep = repRes.rows[0];
            const disponible = Number(rep.stock_actual) || 0;
            if (cant > disponible) {
                await client.query('ROLLBACK');
                return res.status(400).json({ error: `Stock insuficiente de "${rep.nombre}". Disponible: ${disponible}` });
            }

            await client.query('UPDATE repuestos SET stock_actual = stock_actual - $1 WHERE id = $2', [cant, repuesto_id]);
            await client.query(
                `INSERT INTO movimientos_inventario (repuesto_id, tipo_movimiento, cantidad, costo_unitario, referencia, mantenimiento_id, observaciones)
                 VALUES ($1, 'SALIDA', $2, $3, $4, $5, 'Consumo en checklist de mantenimiento')`,
                [repuesto_id, cant, Number(rep.costo_unitario) || 0, `MANT-${req.params.id}`, req.params.id]
            );

            const actRes = await client.query(
                'SELECT repuestos_usados FROM mantenimiento_actividades WHERE id = $1 AND mantenimiento_id = $2 FOR UPDATE',
                [req.params.actId, req.params.id]
            );
            const items = parseItems(actRes.rows[0]?.repuestos_usados);
            const costoUnit = Number(rep.costo_unitario) || 0;
            items.push({
                uid: Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
                repuesto_id: rep.id,
                codigo: rep.codigo || '',
                nombre: rep.nombre,
                unidad_medida: rep.unidad_medida || 'und',
                cantidad: cant,
                costo_unitario: costoUnit,
                subtotal: cant * costoUnit
            });

            await client.query(
                'UPDATE mantenimiento_actividades SET repuestos_usados = $1 WHERE id = $2 AND mantenimiento_id = $3',
                [JSON.stringify(items), req.params.actId, req.params.id]
            );

            const stats = await recalcularMantenimiento(client, req.params.id);
            await client.query('COMMIT');
            res.status(201).json({ ok: true, items, ...stats });
        } catch (err) {
            await client.query('ROLLBACK');
            res.status(500).json({ error: err.message });
        } finally {
            client.release();
        }
    });

    // Quitar repuesto del checklist (devuelve stock y registra DEVOLUCION)
    app.delete('/api/mantenimientos/:id/actividades/:actId/repuestos/:uid', authMiddleware, async (req, res) => {
        const client = await pool.connect();
        try {
            await client.query('BEGIN');
            const actRes = await client.query(
                'SELECT repuestos_usados FROM mantenimiento_actividades WHERE id = $1 AND mantenimiento_id = $2 FOR UPDATE',
                [req.params.actId, req.params.id]
            );
            const items = parseItems(actRes.rows[0]?.repuestos_usados);
            const idx = items.findIndex(x => String(x.uid) === String(req.params.uid));
            if (idx === -1) { await client.query('ROLLBACK'); return res.status(404).json({ error: 'Ítem no encontrado' }); }

            const [removed] = items.splice(idx, 1);
            if (removed.repuesto_id) {
                await client.query('UPDATE repuestos SET stock_actual = COALESCE(stock_actual, 0) + $1 WHERE id = $2', [removed.cantidad, removed.repuesto_id]);
                await client.query(
                    `INSERT INTO movimientos_inventario (repuesto_id, tipo_movimiento, cantidad, costo_unitario, referencia, mantenimiento_id, observaciones)
                     VALUES ($1, 'DEVOLUCION', $2, $3, $4, $5, 'Devolución desde checklist de mantenimiento')`,
                    [removed.repuesto_id, removed.cantidad, removed.costo_unitario || 0, `MANT-${req.params.id}`, req.params.id]
                );
            }

            await client.query(
                'UPDATE mantenimiento_actividades SET repuestos_usados = $1 WHERE id = $2 AND mantenimiento_id = $3',
                [JSON.stringify(items), req.params.actId, req.params.id]
            );

            const stats = await recalcularMantenimiento(client, req.params.id);
            await client.query('COMMIT');
            res.json({ ok: true, items, ...stats });
        } catch (err) {
            await client.query('ROLLBACK');
            res.status(500).json({ error: err.message });
        } finally {
            client.release();
        }
    });

    // Reporte consolidado de mantenimiento (equipo + checklist + repuestos + costo)
    app.get('/api/mantenimientos/:id/reporte', authMiddleware, async (req, res) => {
        try {
            const mantRes = await pool.query(
                `SELECT m.*,
                        e.placa, e.tipo AS equipo_tipo, e.marca, e.modelo, e.numero_serie, e.horometro_actual,
                        cc.codigo AS centro_codigo, cc.nombre AS centro_nombre
                 FROM mantenimientos m
                 LEFT JOIN equipos e ON e.id = m.equipo_id
                 LEFT JOIN centros_costo cc ON cc.id = m.centro_costo_id
                 WHERE m.id = $1`,
                [req.params.id]
            );
            if (mantRes.rows.length === 0) return res.status(404).json({ error: 'Mantenimiento no encontrado' });

            const actRes = await pool.query(
                `SELECT ma.id, ma.completado, ma.observaciones, ma.repuestos_usados, ma.fecha_completado,
                        pa.orden, pa.nombre
                 FROM mantenimiento_actividades ma
                 JOIN plantillas_actividades pa ON pa.id = ma.actividad_id
                 WHERE ma.mantenimiento_id = $1
                 ORDER BY pa.orden ASC`,
                [req.params.id]
            );

            const actividades = actRes.rows.map(r => ({
                ...r,
                repuestos_usados: parseItems(r.repuestos_usados)
            }));

            const repuestos = [];
            let costo_total = 0;
            for (const a of actividades) {
                for (const it of a.repuestos_usados) {
                    const sub = (Number(it.cantidad) || 0) * (Number(it.costo_unitario) || 0);
                    costo_total += sub;
                    repuestos.push({ ...it, actividad_orden: a.orden, actividad_nombre: a.nombre, subtotal: sub });
                }
            }

            const tecRes = await pool.query(
                `SELECT e.id, e.nombres, e.apellidos, e.cargo, e.cedula
                 FROM mantenimiento_tecnicos mt
                 JOIN empleados e ON e.id = mt.empleado_id
                 WHERE mt.mantenimiento_id = $1
                 ORDER BY e.nombres ASC`,
                [req.params.id]
            );

            res.json({
                mantenimiento: mantRes.rows[0],
                actividades,
                repuestos,
                tecnicos: tecRes.rows,
                costo_total
            });
        } catch (err) {
            res.status(500).json({ error: err.message });
        }
    });


    // Eliminar mantenimiento limpiando dependencias y devolviendo repuestos al inventario
    app.delete('/api/mantenimientos/:id', authMiddleware, async (req, res) => {
        const client = await pool.connect();
        try {
            const mantId = req.params.id;
            await client.query('BEGIN');

            // 1. Devolver al stock los repuestos usados en las actividades de este mantenimiento
            const acts = await client.query(
                'SELECT repuestos_usados FROM mantenimiento_actividades WHERE mantenimiento_id = $1',
                [mantId]
            );
            for (const row of acts.rows) {
                for (const it of parseItems(row.repuestos_usados)) {
                    if (it.repuesto_id && Number(it.cantidad) > 0) {
                        await client.query(
                            'UPDATE repuestos SET stock_actual = COALESCE(stock_actual, 0) + $1 WHERE id = $2',
                            [Number(it.cantidad), it.repuesto_id]
                        );
                        await client.query(
                            `INSERT INTO movimientos_inventario (repuesto_id, tipo_movimiento, cantidad, costo_unitario, referencia, observaciones)
                             VALUES ($1, 'DEVOLUCION', $2, $3, $4, 'Devolución automática por eliminación de mantenimiento')`,
                            [it.repuesto_id, Number(it.cantidad), Number(it.costo_unitario) || 0, `ELIM-MANT-${mantId}`]
                        );
                    }
                }
            }

            // 2. Desvincular movimientos de inventario y limpiar tablas dependientes
            await client.query('UPDATE movimientos_inventario SET mantenimiento_id = NULL WHERE mantenimiento_id = $1', [mantId]);
            await client.query('DELETE FROM mantenimiento_actividades WHERE mantenimiento_id = $1', [mantId]);
            await client.query('DELETE FROM mantenimiento_repuestos WHERE mantenimiento_id = $1', [mantId]);
            await client.query('DELETE FROM fotos_mantenimiento WHERE mantenimiento_id = $1', [mantId]);
            await client.query('DELETE FROM mantenimiento_tecnicos WHERE mantenimiento_id = $1', [mantId]);

            // 3. Eliminar el mantenimiento
            const delRes = await client.query('DELETE FROM mantenimientos WHERE id = $1 RETURNING id', [mantId]);
            if (delRes.rows.length === 0) {
                await client.query('ROLLBACK');
                return res.status(404).json({ error: 'Mantenimiento no encontrado' });
            }

            await client.query('COMMIT');
            res.json({ deleted: true, id: mantId });
        } catch (err) {
            await client.query('ROLLBACK');
            console.error('DELETE /api/mantenimientos/:id:', err.message);
            res.status(500).json({ error: err.message });
        } finally {
            client.release();
        }
    });

};
