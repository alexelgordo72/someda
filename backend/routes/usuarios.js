const express = require('express');
const router = express.Router();
const bcrypt = require('bcrypt');
const { authMiddleware, checkRole, ROLES } = require('../middleware/auth');
const pool = require('../utils/database');
const { logISO } = require('../utils/logger');

// Todas las rutas requieren autenticación
router.use(authMiddleware);

// GET - Obtener todos los usuarios (solo SUPERUSUARIO y ADMINISTRADOR)
router.get('/', checkRole([ROLES.SUPERUSUARIO, ROLES.ADMINISTRADOR]), async (req, res) => {
    try {
        const result = await pool.query(`
            SELECT id, email, perfil, nombres, apellidos, telefono, activo, 
                   ultimo_acceso, created_at, intentos_fallidos
            FROM usuarios 
            ORDER BY created_at DESC
        `);
        res.json(result.rows);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// GET - Obtener usuario por ID
router.get('/:id', checkRole([ROLES.SUPERUSUARIO, ROLES.ADMINISTRADOR]), async (req, res) => {
    try {
        const result = await pool.query(`
            SELECT id, email, perfil, nombres, apellidos, telefono, activo
            FROM usuarios WHERE id = $1
        `, [req.params.id]);
        if (result.rows.length === 0) return res.status(404).json({ error: 'Usuario no encontrado' });
        res.json(result.rows[0]);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// POST - Crear usuario (solo SUPERUSUARIO y ADMINISTRADOR)
router.post('/', checkRole([ROLES.SUPERUSUARIO, ROLES.ADMINISTRADOR]), async (req, res) => {
    const { email, password, perfil, nombres, apellidos, telefono } = req.body;
    
    // Validar que el perfil sea válido
    if (![ROLES.SUPERUSUARIO, ROLES.ADMINISTRADOR, ROLES.OPERARIO].includes(perfil)) {
        return res.status(400).json({ error: 'Perfil inválido' });
    }
    
    // Solo SUPERUSUARIO puede crear otro SUPERUSUARIO
    if (perfil === ROLES.SUPERUSUARIO && req.user.perfil !== ROLES.SUPERUSUARIO) {
        return res.status(403).json({ error: 'No tiene permisos para crear un SUPERUSUARIO' });
    }
    
    try {
        // Verificar si el email ya existe
        const existing = await pool.query('SELECT id FROM usuarios WHERE email = $1', [email]);
        if (existing.rows.length > 0) {
            return res.status(400).json({ error: 'El email ya está registrado' });
        }
        
        // Hash de la contraseña
        const saltRounds = 10;
        const passwordHash = await bcrypt.hash(password, saltRounds);
        
        const result = await pool.query(
            `INSERT INTO usuarios (email, password_hash, perfil, nombres, apellidos, telefono, activo)
             VALUES ($1, $2, $3, $4, $5, $6, true) RETURNING id, email, perfil, nombres, apellidos`,
            [email, passwordHash, perfil, nombres, apellidos, telefono]
        );
        
        await logISO(req.user.id, 'CREAR_USUARIO', 'usuarios', result.rows[0].id);
        res.status(201).json({ message: 'Usuario creado exitosamente', usuario: result.rows[0] });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// PUT - Actualizar usuario
router.put('/:id', checkRole([ROLES.SUPERUSUARIO, ROLES.ADMINISTRADOR]), async (req, res) => {
    const { email, perfil, nombres, apellidos, telefono, activo, password } = req.body;
    const usuarioId = req.params.id;
    
    // No permitir que un ADMINISTRADOR modifique a un SUPERUSUARIO
    if (req.user.perfil !== ROLES.SUPERUSUARIO) {
        const targetUser = await pool.query('SELECT perfil FROM usuarios WHERE id = $1', [usuarioId]);
        if (targetUser.rows[0]?.perfil === ROLES.SUPERUSUARIO) {
            return res.status(403).json({ error: 'No tiene permisos para modificar un SUPERUSUARIO' });
        }
    }
    
    try {
        let query = `UPDATE usuarios SET email = $1, perfil = $2, nombres = $3, apellidos = $4, telefono = $5, activo = $6`;
        let params = [email, perfil, nombres, apellidos, telefono, activo];
        
        if (password && password.trim() !== '') {
            const saltRounds = 10;
            const passwordHash = await bcrypt.hash(password, saltRounds);
            query += `, password_hash = $7`;
            params.push(passwordHash);
            query += ` WHERE id = $${params.length + 1}`;
            params.push(usuarioId);
        } else {
            query += ` WHERE id = $${params.length + 1}`;
            params.push(usuarioId);
        }
        
        const result = await pool.query(query + ` RETURNING id, email, perfil, nombres, apellidos, activo`, params);
        
        if (result.rows.length === 0) return res.status(404).json({ error: 'Usuario no encontrado' });
        
        await logISO(req.user.id, 'ACTUALIZAR_USUARIO', 'usuarios', usuarioId);
        res.json({ message: 'Usuario actualizado exitosamente', usuario: result.rows[0] });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// DELETE - Eliminar usuario (solo SUPERUSUARIO)
router.delete('/:id', checkRole([ROLES.SUPERUSUARIO]), async (req, res) => {
    const usuarioId = req.params.id;
    
    // No permitir eliminar a sí mismo
    if (parseInt(usuarioId) === req.user.id) {
        return res.status(400).json({ error: 'No puede eliminar su propio usuario' });
    }
    
    try {
        const result = await pool.query('DELETE FROM usuarios WHERE id = $1 RETURNING id', [usuarioId]);
        if (result.rows.length === 0) return res.status(404).json({ error: 'Usuario no encontrado' });
        
        await logISO(req.user.id, 'ELIMINAR_USUARIO', 'usuarios', usuarioId);
        res.json({ message: 'Usuario eliminado exitosamente' });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// POST - Resetear contraseña (solo SUPERUSUARIO)
router.post('/:id/reset-password', checkRole([ROLES.SUPERUSUARIO]), async (req, res) => {
    const { newPassword } = req.body;
    const usuarioId = req.params.id;
    
    if (!newPassword || newPassword.length < 6) {
        return res.status(400).json({ error: 'La contraseña debe tener al menos 6 caracteres' });
    }
    
    try {
        const saltRounds = 10;
        const passwordHash = await bcrypt.hash(newPassword, saltRounds);
        
        await pool.query('UPDATE usuarios SET password_hash = $1, intentos_fallidos = 0 WHERE id = $2', [passwordHash, usuarioId]);
        
        await logISO(req.user.id, 'RESET_PASSWORD_USUARIO', 'usuarios', usuarioId);
        res.json({ message: 'Contraseña restablecida exitosamente' });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

module.exports = router;
