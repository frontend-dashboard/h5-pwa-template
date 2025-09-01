# PWA + Workbox 示例项目

这是一个使用 Workbox 构建的渐进式 Web 应用（PWA）示例项目。

## 功能特性

- 离线缓存 - 应用可以在离线状态下正常运行
- 自动更新 - 检测到新版本时提示用户更新
- 后台同步 - 离线时的API请求会在恢复网络后自动发送
- 安装到桌面 - 支持添加到主屏幕
- 网络状态检测 - 显示当前网络连接状态

## 技术栈

- HTML5 + CSS3 + JavaScript
- Workbox 7.3.0 - Google提供的PWA工具库

## 项目结构

```
├── css/              # 样式文件
├── js/               # JavaScript代码
├── icons/            # 应用图标
├── index.html        # 主页面
├── offline.html      # 离线页面
├── manifest.json     # PWA配置文件
├── sw.js             # Service Worker (自动生成)
├── workbox-config.js # Workbox配置文件
└── package.json      # 项目配置和依赖
```

## 安装和使用

1. 安装依赖
   ```bash
   npm install
   ```

2. 构建Service Worker
   ```bash
   npm run build
   ```

3. 启动开发服务器
   ```bash
   npm start
   ```

4. 访问 http://localhost:3000 查看应用

## Workbox配置说明

在 `workbox-config.js` 文件中，我们配置了以下缓存策略：

1. **预缓存** - 自动缓存应用的核心资源，确保离线可用
2. **API数据缓存** - 使用 NetworkFirst 策略，优先获取最新数据，离线时使用缓存
3. **HTML页面缓存** - 使用 NetworkFirst 策略，确保用户看到最新内容
4. **静态资源缓存** - 使用 CacheFirst 策略，提高加载速度

## 注意事项

- 每次修改代码后，需要重新运行 `npm run build` 来更新Service Worker
- 应用会在检测到新版本时提示用户更新
- 在生产环境中，建议使用HTTPS协议

## 浏览器兼容性

支持所有现代浏览器，包括Chrome、Firefox、Safari、Edge等。

## License

MIT