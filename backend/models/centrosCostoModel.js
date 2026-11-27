const pool = require('../utils/database');

const centrosCostoModel = {
    getAll: async () => {
        const query = `
            WITH RECURSIVE tree AS (
                SELECT id, codigo, nombre, descripcion, padre_id, nivel, activo
                FROM centros_costo
                WHERE activo = true AND padre_id IS NULL
                UNION ALL
                SELECT cc.id, cc.codigo, cc.nombre, cc.descripcion, cc.padre_id, cc.nivel, cc.activo
                FROM centros_costo cc
                INNER JOIN tree t ON cc.padre_id = t.id
                WHERE cc.activo = true
            )
            SELECT * FROM tree ORDER BY codigo
        `;
        const result = await pool.query(query);
        return result.rows;
    },
    
    create: async (data) => {
        const { codigo, nombre, descripcion, padre_id } = data;
        
        let nivel = 1;
        if (padre_id) {
            const padreResult = await pool.query('SELECT nivel FROM centros_costo WHERE id = $1', [padre_id]);
            if (padreResult.rows.length > 0) {
                nivel = padreResult.rows[0].nivel + 1;
            }
        }
        
        const query = `
            INSERT INTO centros_costo (codigo, nombre, descripcion, padre_id, nivel)
            VALUES ($1, $2, $3, $4, $5)
            RETURNING *
        `;
        const result = await pool.query(query, [codigo, nombre, descripcion, padre_id, nivel]);
        return result.rows[0];
    },
    
    update: async (id, data) => {
        const { codigo, nombre, descripcion, padre_id, activo } = data;
        const query = `
            UPDATE centros_costo 
            SET codigo = $1, nombre = $2, descripcion = $3, padre_id = $4, activo = $5
            WHERE id = $6
            RETURNING *
        `;
        const result = await pool.query(query, [codigo, nombre, descripcion, padre_id, activo, id]);
        return result.rows[0];
    },
    
    delete: async (id) => {
        const query = 'UPDATE centros_costo SET activo = false WHERE id = $1 RETURNING *';
        const result = await pool.query(query, [id]);
        return result.rows[0];
    }
};

module.exports = centrosCostoModel;
