// 测试自定义开发服务器的简单脚本
const http = require('http');
const { exec } = require('child_process');
const path = require('path');

console.log('正在测试自定义开发服务器...\n');

// 启动服务器
const serverProcess = exec('node dev-server.js', (error, stdout, stderr) => {
  if (error) {
    console.error(`服务器启动失败: ${error.message}`);
    return;
  }
  if (stderr) {
    console.error(`服务器错误输出: ${stderr}`);
  }
});

// 捕获服务器输出，提取端口号
let serverPort = null;
serverProcess.stdout.on('data', (data) => {
  console.log(data.toString());
  
  // 尝试从输出中提取端口号
  const portMatch = data.toString().match(/http:\/\/localhost:(\d+)/);
  if (portMatch && portMatch[1]) {
    serverPort = portMatch[1];
    console.log(`\n检测到服务器端口: ${serverPort}`);
    
    // 等待片刻后测试服务器响应
    setTimeout(() => {
      testServerResponse(serverPort);
    }, 1000);
  }
});

// 测试服务器响应
function testServerResponse(port) {
  console.log(`\n正在测试服务器响应...`);
  
  // 发送HTTP请求测试服务器
  const options = {
    hostname: 'localhost',
    port: port,
    path: '/',
    method: 'GET'
  };
  
  const req = http.request(options, (res) => {
    console.log(`服务器响应状态码: ${res.statusCode}`);
    console.log('响应头信息:');
    
    // 打印关键响应头
    const importantHeaders = ['cache-control', 'pragma', 'expires'];
    importantHeaders.forEach(header => {
      if (res.headers[header]) {
        console.log(`  ${header}: ${res.headers[header]}`);
      }
    });
    
    // 验证缓存控制头是否正确设置
    const cacheControl = res.headers['cache-control'];
    const pragma = res.headers['pragma'];
    const expires = res.headers['expires'];
    
    let cacheControlCorrect = false;
    let pragmaCorrect = false;
    let expiresCorrect = false;
    
    if (cacheControl && cacheControl.includes('no-store') && cacheControl.includes('no-cache')) {
      cacheControlCorrect = true;
    }
    
    if (pragma && pragma === 'no-cache') {
      pragmaCorrect = true;
    }
    
    if (expires && expires === '0') {
      expiresCorrect = true;
    }
    
    console.log('\n缓存控制验证结果:');
    console.log(`  Cache-Control 设置正确: ${cacheControlCorrect ? '✓' : '✗'}`);
    console.log(`  Pragma 设置正确: ${pragmaCorrect ? '✓' : '✗'}`);
    console.log(`  Expires 设置正确: ${expiresCorrect ? '✓' : '✗'}`);
    
    // 等待片刻后关闭服务器
    setTimeout(() => {
      console.log('\n正在关闭测试服务器...');
      serverProcess.kill('SIGINT');
      
      // 总结测试结果
      if (res.statusCode === 200 && cacheControlCorrect && pragmaCorrect && expiresCorrect) {
        console.log('\n\x1b[32m测试成功！自定义开发服务器工作正常。\x1b[0m');
        process.exit(0);
      } else {
        console.log('\n\x1b[31m测试失败！自定义开发服务器存在问题。\x1b[0m');
        process.exit(1);
      }
    }, 500);
  });
  
  req.on('error', (e) => {
    console.error(`请求服务器失败: ${e.message}`);
    serverProcess.kill('SIGINT');
    process.exit(1);
  });
  
  req.end();
}

// 处理用户中断
process.on('SIGINT', () => {
  console.log('\n正在终止测试...');
  serverProcess.kill('SIGINT');
  process.exit(0);
});