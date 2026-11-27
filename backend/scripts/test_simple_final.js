require('dotenv').config();
const twilio = require('twilio');

const client = twilio(
    process.env.TWILIO_ACCOUNT_SID,
    process.env.TWILIO_AUTH_TOKEN
);

const numero = process.env.WHATSAPP_NUMBERS.split(',')[0];

console.log('📱 Enviando mensaje ULTRA SIMPLE a:', numero);

client.messages.create({
    body: 'Hola, este es un mensaje de prueba de Areconsa.',
    from: 'whatsapp:+14155238886',
    to: 'whatsapp:' + numero
})
.then(m => {
    console.log('✅ Enviado. SID:', m.sid);
    console.log('   Estado:', m.status);
})
.catch(e => {
    console.error('❌ Error:', e.message);
    console.error('   Código:', e.code);
});
