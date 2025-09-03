module.exports = {
  // 环境配置
  env: {
    browser: true,
    es2021: true,
    node: true,
    webextensions: true,
    worker: true,
  },

  // 扩展规则
  extends: [
    'airbnb-base',
    'eslint:recommended',
  ],

  // 解析器配置
  parserOptions: {
    ecmaVersion: 2021,
    sourceType: 'module',
  },

  // 覆盖规则配置
  overrides: [
    {
      files: ['webpack.config.js', 'workbox-config.js'],
      env: {
        node: true,
      },
      rules: {
        'import/no-unresolved': 'off',
        'import/no-cycle': 'off',
        'import/no-extraneous-dependencies': 'off',
        'import/order': 'off',
        'import/no-self-import': 'off',
        'max-len': ['error', { code: 120 }],
      },
    },
    {
      files: ['build-optimize.js'],
      rules: {
        'no-console': 'off',
      },
    },
    {
      files: ['postcss.config.js'],
      rules: {
        'import/no-extraneous-dependencies': 'off',
      },
    },
    {
      files: ['public/sw.js'],
      env: {
        serviceworker: true,
      },
      rules: {
        'no-restricted-globals': ['error', 'isNaN'], // 只禁止 isNaN，允许 self
        'no-undef': 'off', // 允许未定义的变量，因为 workbox 是全局变量
        'no-unused-vars': ['error', { args: 'none' }], // 允许未使用的参数
        'array-callback-return': 'off', // 关闭数组回调返回值检查
        'consistent-return': 'off', // 关闭一致返回值检查
        'no-use-before-define': 'off', // 允许函数在定义前使用
        'no-unused-expressions': 'off', // 允许未使用的表达式，因为 __WB_MANIFEST 是 Workbox 需要的
        'no-underscore-dangle': 'off', // 允许下划线，因为 __WB_MANIFEST 是 Workbox 的特殊变量
        'no-inner-declarations': 'off', // 允许内部函数声明
        'no-console': 'off', // 允许 console 语句，因为这是调试信息
      },
    },
    {
      files: ['test-server.js'],
      rules: {
        'no-console': 'off',
        'no-unused-vars': 'warn',
        'prefer-destructuring': 'off',
        'no-use-before-define': 'off',
      },
    },
    {
      files: ['src/js/modules/service-worker.js'],
      rules: {
        'no-console': 'off',
        'no-use-before-define': 'off',
        'consistent-return': 'off',
        'max-len': ['error', {
          code: 120,
          tabWidth: 2,
        }],
      },
    },
    {
      files: ['src/js/install.js'],
      rules: {
        'no-console': 'off',
        'no-use-before-define': 'off',
      },
    },
    {
      files: ['src/js/modules/network-status.js'],
      rules: {
        'no-console': 'off',
        'no-use-before-define': 'off',
        'default-param-last': 'off',
      },
    },
    {
      files: ['src/js/modules/install-manager.js'],
      rules: {
        'no-console': 'off',
        'no-use-before-define': 'off',
      },
    },
    {
      files: ['src/js/modules/app-main.js'],
      rules: {
        'no-console': 'off',
        'no-use-before-define': 'off',
        'no-restricted-globals': 'off',
        'no-unused-vars': 'warn',
      },
    },
    {
      files: ['src/js/modules/data-manager.js'],
      rules: {
        'no-console': 'off',
        'no-use-before-define': 'off',
        'default-param-last': 'off',
        'no-return-await': 'off',
      },
    },
  ],

  // 规则配置
  rules: {
    // 基础规则配置
    'no-console': process.env.NODE_ENV === 'production' ? 'error' : 'warn',
    'no-debugger': process.env.NODE_ENV === 'production' ? 'error' : 'warn',

    // 代码风格
    indent: ['error', 2, {
      SwitchCase: 1,
    }],
    'linebreak-style': ['error', 'unix'],
    quotes: ['error', 'single'],
    semi: ['error', 'always'],
    'comma-dangle': ['error', 'always-multiline'],
    'no-trailing-spaces': ['error'],
    'eol-last': ['error', 'always'],
    'quote-props': ['error', 'as-needed'],

    // 模块导入导出
    'import/extensions': ['error', 'ignorePackages', {
      js: 'never',
    }],
    'import/no-extraneous-dependencies': ['error', {
      devDependencies: true,
      optionalDependencies: false,
      peerDependencies: false,
    }],

    // 代码优化
    'no-unused-vars': ['error', {
      vars: 'all',
      args: 'after-used',
      ignoreRestSiblings: true,
      argsIgnorePattern: '^_',
    }],
    'no-multiple-empty-lines': ['error', {
      max: 1,
      maxEOF: 1,
    }],
    'arrow-parens': ['error', 'as-needed'],
    'arrow-spacing': ['error', {
      before: true,
      after: true,
    }],
    'object-curly-spacing': ['error', 'always'],
    'array-bracket-spacing': ['error', 'never'],
    'space-before-function-paren': ['error', {
      anonymous: 'always',
      named: 'never',
      asyncArrow: 'always',
    }],

    // 项目特定规则
    'global-require': 'off',
    'class-methods-use-this': 'off',
    'no-param-reassign': ['error', {
      props: true,
      ignorePropertyModificationsFor: [
        'acc',
        'accumulator',
        'e',
        'event',
        'ctx',
        'context',
      ],
    }],
    'no-plusplus': 'off',
  },

  // 设置配置
  settings: {
    'import/resolver': {
      node: {
        extensions: ['.js'],
        paths: ['./src'],
      },
    },
  },

  // 全局变量
  globals: {
    process: true,
    Promise: true,
    window: true,
    document: true,
    navigator: true,
    self: true,
    caches: true,
    fetch: true,
    crypto: true,
  },
};
