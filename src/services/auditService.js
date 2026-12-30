const pool = require('../config/database');

async function audit(req, action, entity, entityId, details = null) {
  await pool.execute(
    'INSERT INTO audit_logs(user_id,action,entity,entity_id,details,ip_address) VALUES(?,?,?,?,?,?)',
    [req.session?.user?.id || null, action, entity, String(entityId ?? ''), details, req.ip]
  );
}

module.exports = { audit };
