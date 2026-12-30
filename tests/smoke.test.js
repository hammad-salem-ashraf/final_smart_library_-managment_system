const test=require('node:test');
const assert=require('node:assert/strict');
const {spawn}=require('node:child_process');

test('server serves session and static shell',async()=>{const port=3456;const child=spawn(process.execPath,['src/server.js'],{cwd:process.cwd(),env:{...process.env,PORT:String(port)},stdio:'ignore'});try{let response;for(let i=0;i<30;i++){try{response=await fetch(`http://127.0.0.1:${port}/api/auth/session`);if(response.ok)break}catch{}await new Promise(r=>setTimeout(r,100));}assert.ok(response?.ok);const session=await response.json();assert.equal(session.authenticated,false);const page=await fetch(`http://127.0.0.1:${port}/`);assert.equal(page.status,200);assert.match(await page.text(),/Smart Library/);}finally{child.kill();}});
