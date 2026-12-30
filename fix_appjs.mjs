import fs from 'fs';

const filePath = 'D:\\SMART-LIBRARY\\public\\app.js';
let content = fs.readFileSync(filePath, 'utf-8');

// Use a simpler pattern to find the start of loadFines
const startMarker = "async function loadFines(){const rows=await api('/api/fines');";
const endMarker = "})));\n}";

const startIndex = content.indexOf(startMarker);
if (startIndex === -1) {
  console.log('Start marker not found');
  process.exit(1);
}

// Find the end of this function (next function starts with "async function loadSettings")
const nextFuncStart = content.indexOf("async function loadSettings", startIndex);
if (nextFuncStart === -1) {
  console.log('Next function not found');
  process.exit(1);
}

// Extract the new function from a separate file
const newFuncContent = fs.readFileSync('D:\\SMART-LIBRARY\\loadfines_new.txt', 'utf-8');

// Replace the old function with the new one
content = content.substring(0, startIndex) + newFuncContent + content.substring(nextFuncStart);

fs.writeFileSync(filePath, content, 'utf-8');
console.log('Done');
