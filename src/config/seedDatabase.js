require('dotenv').config();
const pool=require('./database');
const {seedData}=require('./seedData');

async function run(){
  await seedData(pool);
  await pool.end();
  console.log('Demonstration data seeded successfully');
}

run().catch(error=>{console.error(error);process.exit(1);});
