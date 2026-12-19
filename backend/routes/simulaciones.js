const express = require('express');
const { crearSimulacionController } = require('../controllers/simulacionesController');

module.exports = (pool) => {
    const router = express.Router();
    const controller = crearSimulacionController(pool);

    router.post('/calcular', controller.calcular);
    router.get('/historial', controller.listar);
    router.post('/experiencia', controller.registrarExperiencia);
    router.get('/experiencias', controller.listarExperiencias);

    return router;
};
