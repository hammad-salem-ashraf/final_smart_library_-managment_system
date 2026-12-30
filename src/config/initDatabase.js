require('dotenv').config();
const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');
const bcrypt = require('bcryptjs');
const { seedData } = require('./seedData');

async function initialize() {
  const admin = await mysql.createConnection({
    host: process.env.DB_HOST || '127.0.0.1', port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USER || 'root', password: process.env.DB_PASSWORD || '',
    multipleStatements: true
  });
  const sql = fs.readFileSync(path.join(__dirname, '../../sql/schema.sql'), 'utf8');
  await admin.query(sql);
  await admin.end();

  const pool = require('./database');
  const [existing] = await pool.query('SELECT id FROM users WHERE email = ?', ['admin@library.local']);
  if (!existing.length) {
    const hash = await bcrypt.hash('Admin@123', 12);
    await pool.execute('INSERT INTO users(identifier,name,email,password_hash,role_id,status) VALUES(?,?,?,?,?,?)',
      ['ADMIN-001','System Administrator','admin@library.local',hash,1,'active']);
  }
  const [count] = await pool.query('SELECT COUNT(*) AS c FROM books');
  if (count[0].c === 0) {
    await pool.query("INSERT INTO categories(name) VALUES ('Computer Science'),('Engineering'),('Social Sciences'),('Literature')");
    await pool.query("INSERT IGNORE INTO authors(name) VALUES ('Thomas H. Cormen'),('Andrew S. Tanenbaum'),('Robert C. Martin')");
    await pool.query("INSERT IGNORE INTO publishers(name) VALUES ('Pearson'),('MIT Press'),('McGraw-Hill')");
    const [cats] = await pool.query('SELECT id FROM categories ORDER BY id LIMIT 1');
    const [pubs] = await pool.query('SELECT id FROM publishers ORDER BY id LIMIT 1');
    const [adminRow] = await pool.query("SELECT id FROM users WHERE email='admin@library.local'");
    const [result] = await pool.execute('INSERT INTO books(title,isbn,edition,publication_year,pages,language,category_id,publisher_id,status,created_by) VALUES(?,?,?,?,?,?,?,?,?,?)',
      ['Introduction to Algorithms','9780262046305','4th',2022,1312,'English',cats[0].id,pubs[0].id,'active',adminRow[0].id]);
    await pool.execute('INSERT INTO book_copies(book_id,copy_code,status,condition_status,location,shelf) VALUES(?,?,?,?,?,?)', [result.insertId,'CS-001','available','good','Main Library','A-01']);
    await pool.execute('INSERT INTO book_copies(book_id,copy_code,status,condition_status,location,shelf) VALUES(?,?,?,?,?,?)', [result.insertId,'CS-002','available','excellent','Main Library','A-01']);
  }
  await seedData(pool);
  await pool.end();
  console.log('Database initialized with demonstration data. Admin login: admin@library.local / Admin@123');
}

initialize().catch(error => { console.error(error); process.exit(1); });
