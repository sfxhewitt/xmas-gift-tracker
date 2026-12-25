// Local MQTT-over-WebSocket relay for testing: ws://127.0.0.1:9001
const aedes = require('aedes')();
const http = require('http');
const ws = require('websocket-stream');
const server = http.createServer();
ws.createServer({ server }, aedes.handle);
server.listen(9001, '127.0.0.1', () => console.log('broker ws://127.0.0.1:9001'));
