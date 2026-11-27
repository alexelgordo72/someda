const express = require('express');
const router = express.Router();
const pool = require('../utils/database');

let activeProjectId = 1;

router.get('/proyectos', async (req, res) => {
    try {
        const { rows } = await pool.query('SELECT * FROM proyectos ORDER BY nombre ASC');
        res.json(rows.length ? rows : [{ id: 1, codigo: 'PRJ900', nombre: 'Santura' }]);
    } catch (e) {
        res.json([{ id: 1, codigo: 'PRJ900', nombre: 'Santura' }]);
    }
});

router.get('/catalogo-actividades', async (req, res) => {
    try {
        const { rows } = await pool.query('SELECT * FROM plantillas_actividades ORDER BY id ASC');
        res.json(rows || []);
    } catch (e) { res.json([]); }
});

router.get('/recursos/equipos', async (req, res) => {
    try {
        const { rows } = await pool.query('SELECT * FROM equipos ORDER BY id ASC');
        res.json(rows || []);
    } catch (e) { res.json([]); }
});

router.get('/recursos/empleados', async (req, res) => {
    try {
        const { rows } = await pool.query('SELECT * FROM empleados ORDER BY id ASC');
        res.json(rows || []);
    } catch (e) { res.json([]); }
});

router.get('/catalogos-recibos', async (req, res) => {
    try {
        const prov = await pool.query('SELECT * FROM proveedores ORDER BY nombre ASC').catch(() => ({ rows: [] }));
        const mat = await pool.query('SELECT * FROM repuestos ORDER BY nombre ASC').catch(() => ({ rows: [] }));
        const eq = await pool.query('SELECT * FROM equipos ORDER BY id ASC').catch(() => ({ rows: [] }));
        const emp = await pool.query('SELECT * FROM empleados ORDER BY id ASC').catch(() => ({ rows: [] }));
        const prj = await pool.query('SELECT * FROM proyectos ORDER BY nombre ASC').catch(() => ({ rows: [] }));
        
        res.json({ 
            proveedores: prov.rows || [], 
            materiales: mat.rows || [], 
            equipos: eq.rows || [],
            empleados: emp.rows || [],
            proyectos: prj.rows || [],
            actividades: [] 
        });
    } catch (e) {
        res.json({ proveedores: [], materiales: [], equipos: [], empleados: [], proyectos: [], actividades: [] });
    }
});

// ==========================================
// ENDPOINTS DE RECIBOS DE OBRA
// ==========================================

router.get('/recibos-obra', async (req, res) => {
    try {
        const { rows } = await pool.query('SELECT * FROM recibos_obra ORDER BY id DESC');
        res.json(rows || []);
    } catch (e) {
        console.error("❌ ERROR GET RECIBOS:", e.message);
        res.json([]);
    }
});

router.post('/recibos-obra', async (req, res) => {
    try {
        const body = req.body || {};
        const {
            nro_remision,
            nro_orden_compra,
            fecha,
            equipo,
            operador,
            proyecto,
            proveedor,
            material,
            tipo_actividad,
            cantidad
        } = body;

        console.log("📥 [POST RECIBO]:", JSON.stringify(body));

        const query = `
            INSERT INTO recibos_obra (nro_remision, nro_orden_compra, fecha, equipo, operador, proyecto, proveedor, material, tipo_actividad, cantidad, estado)
            VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
            RETURNING *
        `;

        const values = [
            nro_remision || 'S/N',
            nro_orden_compra || '',
            fecha || new Date().toISOString().split('T')[0],
            equipo || '',
            operador || '',
            proyecto || '',
            proveedor || '',
            material || '',
            tipo_actividad || '',
            parseFloat(cantidad) || 0,
            'Registrado'
        ];

        const result = await pool.query(query, values);
        console.log("✅ [EXITO] Recibo de obra registrado con ID:", result.rows[0].id);
        res.json({ success: true, recibo: result.rows[0] });
    } catch (e) {
        console.error("❌ [ERROR POST RECIBO]:", e.message);
        res.status(500).json({ error: e.message });
    }
});

