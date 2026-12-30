import fs from 'fs';

const filePath = 'D:\\SMART-LIBRARY\\public\\app.js';
let content = fs.readFileSync(filePath, 'utf-8');

// Append a closing brace at the end if needed
if (!content.trim().endsWith('}')) {
  content = content + '}';
  fs.writeFileSync(filePath, content, 'utf-8');
  console.log('Added closing brace');
} else {
  console.log('File already ends with brace');
}
