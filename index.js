const {Client, LocalAuth} = require('whatsapp-web.js');
const qrcode = require('qrcode-terminal');

const client = new Client({
    authStrategy: new LocalAuth(),
    puppeteer: {headless: true}
})

client.on('qr', qr => {console.log('QR RECEIVED', qrcode.generate(qr, {small: true}));});
client.on('authenticated', () => {console.log('AUTHENTICATED');});
client.on('auth_failure', msg => {console.error('AUTHENTICATION FAILURE', msg);});
client.on('ready', () => {console.log('READY');});

client.initialize();