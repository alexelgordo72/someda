const express = require('express');
const path = require('path');
const app = express();
const PORT = 8081;

app.use(express.static('/home/almofa/mantex-system/frontend'));

app.get('/', (req, res) => {
    res.redirect('/mantex/login.html');
});

app.listen(PORT, '0.0.0.0', () => {
    console.log(`Frontend Mantex - Someda corriendo en puerto ${PORT}`);
});
