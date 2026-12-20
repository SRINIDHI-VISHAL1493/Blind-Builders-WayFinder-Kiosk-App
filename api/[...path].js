const { handle } = require('../lib/wayfinder-server');

module.exports = async function wayfinderApi(request, response) {
  try {
    await handle(request, response);
  } catch (error) {
    console.error('Wayfinder API handler failed:', error?.message || 'unknown error');
    if (!response.headersSent) response.writeHead(500, { 'Content-Type': 'application/json; charset=utf-8' });
    if (!response.writableEnded) response.end(JSON.stringify({ error: 'Something went wrong.' }));
  }
};
