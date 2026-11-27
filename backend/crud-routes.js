module.exports = function registerCrudRoutes(app, pool, authMiddleware) {
    // Helper seguro: filtra solo columnas válidas y convierte "" en null
    function buildPayload(body, allowedCols) {
        const cols = [];
        const vals = [];
        for (const col of allowedCols) {
            if (body[col] !== undefined) {
                cols.push(col);
                vals.push(body[col] === '' ? null : body[col]);
            }
        }
        return { cols, vals };
    }

    function registerStandardCrud(basePath, table, allowedCols) {
        // POST (Crear)
        app.post(basePath, authMiddleware, async (req, res) => {
            try {
                const { cols, vals } = buildPayload(req.body, allowedCols);
                if (cols.length === 0) return res.status(400).json({ error: 'Sin datos válidos' });
                const placeholders = cols.map((_, i) => `$${i + 1}`).join(', ');
                const result = await pool.query(
                    `INSERT INTO ${table} (${cols.join(', ')}) VALUES (${placeholders}) RETURNING *`,
                    vals
                );
                res.status(201).json(result.rows[0]);
            } catch (err) {
                console.error(`POST ${basePath}:`, err.message);
                res.status(500).json({ error: err.message });
            }
        });

        // PUT (Actualizar)
        app.put(`${basePath}/:id`, authMiddleware, async (req, res) => {
            try {
                const { cols, vals } = buildPayload(req.body, allowedCols);
                if (cols.length === 0) return res.status(400).json({ error: 'Sin datos para actualizar' });
                const sets = cols.map((c, i) => `${c} = $${i + 1}`).join(', ');
                vals.push(req.params.id);
                const result = await pool.query(
                    `UPDATE ${table} SET ${sets} WHERE id = $${vals.length} RETURNING *`,
                    vals
                );
                if (result.rows.length === 0) return res.status(404).json({ error: 'Registro no encontrado' });
                res.json(result.rows[0]);
            } catch (err) {
                console.error(`PUT ${basePath}/:id:`, err.message);
                res.status(500).json({ error: err.message });
            }
        });

        // DELETE (Eliminar)
        app.delete(`${basePath}/:id`, authMiddleware, async (req, res) => {
            try {
                const result = await pool.query(`DELETE FROM ${table} WHERE id = $1 RETURNING id`, [req.params.id]);
                if (result.rows.length === 0) return res.status(404).json({ error: 'Registro no encontrado' });
                res.json({ deleted: true, id: req.params.id });
            } catch (err) {
                console.error(`DELETE ${basePath}/:id:`, err.message);
                res.status(500).json({ error: err.message });
            }
        });
    }

    // 1. Módulos estándar
    registerStandardCrud('/api/equipos', 'equipos', [
        'tipo', 'marca', 'modelo', 'placa', 'numero_serie', 'ano_fabricacion',
        'estado', 'centro_costo_id', 'horometro_actual', 'proximo_mantenimiento_horometro'
    ]);
    registerStandardCrud('/api/clientes', 'clientes', [
        'razon_social', 'nit', 'contacto_nombre', 'contacto_email', 'contacto_telefono', 'direccion'
    ]);
    registerStandardCrud('/api/proveedores', 'proveedores', [
        'codigo', 'nombre', 'contacto_nombre', 'contacto_telefono', 'contacto_email',
        'direccion', 'nit', 'tipo_servicio', 'calificacion', 'activo'
    ]);
    registerStandardCrud('/api/centros-costo', 'centros_costo', [
        'codigo', 'nombre', 'descripcion', 'padre_id', 'nivel', 'activo'
    ]);
    registerStandardCrud('/api/empleados', 'empleados', [
        'nombres', 'apellidos', 'cedula', 'cargo', 'email', 'telefono'
    ]);
    registerStandardCrud('/api/mantenimientos', 'mantenimientos', [
        'equipo_id', 'tipo', 'fecha', 'descripcion', 'costo_total', 'centro_costo_id',
        'repuestos_usados', 'estado', 'porcentaje_completado', 'fecha_cierre'
    ]);
    registerStandardCrud('/api/ordenes-trabajo', 'ordenes_trabajo', [
        'proyecto_id', 'actividad_id', 'nombre_personalizado', 'fecha_inicio',
        'fecha_fin', 'estado', 'valor_total', 'porcentaje_avance'
    ]);
    registerStandardCrud('/api/cotizaciones', 'cotizaciones', [
        'cliente_id', 'equipo_id', 'numero_cotizacion', 'fecha_emision', 'detalles', 'estado', 'valor_total'
    ]);
    registerStandardCrud('/api/combustible', 'combustible_registros', [
        'equipo_id', 'fecha', 'galones', 'tipo_combustible_id', 'valor_galon',
        'valor_total', 'kilometraje', 'centro_costo_id', 'factura_url', 'observaciones', 'created_by'
    ]);
    registerStandardCrud('/api/documentos-iso', 'documentos_iso', [
        'codigo', 'titulo', 'tipo', 'version', 'fecha_emision', 'fecha_revision',
        'descripcion', 'archivo_url', 'centro_costo_id', 'activo', 'created_by'
    ]);
    registerStandardCrud('/api/inventario/repuestos', 'repuestos', [
        'codigo', 'nombre', 'descripcion', 'categoria_id', 'unidad_medida', 'stock_minimo',
        'stock_actual', 'costo_unitario', 'precio_venta', 'ubicacion', 'proveedor_id', 'compatible_equipos'
    ]);

    // 2. Usuarios (incluye password -> password_hash y reset-password)
    app.post('/api/usuarios', authMiddleware, async (req, res) => {
        try {
            const body = { ...req.body };
            if (body.password && !body.password_hash) body.password_hash = body.password;
            if (!body.password_hash) body.password_hash = 'Someda2026*';
            const { cols, vals } = buildPayload(body, [
                'email', 'password_hash', 'perfil', 'empleado_id', 'activo', 'nombres', 'apellidos', 'telefono'
            ]);
            const placeholders = cols.map((_, i) => `$${i + 1}`).join(', ');
            const result = await pool.query(
                `INSERT INTO usuarios (${cols.join(', ')}) VALUES (${placeholders}) RETURNING id, email, perfil, nombres, apellidos, activo`,
                vals
            );
            res.status(201).json(result.rows[0]);
        } catch (err) {
            res.status(500).json({ error: err.message });
        }
    });

    app.put('/api/usuarios/:id', authMiddleware, async (req, res) => {
        try {
            const body = { ...req.body };
            if (body.password && !body.password_hash) body.password_hash = body.password;
            const { cols, vals } = buildPayload(body, [
                'email', 'password_hash', 'perfil', 'empleado_id', 'activo', 'nombres', 'apellidos', 'telefono'
            ]);
            const sets = cols.map((c, i) => `${c} = $${i + 1}`).join(', ');
            vals.push(req.params.id);
            const result = await pool.query(
                `UPDATE usuarios SET ${sets} WHERE id = $${vals.length} RETURNING id, email, perfil, nombres, apellidos, activo`,
                vals
            );
            res.json(result.rows[0]);
        } catch (err) {
            res.status(500).json({ error: err.message });
        }
    });

    app.delete('/api/usuarios/:id', authMiddleware, async (req, res) => {
        try {
            await pool.query('DELETE FROM usuarios WHERE id = $1', [req.params.id]);
            res.json({ deleted: true });
        } catch (err) {
            res.status(500).json({ error: err.message });
        }
    });

    app.post('/api/usuarios/:id/reset-password', authMiddleware, async (req, res) => {
        try {
            const { newPassword } = req.body;
            if (!newPassword || newPassword.length < 6) {
                return res.status(400).json({ error: 'Contraseña mínima de 6 caracteres' });
            }
            await pool.query('UPDATE usuarios SET password_hash = $1 WHERE id = $2', [newPassword, req.params.id]);
            res.json({ ok: true, message: 'Contraseña actualizada' });
        } catch (err) {
            res.status(500).json({ error: err.message });
        }
    });

    // 3. Documentos de empleados y equipos
    app.post('/api/empleados/:id/documentos', authMiddleware, async (req, res) => {
        try {
            const body = { ...req.body, empleado_id: req.params.id };
            const { cols, vals } = buildPayload(body, [
                'empleado_id', 'tipo_documento', 'numero_documento', 'fecha_expedicion', 'fecha_vencimiento', 'archivo_url'
            ]);
            const placeholders = cols.map((_, i) => `$${i + 1}`).join(', ');
            const result = await pool.query(
                `INSERT INTO documentos_empleado (${cols.join(', ')}) VALUES (${placeholders}) RETURNING *`,
                vals
            );
            res.status(201).json(result.rows[0]);
        } catch (err) {
            res.status(500).json({ error: err.message });
        }
    });

    app.post('/api/documentos/equipo/:equipo_id', authMiddleware, async (req, res) => {
        try {
            const body = { ...req.body, equipo_id: req.params.equipo_id };
            const { cols, vals } = buildPayload(body, [
                'equipo_id', 'tipo_documento', 'numero_documento', 'fecha_expedicion', 'fecha_vencimiento', 'archivo_url'
            ]);
            const placeholders = cols.map((_, i) => `$${i + 1}`).join(', ');
            const result = await pool.query(
                `INSERT INTO documentos_equipo (${cols.join(', ')}) VALUES (${placeholders}) RETURNING *`,
                vals
            );
            res.status(201).json(result.rows[0]);
        } catch (err) {
            res.status(500).json({ error: err.message });
        }
    });

    // 4. Convertir cotización a orden de trabajo
    app.post('/api/cotizaciones/:id/convertir', authMiddleware, async (req, res) => {
        try {
            const cot = await pool.query('SELECT * FROM cotizaciones WHERE id = $1', [req.params.id]);
            if (cot.rows.length === 0) return res.status(404).json({ error: 'Cotización no encontrada' });
            const c = cot.rows[0];
            const ot = await pool.query(
                `INSERT INTO ordenes_trabajo (nombre_personalizado, fecha_inicio, estado, valor_total, porcentaje_avance)
                 VALUES ($1, CURRENT_DATE, 'PENDIENTE', $2, 0) RETURNING *`,
                [`OT desde Cotización ${c.numero_cotizacion || c.id}`, c.valor_total || 0]
            );
            await pool.query(`UPDATE cotizaciones SET estado = 'APROBADA' WHERE id = $1`, [req.params.id]);
            res.status(201).json(ot.rows[0]);
        } catch (err) {
            res.status(500).json({ error: err.message });
        }
    });

    // 5. Entrada de inventario (suma stock + registra movimiento)
    app.post('/api/inventario/entrada', authMiddleware, async (req, res) => {
        try {
            const { repuesto_id, cantidad, costo_unitario, referencia, observaciones } = req.body;
            const cant = Number(cantidad) || 0;
            await pool.query(
                `INSERT INTO movimientos_inventario (repuesto_id, tipo_movimiento, cantidad, costo_unitario, referencia, observaciones)
                 VALUES ($1, 'ENTRADA', $2, $3, $4, $5)`,
                [repuesto_id, cant, costo_unitario || 0, referencia || null, observaciones || null]
            );
            const updated = await pool.query(
                `UPDATE repuestos SET stock_actual = COALESCE(stock_actual, 0) + $1 WHERE id = $2 RETURNING *`,
                [cant, repuesto_id]
            );
            res.status(201).json(updated.rows[0]);
        } catch (err) {
            res.status(500).json({ error: err.message });
        }
    });
};
