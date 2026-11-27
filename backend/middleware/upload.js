const multer = require('multer');
const path = require('path');
const fs = require('fs');

const createUploadMiddleware = (carpeta) => {
    const storage = multer.diskStorage({
        destination: (req, file, cb) => {
            const dir = `uploads/${carpeta}`;
            if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
            cb(null, dir);
        },
        filename: (req, file, cb) => {
            const unique = Date.now() + '-' + Math.round(Math.random() * 1E9);
            cb(null, unique + path.extname(file.originalname));
        }
    });
    
    const fileFilter = (req, file, cb) => {
        const allowedTypes = /pdf|jpg|jpeg|png|doc|docx|xls|xlsx/;
        const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
        const mimetype = allowedTypes.test(file.mimetype);
        
        if (mimetype && extname) {
            cb(null, true);
        } else {
            cb(new Error('Solo se permiten documentos PDF, imágenes y archivos de Office'));
        }
    };
    
    return multer({ 
        storage: storage, 
        limits: { fileSize: 10 * 1024 * 1024 },
        fileFilter: fileFilter
    });
};

module.exports = createUploadMiddleware;