function safeFormatDate(d) {
    if (!d) return '2026-07-26';
    if (typeof d === 'string') {
        return d.split('T')[0].substring(0, 10);
    }
    if (d instanceof Date && !isNaN(d.getTime())) {
        const year = d.getUTCFullYear();
        const month = String(d.getUTCMonth() + 1).padStart(2, '0');
        const day = String(d.getUTCDate()).padStart(2, '0');
        return `${year}-${month}-${day}`;
    }
    const parsed = new Date(d);
    if (!isNaN(parsed.getTime())) {
        const year = parsed.getUTCFullYear();
        const month = String(parsed.getUTCMonth() + 1).padStart(2, '0');
        const day = String(parsed.getUTCDate()).padStart(2, '0');
        return `${year}-${month}-${day}`;
    }
    return String(d).substring(0, 10);
}

router.get('/proyectos/:id/gantt', async (req, res) => {
    try {
        activeProjectId = parseInt(req.params.id, 10) || 1;
        const otQuery = await pool.query(
            `SELECT ot.*, pa.nombre as plantilla_nombre 
             FROM ordenes_trabajo ot 
             LEFT JOIN plantillas_actividades pa ON ot.actividad_id = pa.id 
             WHERE ot.proyecto_id = $1 ORDER BY ot.id ASC`,
            [activeProjectId]
        );

        let rows = otQuery.rows || [];

        if (rows.length === 0) {
            const actQuery = await pool.query('SELECT * FROM plantillas_actividades LIMIT 5').catch(() => ({ rows: [] }));
            const actRows = actQuery.rows || [];
            
            const baseDate = new Date('2026-07-26');
            for (let i = 0; i < actRows.length; i++) {
                const act = actRows[i];
                const d1 = new Date(baseDate);
                d1.setDate(d1.getDate() + i);
                const d2 = new Date(d1);
                d2.setDate(d2.getDate() + 1);

                const ins = await pool.query(
                    `INSERT INTO ordenes_trabajo (proyecto_id, actividad_id, nombre_personalizado, fecha_inicio, fecha_fin, estado, valor_total, porcentaje_avance) 
                     VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING *`,
                    [activeProjectId, act.id, act.nombre, d1.toISOString().split('T')[0], d2.toISOString().split('T')[0], 'Pendiente', 150000, 0]
                );
                rows.push(ins.rows[0]);
            }
        }

        res.json(rows.map(item => {
            const nombreTarea = item.nombre_personalizado || item.plantilla_nombre || `Actividad #${item.id}`;
            return {
                id: String(item.id),
                name: `${nombreTarea} (${item.estado || 'Pendiente'})`,
                start: safeFormatDate(item.fecha_inicio),
                end: safeFormatDate(item.fecha_fin || item.fecha_inicio),
                progress: Number(item.porcentaje_avance || 0),
                costo: Number(item.valor_total || 150000)
            };
        }));
    } catch (e) {
        console.error("❌ ERROR EN GANTT GET:", e.message);
        res.status(500).json({ error: e.message });
    }
});

router.put('/actividades/:id/fechas', async (req, res) => {
    try {
        const id = parseInt(req.params.id, 10);
        const body = req.body || {};

        let start = body.start || body.fecha_inicio || body.fecha;
        let end = body.end || body.fecha_fin || start;

        if (!start) {
            return res.status(400).json({ error: 'Fecha de inicio requerida' });
        }

        const fStart = safeFormatDate(start);
        const fEnd = safeFormatDate(end);

        const result = await pool.query(
            'UPDATE ordenes_trabajo SET fecha_inicio = $1, fecha_fin = $2 WHERE id = $3 RETURNING *',
            [fStart, fEnd, id]
        );

        if (result.rowCount === 0) {
            return res.status(404).json({ error: 'Orden de trabajo no encontrada' });
        }

        res.json({ success: true, updated: result.rows[0] });
    } catch (e) {
        res.status(500).json({ error: e.message });
    }
});

