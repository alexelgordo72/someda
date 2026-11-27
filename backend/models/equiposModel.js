const pool = require('../utils/database');

const equiposModel = {
    getAll: async () => {
        const query = `
            SELECT e.*, cc.nombre as centro_costo_nombre 
            FROM equipos e 
            LEFT JOIN centros_costo cc ON e.centro_costo_id = cc.id
            ORDER BY e.id DESC
        `;
        const result = await pool.query(query);
        return result.rows;
    },
    
    getById: async (id) => {
        const query = `
            SELECT e.*, cc.nombre as centro_costo_nombre 
            FROM equipos e 
            LEFT JOIN centros_costo cc ON e.centro_costo_id = cc.id
            WHERE e.id = $1
        `;
        const result = await pool.query(query, [id]);
        return result.rows[0];
    },
    
    create: async (data) => {
        const { tipo, marca, modelo, placa, numero_serie, ano_fabricacion, centro_costo_id } = data;
        const query = `
            INSERT INTO equipos (tipo, marca, modelo, placa, numero_serie, ano_fabricacion, centro_costo_id) 
            VALUES ($1, $2, $3, $4, $5, $6, $7) 
            RETURNING *
        `;
        const result = await pool.query(query, [tipo, marca, modelo, placa, numero_serie, ano_fabricacion, centro_costo_id]);
        return result.rows[0];
    },
    
    update: async (id, data) => {
        const { tipo, marca, modelo, placa, numero_serie, ano_fabricacion, estado, centro_costo_id } = data;
        const query = `
            UPDATE equipos 
            SET tipo = $1, marca = $2, modelo = $3, placa = $4, 
                numero_serie = $5, ano_fabricacion = $6, estado = $7, centro_costo_id = $8
            WHERE id = $9
            RETURNING *
        `;
        const result = await pool.query(query, [tipo, marca, modelo, placa, numero_serie, ano_fabricacion, estado, centro_costo_id, id]);
        return result.rows[0];
    },
    
    delete: async (id) => {
        const query = 'DELETE FROM equipos WHERE id = $1 RETURNING *';
        const result = await pool.query(query, [id]);
        return result.rows[0];
    }
};

module.exports = equiposModel;
