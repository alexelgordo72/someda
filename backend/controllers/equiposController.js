const equiposModel = require('../models/equiposModel');
const { logISO } = require('../utils/logger');

const equiposController = {
    getAll: async (req, res) => {
        try {
            const equipos = await equiposModel.getAll();
            res.json(equipos);
        } catch (error) {
            console.error('Error al obtener equipos:', error);
            res.status(500).json({ error: 'Error al obtener equipos' });
        }
    },
    
    getById: async (req, res) => {
        const { id } = req.params;
        try {
            const equipo = await equiposModel.getById(id);
            if (!equipo) return res.status(404).json({ error: 'Equipo no encontrado' });
            res.json(equipo);
        } catch (error) {
            console.error('Error al obtener equipo:', error);
            res.status(500).json({ error: 'Error al obtener equipo' });
        }
    },
    
    create: async (req, res) => {
        try {
            const equipo = await equiposModel.create(req.body);
            await logISO(req.user.id, 'CREAR_EQUIPO', 'equipos', equipo.id);
            res.status(201).json(equipo);
        } catch (error) {
            console.error('Error al crear equipo:', error);
            res.status(500).json({ error: 'Error al crear equipo' });
        }
    },
    
    update: async (req, res) => {
        const { id } = req.params;
        try {
            const equipo = await equiposModel.update(id, req.body);
            if (!equipo) return res.status(404).json({ error: 'Equipo no encontrado' });
            await logISO(req.user.id, 'ACTUALIZAR_EQUIPO', 'equipos', id);
            res.json(equipo);
        } catch (error) {
            console.error('Error al actualizar equipo:', error);
            res.status(500).json({ error: 'Error al actualizar equipo' });
        }
    },
    
    delete: async (req, res) => {
        const { id } = req.params;
        try {
            const equipo = await equiposModel.delete(id);
            if (!equipo) return res.status(404).json({ error: 'Equipo no encontrado' });
            await logISO(req.user.id, 'ELIMINAR_EQUIPO', 'equipos', id);
            res.json({ message: 'Equipo eliminado correctamente' });
        } catch (error) {
            console.error('Error al eliminar equipo:', error);
            res.status(500).json({ error: 'Error al eliminar equipo' });
        }
    }
};

module.exports = equiposController;
