const express = require('express');
const router = express.Router();
const { authMiddleware, checkRole, ROLES } = require('../middleware/auth');
const equiposController = require('../controllers/equiposController');

// Todas las rutas requieren autenticación
router.use(authMiddleware);

// GET - Todos pueden ver equipos
router.get('/', equiposController.getAll);
router.get('/:id', equiposController.getById);

// POST - Solo SUPERUSUARIO y ADMINISTRADOR pueden crear
router.post('/', checkRole([ROLES.SUPERUSUARIO, ROLES.ADMINISTRADOR]), equiposController.create);

// PUT - Solo SUPERUSUARIO y ADMINISTRADOR pueden editar
router.put('/:id', checkRole([ROLES.SUPERUSUARIO, ROLES.ADMINISTRADOR]), equiposController.update);

// DELETE - Solo SUPERUSUARIO puede eliminar
router.delete('/:id', checkRole([ROLES.SUPERUSUARIO]), equiposController.delete);

module.exports = router;