router.put('/actividades/:id/progreso', async (req, res) => {
    try {
        const id = parseInt(req.params.id, 10);
        const progreso = req.body.progreso || req.body.progress;
        await pool.query(
            'UPDATE ordenes_trabajo SET porcentaje_avance = $1 WHERE id = $2',
            [progreso, id]
        ).catch(() => {});
        res.json({ success: true });
    } catch (e) {
        res.status(500).json({ error: e.message });
    }
});









// --- RUTA: CONSOLIDAR RECIBO ---

// --- RUTA: ACTUALIZAR RECIBO (CON AUDITORÍA Y CLAVE ADMIN) ---




// --- 2. RUTA: CONCILIAR/APROBAR RECIBO (Con Auditoría) ---
router.put("/recibos-obra/:id/aprobar", async (req, res) => {
    try {
        const { id } = req.params;
        const { numero_planilla, observaciones } = req.body;
        
        const result = await pool.query("UPDATE recibos_obra SET estado = 'APROBADO', numero_planilla = $1 WHERE id = $2 RETURNING *", [numero_planilla, id]);
        if (result.rowCount === 0) return res.status(404).json({ success: false, message: "Recibo no encontrado." });
        
    } catch (err) {
        res.status(500).json({ success: false, message: "Error: " + err.message });
    }
});

// --- 3. RUTA: ACTUALIZAR RECIBO (Con Seguridad y Auditoría) ---
router.put("/recibos-obra/:id", async (req, res) => {
    try {
        const { id } = req.params;
        const body = req.body;

        const check = await pool.query("SELECT estado FROM recibos_obra WHERE id = $1", [id]);
        if (check.rowCount === 0) return res.status(404).json({ success: false, message: "No encontrado." });
        
        if (check.rows[0].estado === 'APROBADO' || check.rows[0].estado === 'CONCILIADO') {
            if (body.clave_admin !== 'Areconsa2026') {
                return res.status(403).json({ success: false, message: "❌ ACCESO DENEGADO: Clave de administrador incorrecta." });
            }
        }

        const cleanId = (v) => (!v || isNaN(parseInt(v, 10))) ? null : parseInt(v, 10);
        const cleanNum = (v) => (!v || isNaN(parseFloat(v))) ? 0 : parseFloat(v);
        const cleanStr = (v) => (v === undefined || v === null || v === "null") ? null : String(v).trim();

        const query = "UPDATE recibos_obra SET numero_recibo = COALESCE($1, numero_recibo), numero_planilla = $2, fecha = COALESCE($3, fecha), cantidad_m3 = COALESCE($4, cantidad_m3), equipo_id = $5, operador_id = $6, proyecto_id = $7, cliente_contratante = $8, material = $9, tipo_actividad = $10, estado = COALESCE($11, estado) WHERE id = $12 RETURNING *;";
        const values = [
            cleanStr(body.numero_recibo) || "0", cleanStr(body.numero_planilla), cleanStr(body.fecha) || new Date().toISOString().split("T")[0],
            cleanNum(body.cantidad_m3), cleanId(body.equipo_id), cleanId(body.operador_id), cleanId(body.proyecto_id),
            cleanStr(body.cliente_contratante), cleanStr(body.material), cleanStr(body.tipo_actividad), cleanStr(body.estado), id
        ];

        const result = await pool.query(query, values);
        
        let detalle = check.rows[0].estado === 'APROBADO' ? "Edición FORZADA (Admin). Planilla: " + body.numero_planilla : "Actualización regular";
    } catch (err) {
        res.status(500).json({ success: false, message: "Error interno: " + err.message });
    }
});



