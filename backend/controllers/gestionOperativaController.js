const pool = require("../utils/database");

exports.actualizarReciboObra = async (req, res) => {
    const { id } = req.params;
    const { equipo_id, operador_id, proyecto_id, cliente_contratante, material, tipo_actividad, estado, numero_planilla, cantidad_m3, horas_trabajadas } = req.body;
    
    try {
        const cleanId = (val) => (!val || val === "" || isNaN(val)) ? null : parseInt(val);
        const cleanText = (val) => (!val || val === "") ? null : String(val).trim();
        const cleanNum = (val) => (!val || val === "" || isNaN(val)) ? 0 : parseFloat(val);
        
        const user_name = req.user && req.user.nombres ? req.user.nombres : 'Admin Sistema';
        const num_planilla_val = cleanText(numero_planilla);
        const estado_final = num_planilla_val ? 'APROBADO' : (cleanText(estado) || 'PENDIENTE');
        
        const query = `
            UPDATE recibos_obra 
            SET equipo_id = $1,
                operador_id = $2,
                proyecto_id = $3,
                cliente_contratante = $4,
                material = $5,
                tipo_actividad = $6,
                numero_planilla = $7,
                estado = $8,
                cantidad_m3 = $9,
                horas_trabajadas = $10,
                fecha_autorizacion = CASE WHEN $8 = 'APROBADO' THEN COALESCE(fecha_autorizacion, CURRENT_TIMESTAMP) ELSE fecha_autorizacion END,
                autorizado_por = CASE WHEN $8 = 'APROBADO' THEN COALESCE(autorizado_por, $11) ELSE autorizado_por END
            WHERE id = $12 RETURNING *;
        `;
        
        const values = [
            cleanId(equipo_id),
            cleanId(operador_id),
            cleanId(proyecto_id),
            cleanText(cliente_contratante),
            cleanText(material),
            cleanText(tipo_actividad),
            num_planilla_val,
            estado_final,
            cleanNum(cantidad_m3),
            cleanNum(horas_trabajadas),
            user_name,
            parseInt(id)
        ];
        
        const { rows } = await pool.query(query, values);
        if (rows.length === 0) {
            return res.status(404).json({ error: "Recibo no encontrado" });
        }
        res.json(rows[0]);
    } catch (error) {
        console.error("Error al actualizar recibo de obra:", error);
        res.status(500).json({ error: "Error interno al actualizar: " + error.message });
    }
};
