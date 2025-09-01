const qrcode = require('qrcode-terminal');
const {Client, LocalAuth} = require('whatsapp-web.js');
const express = require('express');
const http = require('http');
const { Server } = require('socket.io')

const client = new Client({
    authStrategy: new LocalAuth(),
    puppeteer: {headless: true, args: ['--no-sandbox', '--disable-setuid-sandbox' ]}
})

let lastQr = null;
let conected = false;

const delay = ms => new Promise(resolve => setTimeout(resolve, ms));
const useStates = {}

// Express setup with Websockets
const app = express();
const server = http.createServer(app);
const io = new Server(server);

app.get('/', (req, res) => {
    res.sendFile(__dirname + '/public/index.html');
})

io.on('connection', (socket) => {
    console.log('New client connected');
    if (lastQr && !conected) {
        socket.emit('qr', lastQr);
    }

    // Emit current status
    socket.emit('status', conected ? 'ready': 'waiting');

    socket.on('getStatus', () => {
        socket.emit('status', conected ? 'ready': 'waiting');
    })
})

// QR Code event
client.on('qr', (qr) => {
    console.log('QR RECEIVED. Scan to connect');
    qrcode.generate(qr, {small: true});
    lastQr = qr;
    conected = false;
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

// Disconnected event
client.on('disconnected', (reason) => {
    console.warn('Client Disconnected', reason);
    conected = false;
    io.emit('status', 'waiting');
})

server.listen(3000, () => {
    console.log('Server is running on port 3000');
});

// clean up states older than 10 minutes
setInterval(() => {
    const now = Date.now();
    for ( const number in useStates) {
        if(now - useStates[number] > 10 * 60 * 1000) {
            delete useStates[number];
            console.log('Deleted state for', number);
        }
    }
} , 5 * 60 * 1000);

// Whatsapp events
client.on('qr', (qr) => {
    console.log('QR Received, scan to conect');
    qrcode.generate(qr, {small: true});
    lastQr = qr;
    io.emit('qr', qr); // send qr to frontend
})

client.on('loading_screen', (percent, message) => {
    console.log(`LOADING SCREEN ${percent}% | ${message}`);
})

client.on('authenticated', () => {console.log('AUTHENTICATED')})
client.on('auth_failure', (m) => {console.error('AUTHENTICATION FAILURE', m)})
client.on('disconected', (reason) => {console.warn('Client was logged out', reason)})

client.on('ready', async () => {
    console.log('Client is ready!');
})

client.initialize().catch(err => {
    console.error('Error initializing client:', err);
});