module.exports = {
  env: {
    browser: true,
    es2021: true,
    node: true
  },
  extends: [
    'airbnb-base',
    'eslint:recommended'
  ],
  parserOptions: {
    ecmaVersion: 12,
    sourceType: 'module'
  },
  rules: {
    // 基础规则配置
    'no-console': process.env.NODE_ENV === 'production' ? 'error' : 'warn',
    'no-debugger': process.env.NODE_ENV === 'production' ? 'error' : 'warn',
    
    // 代码风格
    'indent': ['error', 2, {
      'SwitchCase': 1
    }],
    'linebreak-style': ['error', 'unix'],
    'quotes': ['error', 'single'],
    'semi': ['error', 'always'],
    
    // 模块导入导出
    'import/extensions': ['error', 'ignorePackages', {
      'js': 'never'
    }],
    'import/no-extraneous-dependencies': ['error', {
      'devDependencies': true,
      'optionalDependencies': false,
      'peerDependencies': false
    }],
    
    // 代码优化
    'no-unused-vars': ['error', {
      'vars': 'all',
      'args': 'after-used',
      'ignoreRestSiblings': true,
      'argsIgnorePattern': '^_'
    }],
    'no-multiple-empty-lines': ['error', {
      'max': 1,
      'maxEOF': 1
    }],
    'arrow-parens': ['error', 'as-needed'],
    'arrow-spacing': ['error', {
      'before': true,
      'after': true
    }],
    'object-curly-spacing': ['error', 'always'],
    'array-bracket-spacing': ['error', 'never'],
    'space-before-function-paren': ['error', {
      'anonymous': 'always',
      'named': 'never',
      'asyncArrow': 'always'
    }],
    
    // 项目特定规则
    'global-require': 'off',
    'class-methods-use-this': 'off',
    'no-param-reassign': ['error', {
      'props': true,
      'ignorePropertyModificationsFor': [
        'acc',
        'accumulator',
        'e',
        'event',
        'ctx',
        'context'
      ]
    }],
    'no-plusplus': 'off'
  },
  settings: {
    'import/resolver': {
      'webpack': {
        'config': 'webpack.config.js'
      }
    }
  },
  globals: {
    'process': true,
    'Promise': true,
    'window': true,
    'document': true,
    'navigator': true,
    'self': true,
    'caches': true,
    'fetch': true,
    'crypto': true
  }
};