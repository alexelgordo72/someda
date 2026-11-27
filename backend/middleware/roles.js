const roleMiddleware = (allowedRoles) => {
    return (req, res, next) => {
        if (!allowedRoles.includes(req.user.perfil)) {
            return res.status(403).json({ 
                error: 'Acceso denegado. Se requiere rol: ' + allowedRoles.join(' o ') 
            });
        }
        next();
    };
};

module.exports = roleMiddleware;
