'use strict';

require('dotenv').config();

/**
 * HTTP server entry point.
 *
 * Imports the configured Express app and starts the HTTP listener.
 * This file is intentionally kept minimal — all middleware and routing
 * lives in app.js so tests can import the app without binding a port.
 *
 * Requirements: 10.3
 */

const app = require('./app');
const env = require('./config/env');

const server = app.listen(env.PORT, () => {
  console.log(`ShieldAI backend listening on port ${env.PORT}`);
});

// ---------------------------------------------------------------------------
// Graceful handling of unhandled promise rejections.
// Logs the error and performs a clean shutdown so the process doesn't linger
// in an undefined state.
// ---------------------------------------------------------------------------
process.on('unhandledRejection', (reason) => {
  console.error('Unhandled rejection:', reason);
  server.close(() => {
    process.exit(1);
  });
});