# 开发文档

## 项目简介

这是一个现代化的H5 PWA模板，使用Webpack 5构建系统，支持ES模块，具有优秀的开发体验和生产性能。

## 项目结构

```
├── public/          # 静态资源目录
│   ├── index.html   # 主HTML文件
│   ├── manifest.json # PWA配置文件
│   ├── offline.html # 离线页面
│   └── mock-data.json # 模拟数据
├── src/            # 源代码目录
│   ├── css/        # 样式文件
│   ├── js/         # JavaScript文件
│   │   ├── modules/ # 模块化组件
│   │   ├── app.js   # 应用入口
│   │   └── install.js # 安装脚本
│   └── icons/      # 应用图标
├── webpack.config.js # Webpack配置
├── .babelrc        # Babel配置
├── postcss.config.js # PostCSS配置
├── .eslintrc.js    # ESLint配置
├── config.js       # 项目配置
└── package.json    # 项目依赖和脚本
```

## 快速开始

### 环境要求

- Node.js >= 20.x
- npm >= 8.x

### 安装依赖

```bash
npm install
```

### 开发模式

启动开发服务器，支持热重载：

```bash
npm run dev
# 或
npm start
```

开发服务器会自动选择可用端口启动，默认访问地址为 `http://127.0.0.1:<port>`。

### 构建生产版本

生成优化后的生产版本文件：

```bash
npm run build
```

构建后的文件将生成在 `dist/` 目录中。

### 预览生产版本

在本地预览生产构建结果：

```bash
npm run serve-dist
```

## 核心功能

### ES模块支持

项目使用现代ES模块语法，支持模块化开发。JavaScript文件都使用`type="module"`模式加载，便于代码组织和维护。

### PWA支持

项目完全支持PWA特性：
- 安装到桌面
- 离线访问
- 后台更新
- 推送通知支持

### 自动构建优化

Webpack构建系统会自动进行多项优化：
- 代码分割
- 资源压缩（JS、CSS、HTML）
- 文件名哈希（用于缓存控制）
- 图片优化和Base64内联
- Service Worker生成

### 开发体验优化

- 热重载
- 自动选择可用端口
- 详细的错误提示
- 开发友好的缓存策略

## 模块化结构

项目采用模块化的代码结构，主要模块如下：

### service-worker.js

处理Service Worker的注册、更新和缓存管理。

### network-status.js

监控网络连接状态，提供离线提示功能。

### data-manager.js

管理数据加载、缓存和错误处理。

### install-manager.js

处理PWA的安装流程和用户交互。

### app-main.js

应用主模块，整合所有功能模块并初始化应用。

## 配置管理

### 环境配置

项目使用 `config.js` 管理不同环境的配置，支持开发环境和生产环境的差异化配置。

### 自定义环境变量

可以通过环境变量覆盖默认配置：

```bash
# 设置API地址
API_URL=https://api.example.com npm run build
```

## 代码规范

项目使用ESLint进行代码质量检查，遵循Airbnb的JavaScript风格指南。可以通过以下命令进行代码检查和修复：

```bash
# 检查代码
npm run lint

# 自动修复代码问题
npm run lint:fix
```

## 性能优化建议

1. **图片优化**：确保所有图片都经过适当压缩，并考虑使用WebP格式
2. **代码分割**：对于大型应用，考虑进一步分割代码，减少初始加载大小
3. **延迟加载**：非关键资源应使用延迟加载
4. **缓存策略**：根据业务需求调整Service Worker的缓存策略
5. **字体优化**：使用适当的字体加载策略，避免字体闪烁

## 常见问题解决

### 端口被占用

开发服务器会自动选择可用端口，无需手动配置。

### Service Worker不更新

在开发模式下，Service Worker默认被禁用。在生产模式下，会根据配置的时间间隔自动检查更新。

### 安装到桌面提示不显示

确保浏览器支持PWA功能，并且应用满足PWA的基本要求（manifest.json配置正确、HTTPS环境、Service Worker注册成功）。

## 部署指南

### 静态部署

项目构建后的文件是完全静态的，可以部署到任何支持静态文件托管的服务上，如：
- GitHub Pages
- Netlify
- Vercel
- AWS S3
- 传统Web服务器（Nginx、Apache等）

### 服务器配置建议

对于Nginx，推荐以下配置：

```nginx
server {
  listen 80;
  server_name example.com;
  
  root /path/to/dist;
  index index.html;
  
  location / {
    try_files $uri $uri/ /index.html;
  }
  
  # 缓存静态资源
  location ~* \.(js|css|png|jpg|jpeg|gif|svg|ico)$ {
    expires 365d;
    add_header Cache-Control "public, max-age=31536000";
  }
  
  # 禁用manifest.json缓存
  location = /manifest.json {
    expires -1;
    add_header Cache-Control "no-store, no-cache, must-revalidate, proxy-revalidate, max-age=0";
  }
}
```

## 版本历史

- v2.2.0: 重构为Webpack构建系统，支持ES模块
- v2.1.0: 优化Service Worker和缓存策略
- v2.0.0: 添加模块化支持，代码结构优化
- v1.0.0: 初始版本

## 贡献指南

欢迎提交Issue和Pull Request来改进这个项目。提交代码前请确保通过了代码检查。

## License

MIT