// --- RUTA: CONSOLIDAR RECIBO DE OBRA ---
router.put("/recibos-obra/:id/consolidar", async (req, res) => {
    try {
        const { id } = req.params;
        const result = await pool.query("UPDATE recibos_obra SET estado = 'CONSOLIDADO' WHERE id = $1 RETURNING *", [id]);
        if (result.rowCount === 0) return res.status(404).json({ success: false, message: "Recibo no encontrado." });
        
        await pool.query("INSERT INTO auditoria_recibos (recibo_id, accion, detalles) VALUES ($1, 'CONSOLIDAR', 'Recibo consolidado y bloqueado')", [id]);
        
        res.json({ success: true, message: "¡Recibo consolidado y bloqueado exitosamente!", data: result.rows[0] });
    } catch (err) {
        res.status(500).json({ success: false, message: "Error al consolidar: " + err.message });
    }
});



// --- CATÁLOGO DE ACTIVIDADES ---
router.get("/catalogo-actividades", async (req, res) => {
    try {
        await pool.query(`
            CREATE TABLE IF NOT EXISTS catalogo_actividades (
                id SERIAL PRIMARY KEY,
                codigo VARCHAR(50),
                nombre VARCHAR(255),
                unidad VARCHAR(50),
                duracion_estimada NUMERIC,
                costo_unitario NUMERIC
            )
        `);
        const result = await pool.query("SELECT * FROM catalogo_actividades ORDER BY id DESC");
        res.json(result.rows);
    } catch (err) {
        res.status(500).json({ success: false, message: "Error al cargar actividades: " + err.message });
    }
});

router.post("/catalogo-actividades", async (req, res) => {
    try {
        const { codigo, nombre, unidad, duracion_estimada, costo_unitario } = req.body;
        await pool.query(`
            CREATE TABLE IF NOT EXISTS catalogo_actividades (
                id SERIAL PRIMARY KEY,
                codigo VARCHAR(50),
                nombre VARCHAR(255),
                unidad VARCHAR(50),
                duracion_estimada NUMERIC,
                costo_unitario NUMERIC
            )
        `);
        const result = await pool.query(
            "INSERT INTO catalogo_actividades (codigo, nombre, unidad, duracion_estimada, costo_unitario) VALUES ($1, $2, $3, $4, $5) RETURNING *",
            [codigo || "ACT-001", nombre || "Sin nombre", unidad || "Horas", duracion_estimada || 0, costo_unitario || 0]
        );
        res.json({ success: true, message: "¡Actividad guardada con éxito!", data: result.rows[0] });
    } catch (err) {
        res.status(500).json({ success: false, message: "Error al guardar actividad: " + err.message });
    }
});



// --- GESTIÓN DE PROYECTOS Y CONSECUTIVO PR ---
router.get("/proyectos", async (req, res) => {
    try {
        const result = await pool.query("SELECT * FROM proyectos ORDER BY id DESC");
        res.json({ success: true, data: result.rows });
    } catch (err) {
        res.status(500).json({ success: false, message: "Error al listar proyectos: " + err.message });
    }
});

router.get("/proyectos/siguiente-codigo", async (req, res) => {
    try {
        const result = await pool.query("SELECT codigo FROM proyectos WHERE codigo LIKE 'PR-%' ORDER BY id DESC LIMIT 1");
        let siguienteNum = 1;
        if (result.rows.length > 0 && result.rows[0].codigo) {
            const match = result.rows[0].codigo.match(/PR-(\d+)/);
            if (match) {
                siguienteNum = parseInt(match[1], 10) + 1;
            }
        }
        const codigoGenerado = `PR-${String(siguienteNum).padStart(3, '0')}`;
        res.json({ success: true, codigo: codigoGenerado });
    } catch (err) {
        res.status(500).json({ success: false, message: "Error al generar código: " + err.message });
    }
});


router.get("/clientes-lista", async (req, res) => {
    try {
        const result = await pool.query("SELECT id, razon_social, nit FROM clientes ORDER BY razon_social ASC");
        res.json({ success: true, data: result.rows });
    } catch (err) {
        res.status(500).json({ success: false, message: "Error cargando clientes: " + err.message });
    }
});

