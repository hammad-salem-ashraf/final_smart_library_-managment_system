const express = require('express');
const pool = require('../config/database');
const router = express.Router();

router.get('/health', async (_req, res) => {
  try { await pool.query('SELECT 1'); res.json({ status: 'ok', database: 'connected' }); }
  catch (error) { res.status(503).json({ status: 'degraded', database: 'unavailable', error: error.code }); }
});

module.exports = router;
