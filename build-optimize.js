const fs = require('fs');
const path = require('path');

// 读取原始index.html文件
const originalIndex = fs.readFileSync(path.join(__dirname, 'dist/index.html'), 'utf8');

// 替换引用为压缩版本
let optimizedIndex = originalIndex
  .replace('/src/css/style.css', '/src/css/style.min.css')
  .replace('/src/css/install.css', '/src/css/install.min.css')
  .replace('/src/js/app.js', '/src/js/app.min.js')
  .replace('/src/js/install.js', '/src/js/install.min.js');

// 保存优化后的index.html
fs.writeFileSync(path.join(__dirname, 'dist/index.html'), optimizedIndex, 'utf8');
console.log('已生成优化版本的index.html，引用压缩后的文件');