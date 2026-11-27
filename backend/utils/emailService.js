const nodemailer = require('nodemailer');

// Configuración del transporter (usar credenciales reales en producción)
// Para pruebas, se puede usar ethereal.email o un servidor SMTP de prueba
const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST || 'smtp.gmail.com',
    port: parseInt(process.env.SMTP_PORT) || 587,
    secure: false,
    auth: {
        user: process.env.SMTP_USER || 'alertas@areconsa.com',
        pass: process.env.SMTP_PASS || 'Gonda0216*'
    }
});

// Enviar correo de alerta
const sendAlert = async (to, subject, message, tipo = 'ALERTA') => {
    try {
        const info = await transporter.sendMail({
            from: '"Areconsa System" <alertas@areconsa.com>',
            to: to,
            subject: `⚠️ ${subject} - Areconsa`,
            html: `
                <!DOCTYPE html>
                <html>
                <head>
                    <style>
                        body { font-family: Arial, sans-serif; }
                        .container { max-width: 600px; margin: 0 auto; }
                        .header { background-color: #003366; color: white; padding: 20px; text-align: center; }
                        .content { padding: 20px; border: 1px solid #ddd; background-color: #f9f9f9; }
                        .footer { background-color: #f0f0f0; padding: 10px; text-align: center; font-size: 12px; color: #666; }
                        .alert-danger { background-color: #f8d7da; border-left: 4px solid #dc3545; padding: 10px; margin: 10px 0; }
                        .alert-warning { background-color: #fff3cd; border-left: 4px solid #ffc107; padding: 10px; margin: 10px 0; }
                        .button { background-color: #003366; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px; }
                    </style>
                </head>
                <body>
                    <div class="container">
                        <div class="header">
                            <h1>🚜 Areconsa</h1>
                            <p>Sistema de Gestión de Maquinaria Pesada</p>
                        </div>
                        <div class="content">
                            <h2>${subject}</h2>
                            <div class="${tipo === 'URGENTE' ? 'alert-danger' : 'alert-warning'}">
                                ${message}
                            </div>
                            <p style="margin-top: 20px;">
                                <a href="http://10.147.20.1:8081/dashboard.html" class="button" style="color: white;">Ir al Dashboard</a>
                            </p>
                        </div>
                        <div class="footer">
                            <p>Este es un mensaje automático del sistema Areconsa.</p>
                            <p>Por favor no responda a este correo.</p>
                        </div>
                    </div>
                </body>
                </html>
            `
        });
        console.log(`📧 Correo enviado a ${to}: ${info.messageId}`);
        return true;
    } catch (error) {
        console.error('❌ Error enviando correo:', error);
        return false;
    }
};

// Enviar alerta de documento por vencer
const sendDocumentAlert = async (documento, entidad, fechaVencimiento, dias, destinatarios = []) => {
    const subject = `Documento por vencer: ${documento}`;
    const tipo = dias <= 7 ? 'URGENTE' : 'ALERTA';
    const message = `
        <p>El documento <strong>${documento}</strong> del ${entidad} <strong>vence en ${dias} días</strong> (${new Date(fechaVencimiento).toLocaleDateString()}).</p>
        <p>Por favor revise y actualice la documentación correspondiente en el sistema.</p>
    `;
    
    // Si no se especifican destinatarios, enviar al admin
    const toList = destinatarios.length > 0 ? destinatarios : ['admin@areconsa.com'];
    
    let success = true;
    for (const to of toList) {
        const result = await sendAlert(to, subject, message, tipo);
        if (!result) success = false;
    }
    return success;
};

// Enviar reporte diario de vencimientos
const sendDailyReport = async (alertas) => {
    if (alertas.length === 0) return;
    
    let message = '<h3>Documentos por vencer en los próximos 30 días:</h3><ul>';
    for (const alerta of alertas) {
        message += `<li><strong>${alerta.documento}</strong> - ${alerta.entidad} - Vence en ${alerta.dias} días (${new Date(alerta.fecha).toLocaleDateString()})</li>`;
    }
    message += '</ul>';
    
    return await sendAlert('admin@areconsa.com', 'Reporte Diario de Vencimientos', message);
};

module.exports = { sendAlert, sendDocumentAlert, sendDailyReport };
