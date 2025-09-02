// Webpack配置文件
const path = require('path');
const webpack = require('webpack');
const HtmlWebpackPlugin = require('html-webpack-plugin');
const { CleanWebpackPlugin } = require('clean-webpack-plugin');
const CopyWebpackPlugin = require('copy-webpack-plugin');
const MiniCssExtractPlugin = require('mini-css-extract-plugin');
const CssMinimizerPlugin = require('css-minimizer-webpack-plugin');
const TerserPlugin = require('terser-webpack-plugin');

// 检查是否为生产环境
const isProduction = process.env.NODE_ENV === 'production';

// 创建webpack配置对象
const webpackConfig = {
  // 入口文件
  entry: {
    app: './src/js/app.js',
    install: './src/js/install.js'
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
          from: './public/manifest.json',
          to: 'manifest.json',
        },
        {
          from: './public/offline.html',
          to: 'offline.html',
        },
        {
          from: './public/mock-data.json',
          to: 'mock-data.json',
        },
        {
          from: './src/icons',
          to: 'icons',
        },
      ],
    }),
    
    // 提取CSS到单独文件（仅生产环境）
    ...(isProduction ? [new MiniCssExtractPlugin({
      filename: 'css/[name].[contenthash].css',
      chunkFilename: 'css/[id].[contenthash].css',
    })] : []),
    
    // 暂时禁用WorkboxPlugin，因为它可能导致构建错误
    // new WorkboxPlugin.GenerateSW({
    //   swDest: 'service-worker.js',
    //   clientsClaim: true,
    //   skipWaiting: true,
    //   offlineGoogleAnalytics: false
    // })
  ],
  // 优化配置
  optimization: {
    minimizer: [
      // JavaScript压缩
      new TerserPlugin({
        parallel: true,
        terserOptions: {
          format: {
            comments: false,
          },
        },
        extractComments: false,
      }),
      // CSS压缩
      ...(isProduction ? [new CssMinimizerPlugin()] : []),
    ],
    splitChunks: {
      chunks: 'all',
      cacheGroups: {
        vendors: {
          test: /[\\/]node_modules[\\/]/,
          name: 'vendors',
          chunks: 'all',
        },
      },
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
  // 缓存配置
  cache: {
    type: 'filesystem',
    buildDependencies: {
      config: [__filename],
    },
  },
};

// 导出环境配置到全局变量
if (isProduction) {
  // 在生产环境中，通过DefinePlugin将配置注入到前端代码中
  webpackConfig.plugins.push(
    new webpack.DefinePlugin({
      'process.env.APP_VERSION': JSON.stringify('v2.2'),
      'process.env.API_URL': JSON.stringify(process.env.API_URL || '/'),
    })
  );
}

// 导出webpack配置
module.exports = webpackConfig;