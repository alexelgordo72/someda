/**
 * Utilidad para envío de WhatsApp usando Twilio Sandbox
 * El Sandbox es GRATUITO para pruebas
 */
const twilio = require('twilio');

// Inicializar cliente Twilio
const client = twilio(
    process.env.TWILIO_ACCOUNT_SID,
    process.env.TWILIO_AUTH_TOKEN
);

/**
 * Envía un mensaje de WhatsApp
 * @param {string} to - Número de teléfono con código de país (ej: +573001234567)
 * @param {string} message - Mensaje a enviar
 */
async function sendWhatsApp(to, message) {
    try {
        // El número FROM es el del Sandbox de Twilio
        const from = process.env.TWILIO_WHATSAPP_FROM || 'whatsapp:+14155238886';
        
        // Asegurar que el número tiene el formato correcto
        const toFormatted = to.startsWith('+') ? to : `+${to}`;
        
        const result = await client.messages.create({
            body: message,
            from: `whatsapp:${from}`,
            to: `whatsapp:${toFormatted}`
        });
        
        console.log('✅ WhatsApp enviado:', result.sid);
        return result;
    } catch (error) {
        console.error('❌ Error al enviar WhatsApp:', error.message);
        throw error;
    }
}

/**
 * Envía WhatsApp a múltiples destinatarios
 */
async function sendWhatsAppToMultiple(numbers, message) {
    const results = [];
    for (const number of numbers) {
        try {
            const result = await sendWhatsApp(number.trim(), message);
            results.push({ number, success: true, result });
        } catch (error) {
            results.push({ number, success: false, error: error.message });
        }
    }
    return results;
}

module.exports = { sendWhatsApp, sendWhatsAppToMultiple };
