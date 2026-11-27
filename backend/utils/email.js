/**
 * Utilidad para envío de correos electrónicos
 * Usa nodemailer con Gmail (gratuito)
 */
const nodemailer = require('nodemailer');

// Configurar transporte de correo
const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST || 'smtp.gmail.com',
    port: parseInt(process.env.SMTP_PORT) || 587,
    secure: false,
    auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS
    }
});

/**
 * Envía un correo electrónico
 * @param {string} to - Correo del destinatario
 * @param {string} subject - Asunto del correo
 * @param {string} html - Contenido HTML del correo
 */
async function sendEmail(to, subject, html) {
    try {
        const result = await transporter.sendMail({
            from: process.env.SMTP_USER,
            to: to,
            subject: subject,
            html: html
        });
        console.log('✅ Correo enviado:', result.messageId);
        return result;
    } catch (error) {
        console.error('❌ Error al enviar correo:', error.message);
        throw error;
    }
}

/**
 * Envía correo a múltiples destinatarios
 * @param {string[]} emails - Lista de correos
 * @param {string} subject - Asunto
 * @param {string} html - Contenido
 */
async function sendEmailToMultiple(emails, subject, html) {
    const results = [];
    for (const email of emails) {
        try {
            const result = await sendEmail(email.trim(), subject, html);
            results.push({ email, success: true, result });
        } catch (error) {
            results.push({ email, success: false, error: error.message });
        }
    }
    return results;
}

module.exports = { sendEmail, sendEmailToMultiple };
