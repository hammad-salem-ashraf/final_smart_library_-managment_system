const express = require('express');
const pool = require('../config/database');
const { requireAuth } = require('../middleware/auth');
const router = express.Router();
router.use(requireAuth);

router.get('/', async (req,res,next)=>{ try { const [rows]=await pool.query('SELECT * FROM notifications WHERE user_id=? ORDER BY created_at DESC LIMIT 100',[req.session.user.id]); res.json(rows); } catch(e){next(e);} });
router.patch('/:id/read', async (req,res,next)=>{ try { await pool.execute('UPDATE notifications SET is_read=TRUE WHERE id=? AND user_id=?',[req.params.id,req.session.user.id]); res.json({ok:true}); } catch(e){next(e);} });
router.post('/', async (req,res,next)=>{ try { const {user_id,title,message,type}=req.body; await pool.execute('INSERT INTO notifications(user_id,title,message,type) VALUES(?,?,?,?)',[user_id,title,message,type||'system']); res.status(201).json({ok:true}); } catch(e){next(e);} });
module.exports=router;
