require('dotenv').config();
const twilio = require('twilio');

console.log('📋 Credenciales:');
console.log('  Account SID:', process.env.TWILIO_ACCOUNT_SID ? process.env.TWILIO_ACCOUNT_SID.substring(0, 10) + '...' : 'NO DEFINIDO');
console.log('  Auth Token:', process.env.TWILIO_AUTH_TOKEN ? '***' : 'NO DEFINIDO');
console.log('  WhatsApp From:', process.env.TWILIO_WHATSAPP_FROM || 'NO DEFINIDO');
console.log('  WhatsApp Numbers:', process.env.WHATSAPP_NUMBERS || 'NO DEFINIDO');
console.log('');

if (!process.env.TWILIO_ACCOUNT_SID || !process.env.TWILIO_AUTH_TOKEN) {
    console.error('❌ ERROR: Faltan credenciales de Twilio en .env');
    process.exit(1);
}

const client = twilio(
    process.env.TWILIO_ACCOUNT_SID,
    process.env.TWILIO_AUTH_TOKEN
);

const numero = process.env.WHATSAPP_NUMBERS ? process.env.WHATSAPP_NUMBERS.split(',')[0] : null;

if (!numero) {
    console.error('❌ ERROR: No hay número configurado en WHATSAPP_NUMBERS');
    process.exit(1);
}

console.log('📱 Enviando mensaje a:', numero);
console.log('');

client.messages.create({
    body: '🧪 Mensaje de prueba directo desde Areconsa. Hora: ' + new Date().toLocaleString(),
    from: 'whatsapp:' + process.env.TWILIO_WHATSAPP_FROM,
    to: 'whatsapp:' + numero
})
.then(message => {
    console.log('✅ Mensaje enviado correctamente');
    console.log('   SID:', message.sid);
    console.log('   Estado:', message.status);
    console.log('   Fecha:', message.dateSent);
})
.catch(err => {
    console.error('❌ ERROR al enviar mensaje:');
    console.error('   Mensaje:', err.message);
    console.error('   Código:', err.code);
    console.error('   Más info:', err.moreInfo);
});
