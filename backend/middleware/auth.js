const jwt = require('jsonwebtoken');

// SECRETO FIJO
const JWT_SECRET = 'areconsa_super_secret_key_2025_Gonda0216';

const authMiddleware = (req, res, next) => {
    const token = req.headers['authorization']?.split(' ')[1];
    
    if (!token) {
        return res.status(401).json({ error: 'Token de autenticación requerido' });
    }
    
    try {
        const decoded = jwt.verify(token, JWT_SECRET);
        req.user = decoded;
        next();
    } catch (err) {
        console.error('Error de token:', err.message);
        return res.status(401).json({ error: 'Token inválido o expirado' });
    }
};

const checkRole = (allowedRoles) => {
    return (req, res, next) => {
        if (!req.user) {
            return res.status(401).json({ error: 'No autenticado' });
        }
        if (!allowedRoles.includes(req.user.perfil)) {
            return res.status(403).json({ 
                error: 'Acceso denegado. Se requiere rol: ' + allowedRoles.join(' o ')
            });
        }
        next();
    };
};

const ROLES = {
    SUPERUSUARIO: 'SUPERUSUARIO',
    ADMINISTRADOR: 'ADMINISTRADOR',
    OPERARIO: 'OPERARIO'
};

module.exports = { authMiddleware, checkRole, ROLES };