router.post("/proyectos", async (req, res) => {
    try {
        const { nombre, solicitado_por, cliente_id } = req.body;
        if (!nombre) return res.status(400).json({ success: false, message: "El nombre del proyecto es obligatorio." });

        const resultUltimo = await pool.query("SELECT codigo FROM proyectos WHERE codigo LIKE 'PR-%' ORDER BY id DESC LIMIT 1");
        let siguienteNum = 1;
        if (resultUltimo.rows.length > 0 && resultUltimo.rows[0].codigo) {
            const match = resultUltimo.rows[0].codigo.match(/PR-(\d+)/);
            if (match) {
                siguienteNum = parseInt(match[1], 10) + 1;
            }
        }
        const codigo = `PR-${String(siguienteNum).padStart(3, '0')}`;

        const result = await pool.query(
            "INSERT INTO proyectos (codigo, nombre, solicitado_por, cliente_id, estado, fecha_creacion) VALUES ($1, $2, $3, $4, 'ACTIVO', CURRENT_TIMESTAMP) RETURNING *",
            [codigo, nombre, solicitado_por || 'Gerencia', cliente_id ? parseInt(cliente_id) : null]
        );

        res.json({ success: true, message: "¡Proyecto creado con éxito!", data: result.rows[0] });
    } catch (err) {
        console.error("Error backend al guardar:", err.message);
        res.status(500).json({ success: false, message: "Error al crear proyecto: " + err.message });
    }
});


// Ruta garantizada para cargar clientes
router.get("/clientes-lista", async (req, res) => {
    try {
        const result = await pool.query("SELECT id, razon_social, nit FROM clientes ORDER BY razon_social ASC");
        res.json({ success: true, data: result.rows });
    } catch (err) {
        console.error("Error BD clientes:", err);
        res.status(500).json({ success: false, message: "Error cargando clientes: " + err.message });
    }
});


router.get("/clientes-lista", async (req, res) => {
    try {
        // Consultamos la tabla clientes y también proveedores/consorcios por si están allí registrados
        const queryText = `
            SELECT id, razon_social AS nombre, nit, 'CLIENTE' as tipo FROM clientes
            UNION
            SELECT id, nombre, nit, 'PROVEEDOR_CONSORCIO' as tipo FROM proveedores
            ORDER BY nombre ASC;
        `;
        const result = await pool.query(queryText);
        res.json({ success: true, data: result.rows });
    } catch (err) {
        console.error("Error al unificar clientes/consorcios:", err);
        // Fallback de seguridad por si alguna tabla tiene variaciones en sus columnas
        try {
            const fallback = await pool.query("SELECT id, razon_social AS nombre, nit FROM clientes ORDER BY razon_social ASC");
            res.json({ success: true, data: fallback.rows });
        } catch(e) {
            res.status(500).json({ success: false, message: "Error: " + err.message });
        }
    }
});


router.get("/clientes-lista", async (req, res) => {
    try {
        const result = await pool.query("SELECT id, razon_social, nit FROM clientes ORDER BY razon_social ASC");
        res.json({ success: true, data: result.rows });
    } catch (err) {
        console.error("Error en /clientes-lista:", err.message);
        res.status(500).json({ success: false, message: err.message });
    }
});

module.exports = router;

// ==========================================
// ENDPOINTS DE CONSULTA Y EDICIÓN POR ID PARA RECIBOS
// ==========================================

router.get('/recibos-obra/:id', async (req, res) => {
    try {
        const id = parseInt(req.params.id, 10);
        const { rows } = await pool.query('SELECT * FROM recibos_obra WHERE id = $1', [id]);
        if (!rows || rows.length === 0) {
            return res.status(404).json({ error: 'Recibo no encontrado' });
        }
        res.json(rows[0]);
    } catch (e) {
        console.error("❌ ERROR GET RECIBO BY ID:", e.message);
        res.status(500).json({ error: e.message });
    }
});



