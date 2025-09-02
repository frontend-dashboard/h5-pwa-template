// Webpack配置文件
const path = require('path');
const webpack = require('webpack');
const HtmlWebpackPlugin = require('html-webpack-plugin');
const { CleanWebpackPlugin } = require('clean-webpack-plugin');
const CopyWebpackPlugin = require('copy-webpack-plugin');
const MiniCssExtractPlugin = require('mini-css-extract-plugin');
const CssMinimizerPlugin = require('css-minimizer-webpack-plugin');
const TerserPlugin = require('terser-webpack-plugin');
const WorkboxPlugin = require('workbox-webpack-plugin');

// 检查是否为生产环境
const isProduction = process.env.NODE_ENV === 'production';

// 创建webpack配置对象
const webpackConfig = {
  // 入口文件
  entry: {
    app: './src/js/app.js',
    install: './src/js/install.js',
  },
  // 输出配置
  output: {
    path: path.resolve(__dirname, 'dist'),
    filename: isProduction ? 'js/[name].[contenthash].js' : 'js/[name].js',
    assetModuleFilename: 'assets/[hash][ext][query]',
    clean: true,
  },
  // 模式
  mode: isProduction ? 'production' : 'development',

  // 模块解析
  resolve: {
    extensions: ['.js', '.jsx', '.json'],
    alias: {
      '@': path.resolve(__dirname, 'src'),
      '@modules': path.resolve(__dirname, 'src/js/modules'),
    },
  },
  // 模块规则
  module: {
    rules: [
      // JavaScript处理
      {
        test: /\.js$/,
        exclude: /node_modules/,
        use: {
          loader: 'babel-loader',
          options: {
            presets: [
              ['@babel/preset-env', {
                targets: 'defaults',
                useBuiltIns: 'usage',
                corejs: 3,
              }],
            ],
            plugins: ['@babel/plugin-transform-runtime'],
          },
        },
      },
      // CSS处理
      {
        test: /\.css$/,
        use: [
          isProduction ? MiniCssExtractPlugin.loader : 'style-loader',
          'css-loader',
          'postcss-loader',
        ],
      },
      // 图片处理
      {
        test: /\.(png|jpe?g|gif|svg)$/i,
        type: 'asset',
        generator: {
          filename: 'images/[hash][ext][query]',
        },
        parser: {
          dataUrlCondition: {
            maxSize: 8 * 1024, // 8kb
          },
        },
      },
      // 字体处理
      {
        test: /\.(woff|woff2|eot|ttf|otf)$/,
        type: 'asset/resource',
        generator: {
          filename: 'fonts/[hash][ext][query]',
        },
      },
    ],
  },
  // 插件
  plugins: [
    // 清理dist目录
    new CleanWebpackPlugin(),

    // 生成HTML文件
    new HtmlWebpackPlugin({
      template: './public/index.html',
      filename: 'index.html',
      chunks: ['app', 'install'],
      minify: isProduction ? {
        collapseWhitespace: true,
        removeComments: true,
        minifyCSS: true,
        minifyJS: true,
      } : false,
    }),

    // 复制静态文件
    new CopyWebpackPlugin({
      patterns: [
        {
          from: 'public/manifest.json',
          to: 'manifest.json',
        },
        {
          from: 'public/mock-data.json',
          to: 'mock-data.json',
        },
        {
          from: 'public/offline.html',
          to: 'offline.html',
        },
        {
          from: 'src/icons',
          to: 'icons',
        },
      ],
    }),

    // 提取CSS
    isProduction && new MiniCssExtractPlugin({
      filename: 'css/[name].[contenthash].css',
    }),

    // Workbox插件用于PWA功能 - 使用InjectManifest模式
    // 只在生产环境下使用InjectManifest，避免开发环境的多个实例错误
    isProduction && new WorkboxPlugin.InjectManifest({
      swSrc: './public/sw.js',
      swDest: 'sw.js',
      maximumFileSizeToCacheInBytes: 5 * 1024 * 1024, // 5MB
      dontCacheBustURLsMatching: /\.[0-9a-f]{8}\./, // 防止缓存破坏带有内容哈希的文件
      // 配置预缓存文件
      include: [
        /\.html$/, 
        /\.css$/, 
        /\.js$/, 
        /manifest\.json$/, 
        /icons\//,
        /mock-data\.json$/
      ],
      // 排除不需要缓存的文件
      exclude: [
        /\.map$/, // 源映射文件
        /sw\.js$/, // 避免缓存service worker自身
      ]
    }),
  ].filter(Boolean),

  // 优化配置
  optimization: {
    minimizer: [
      new TerserPlugin({
        // 启用多线程压缩以提高构建速度
        parallel: true,
        // 配置terser压缩选项
        terserOptions: {
          format: {
            comments: false, // 删除所有注释
          },
          compress: {
            drop_console: isProduction, // 生产环境下删除console语句
            drop_debugger: isProduction, // 生产环境下删除debugger语句
            dead_code: true, // 移除死代码
          },
        },
      }),
      new CssMinimizerPlugin(),
    ],
    splitChunks: {
      chunks: 'all',
      minSize: 20000, // 提取块的最小大小为20KB
      minRemainingSize: 0,
      minChunks: 1,
      maxAsyncRequests: 30,
      maxInitialRequests: 30,
      enforceSizeThreshold: 50000,
      cacheGroups: {
        vendor: {
          test: /[\\/]node_modules[\\/]/,
          name(module) {
            // 获取第三方库名称并自定义命名
            const packageName = module.context.match(/[\\/]node_modules[\\/](.*?)([\\/]|$)/)[1];
            return `vendor.${packageName.replace('@', '')}`;
          },
          priority: -10,
          reuseExistingChunk: true,
        },
        common: {
          minChunks: 2,
          priority: -20,
          reuseExistingChunk: true,
        },
        styles: {
          name: 'styles',
          test: /\.css$/,
          chunks: 'all',
          enforce: true,
        }
      },
    },
    // 启用运行时代码分割
    runtimeChunk: {
      name: 'runtime',
    },
  },

  // 开发服务器配置
  devServer: {
    static: {
      directory: path.join(__dirname, 'public'),
    },
    compress: true,
    port: 0, // 自动选择可用端口
    hot: true,
    open: false,
    client: {
      overlay: {
        errors: true,
        warnings: false,
      },
    },
    headers: {
      'Cache-Control': 'no-store, no-cache, must-revalidate, proxy-revalidate, max-age=0',
      Pragma: 'no-cache',
      Expires: '0',
    },
  },
  // 性能提示
  performance: {
    hints: isProduction ? 'warning' : false,
  },
  // 缓存配置 - 提高构建性能
  cache: {
    type: 'filesystem',
    buildDependencies: {
      config: [__filename],
    },
    // 详细的缓存配置
    profile: true,
    store: 'pack',
    compression: 'gzip',
    version: '1',
  },
  
  // Source Maps配置 - 提高调试体验
  devtool: isProduction ? 'source-map' : 'eval-cheap-module-source-map',
};

// 导出环境配置到全局变量
if (isProduction) {
  // 在生产环境中，通过DefinePlugin将配置注入到前端代码中
  webpackConfig.plugins.push(
    new webpack.DefinePlugin({
      'process.env.APP_VERSION': JSON.stringify('v2.2'),
      'process.env.API_URL': JSON.stringify(process.env.API_URL || '/'),
    }),
  );
}

// 导出webpack配置
module.exports = webpackConfig;
