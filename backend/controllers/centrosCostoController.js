const centrosCostoModel = require('../models/centrosCostoModel');
const { logISO } = require('../utils/logger');
const pool = require('../utils/database');

const centrosCostoController = {
    getAll: async (req, res) => {
        try {
            const centros = await centrosCostoModel.getAll();
            res.json(centros);
        } catch (error) {
            console.error('Error al obtener centros de costo:', error);
            res.status(500).json({ error: 'Error al obtener centros de costo' });
        }
    },
    
    getById: async (req, res) => {
        const { id } = req.params;
        try {
            const query = 'SELECT * FROM centros_costo WHERE id = $1 AND activo = true';
            const result = await pool.query(query, [id]);
            if (result.rows.length === 0) {
                return res.status(404).json({ error: 'Centro de costo no encontrado' });
            }
            res.json(result.rows[0]);
        } catch (error) {
            console.error('Error al obtener centro de costo:', error);
            res.status(500).json({ error: 'Error al obtener centro de costo' });
        }
    },
    
    create: async (req, res) => {
        try {
            const centro = await centrosCostoModel.create(req.body);
            await logISO(req.user.id, 'CREAR_CENTRO_COSTO', 'centros_costo', centro.id);
            res.status(201).json(centro);
        } catch (error) {
            console.error('Error al crear centro de costo:', error);
            res.status(500).json({ error: 'Error al crear centro de costo' });
        }
    },
    
    update: async (req, res) => {
        const { id } = req.params;
        try {
            const centro = await centrosCostoModel.update(id, req.body);
            if (!centro) return res.status(404).json({ error: 'Centro de costo no encontrado' });
            await logISO(req.user.id, 'ACTUALIZAR_CENTRO_COSTO', 'centros_costo', id);
            res.json(centro);
        } catch (error) {
            console.error('Error al actualizar centro de costo:', error);
            res.status(500).json({ error: 'Error al actualizar centro de costo' });
        }
    },
    
    delete: async (req, res) => {
        const { id } = req.params;
        try {
            const centro = await centrosCostoModel.delete(id);
            if (!centro) return res.status(404).json({ error: 'Centro de costo no encontrado' });
            await logISO(req.user.id, 'ELIMINAR_CENTRO_COSTO', 'centros_costo', id);
            res.json({ message: 'Centro de costo eliminado correctamente' });
        } catch (error) {
            console.error('Error al eliminar centro de costo:', error);
            res.status(500).json({ error: 'Error al eliminar centro de costo' });
        }
    }
};

module.exports = centrosCostoController;
