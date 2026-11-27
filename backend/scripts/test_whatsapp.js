require('dotenv').config();
const twilio = require('twilio');

const client = twilio(
    process.env.TWILIO_ACCOUNT_SID,
    process.env.TWILIO_AUTH_TOKEN
);

const numero = process.env.WHATSAPP_NUMBERS.split(',')[0];

console.log('📱 Enviando mensaje de prueba SIMPLE desde script...');
console.log('  Account SID:', process.env.TWILIO_ACCOUNT_SID);
console.log('  Número destino:', numero);

client.messages.create({
    body: '🧪 Mensaje de prueba desde el script de Areconsa. Si ves esto, funciona.',
    from: 'whatsapp:+14155238886',
    to: `whatsapp:${numero}`
})
.then(message => {
    console.log('✅ Mensaje enviado. SID:', message.sid);
    console.log('   Estado:', message.status);
})
.catch(err => {
    console.error('❌ Error:', err.message);
    console.error('   Código:', err.code);
    console.error('   Detalle:', err.moreInfo);
});
