import fs from 'fs';

const filePath = 'D:\\SMART-LIBRARY\\public\\app.js';
let content = fs.readFileSync(filePath, 'utf-8');

// Count braces
const openBraces = (content.match(/{/g) || []).length;
const closeBraces = (content.match(/}/g) || []).length;

console.log(`Open braces: ${openBraces}, Close braces: ${closeBraces}, Difference: ${openBraces - closeBraces}`);

// Add missing closing braces
if (openBraces > closeBraces) {
  const missing = openBraces - closeBraces;
  content = content + '\n' + '}'.repeat(missing);
  fs.writeFileSync(filePath, content, 'utf-8');
  console.log(`Added ${missing} closing braces`);
} else {
  console.log('Braces are balanced or extra closing braces');
}
