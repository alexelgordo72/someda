const express = require('express');
const router = express.Router();
const { authMiddleware } = require('../middleware/auth');
const pool = require('../utils/database');

router.use(authMiddleware);

router.get('/', async (req, res) => {
    try {
        const result = await pool.query('SELECT * FROM reportes WHERE activo = true ORDER BY id');
        res.json(result.rows);
    } catch (error) {
        res.json([]);
    }
});

module.exports = router;
