const {Client, LocalAuth} = require('whatsapp-web.js');
const qrcode = require('qrcode-terminal');
const express = require('express');
const http = require('http');
const { Server } = require('socket.io')

const client = new Client({
    authStrategy: new LocalAuth(),
    puppeteer: {headless: true, args: ['--no-sandbox', '--disable-setuid-sandbox' ]}
})

const delay = ms => new Promise(resolve => setTimeout(resolve, ms));
const useStates = {}

// Express setup
const app = express();
const server = http.createServer(app);
const io = new Server(server);

app.get('/', (req, res) => {
    res.sendFile(__dirname + '/public/index.html');
})


let conected = false;

io.on('connection', socket => {
    console.log('New client connected');
    socket.emit('status', conected ? 'ready': 'waiting');
    socket.on('getStatus', () => {
        socket.emit('satus', conected ? 'ready': 'waiting');
    })
})

// QR Code event
client.on('qr', qr => {
    console.log('QR RECEIVED', qr);
    qrcode.generate(qr, {small: true});
    io.emit('qr', qr);
    io.emit('status', 'waiting');
})

// Ready event
client.on('ready', () => {
    console.log('Client is ready!');
    conected = true;
    io.emit('status', 'ready');
})

// Authenticated event
client.on('authenticated', () => {
    console.log('AUTHENTICATED');
    conected = true;
    io.emit('status', 'ready');
})

// Auth failure event
client.on('auth_failure', msg => {
    console.error('AUTHENTICATION FAILURE', msg);
    conected = false;
    io.emit('status', 'error');
})

// Disconnected event
client.on('disconnected', async () => {
    console.log('Client was logged out');
    conected = false;
    io.emit('status', 'disconnected');
    await delay(2000);
    client.initialize();
});

server.listen(3000, () => {
    console.log('Server is running on port 3000');
});

client.on('qr', qr => {console.log('QR RECEIVED', qrcode.generate(qr, {small: true}));});
client.on('authenticated', () => {console.log('AUTHENTICATED');});
client.on('auth_failure', msg => {console.error('AUTHENTICATION FAILURE', msg);});
client.on('ready', () => {console.log('CONECCTED');});

client.initialize();