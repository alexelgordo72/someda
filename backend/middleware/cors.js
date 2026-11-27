const cors = require('cors');

const allowedOrigins = [
    'http://localhost:8082',
    'http://localhost:8081',
    'http://10.0.0.10:8082',
    'http://10.0.0.10:8081',
    'http://192.168.191.1:8082',
    'http://192.168.191.1:8081',
    'https://10.0.0.10:8082',
    'https://10.0.0.10:8081',
    'https://192.168.191.1:8082',
    'https://192.168.191.1:8081'
];

const corsOptions = {
    origin: function (origin, callback) {
        // Permitir solicitudes sin header de origen (Postman, curl, backend a backend)
        if (!origin) return callback(null, true);
        
        if (allowedOrigins.indexOf(origin) !== -1 || process.env.NODE_ENV !== 'production') {
            callback(null, true);
        } else {
            callback(new Error('Bloqueado por política CORS'));
        }
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With', 'Accept'],
    optionsSuccessStatus: 200 // Responde HTTP 200 a peticiones OPTIONS antiguas/legacy
};

module.exports = cors(corsOptions);
