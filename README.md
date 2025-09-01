# PWA 示例项目

这是一个使用 Google Workbox 构建的渐进式 Web 应用（PWA）示例项目，采用了清晰的目录结构和现代化的开发实践。

## 功能特性

- 🔄 **离线缓存** - 应用可以在离线状态下正常运行
- 🆙 **自动更新** - 检测到新版本时提示用户更新

- 📱 **安装到桌面** - 支持添加到主屏幕，获得原生应用体验
- 🌐 **网络状态检测** - 实时显示当前网络连接状态

## 技术栈

- HTML5 + CSS3 + JavaScript

- npm - 包管理和构建工具

- Workbox - Google 提供的 PWA 开发库

## 项目结构

```
├── public/               # 公共资源（直接访问的文件）
 │   ├── index.html        # 主页面
 │   ├── offline.html      # 离线备用页面
 │   ├── manifest.json     # PWA配置文件
 │   ├── mock-data.json    # 模拟数据
 │   └── sw-template.js    # Service Worker模板（由Workbox使用）
 ├── src/                  # 源代码
 │   ├── css/              # 样式文件
 │   ├── js/               # JavaScript代码
 │   └── icons/            # 应用图标

 ├── workbox-config.js     # Workbox配置文件
 ├── build-optimize.js     # 构建优化脚本
 ├── package.json          # 项目配置和依赖
 └── README.md             # 项目说明文档
```

## 安装和使用

1. 安装依赖
   ```bash
   npm install
   ```

2. 构建应用（包含Service Worker生成）
   ```bash
   npm run build
   ```

3. 启动开发服务器
   ```bash
   npm start
   ```

4. 访问 http://localhost:3000 查看应用

## Service Worker说明

在 `public/sw.js` 文件中，我们实现了以下缓存策略：

1. **预缓存** - 自动缓存应用的核心资源，确保离线可用
2. **运行时缓存** - 动态缓存请求的资源
3. **网络优先策略** - 优先获取最新内容，离线时使用缓存
4. **离线页面** - 提供离线备用页面

## 开发流程

1. 修改源代码（src目录下的文件）
2. 运行 `npm run build` 更新Service Worker
3. 运行 `npm start` 启动开发服务器测试

## 注意事项

- 每次修改代码后，需要重新运行 `npm run build` 来更新Service Worker
- 应用会在检测到新版本时提示用户更新
- 在生产环境中，建议使用HTTPS协议以确保所有PWA功能可用
- 静态资源（如图片）应放置在src/assets目录下

## 浏览器兼容性

支持所有现代浏览器，包括：
- Chrome 60+ 
- Firefox 58+ 
- Safari 11.1+ 
- Edge 17+ 

## License

MIT