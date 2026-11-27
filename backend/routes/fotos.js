const express = require('express');
const router = express.Router();
const { authMiddleware } = require('../middleware/auth');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const pool = require('../utils/database');

router.use(authMiddleware);

// Configurar multer para subida de fotos
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        const dir = 'uploads/fotos_mantenimiento';
        if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
        cb(null, dir);
    },
    filename: (req, file, cb) => {
        const unique = Date.now() + '-' + Math.round(Math.random() * 1E9);
        cb(null, unique + path.extname(file.originalname));
    }
});

const upload = multer({ 
    storage: storage, 
    limits: { fileSize: 5 * 1024 * 1024 }, // 5MB
    fileFilter: (req, file, cb) => {
        const allowedTypes = /jpeg|jpg|png|gif/;
        const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
        const mimetype = allowedTypes.test(file.mimetype);
        if (mimetype && extname) return cb(null, true);
        cb(new Error('Solo se permiten imágenes (JPEG, PNG, GIF)'));
    }
});

// POST - Subir foto para una actividad
router.post('/actividad/:actividadId', upload.single('foto'), async (req, res) => {
    const { actividadId } = req.params;
    const { descripcion } = req.body;
    const foto_url = `/uploads/fotos_mantenimiento/${req.file.filename}`;
    
    try {
        // Obtener mantenimiento_id de la actividad
        const actividad = await pool.query(
            'SELECT mantenimiento_id FROM mantenimiento_actividades WHERE id = $1',
            [actividadId]
        );
        
        if (actividad.rows.length === 0) {
            return res.status(404).json({ error: 'Actividad no encontrada' });
        }
        
        const result = await pool.query(
            `INSERT INTO fotos_mantenimiento (mantenimiento_id, actividad_id, foto_url, descripcion)
             VALUES ($1, $2, $3, $4) RETURNING *`,
            [actividad.rows[0].mantenimiento_id, actividadId, foto_url, descripcion || null]
        );
        
        res.status(201).json(result.rows[0]);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// GET - Obtener fotos de una actividad
router.get('/actividad/:actividadId', async (req, res) => {
    const { actividadId } = req.params;
    try {
        const result = await pool.query(
            'SELECT * FROM fotos_mantenimiento WHERE actividad_id = $1 ORDER BY created_at DESC',
            [actividadId]
        );
        res.json(result.rows);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// DELETE - Eliminar foto
router.delete('/:fotoId', async (req, res) => {
    const { fotoId } = req.params;
    try {
        const result = await pool.query('DELETE FROM fotos_mantenimiento WHERE id = $1 RETURNING *', [fotoId]);
        if (result.rows.length === 0) return res.status(404).json({ error: 'Foto no encontrada' });
        res.json({ message: 'Foto eliminada correctamente' });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

module.exports = router;
