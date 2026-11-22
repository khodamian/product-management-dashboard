// import js from '@eslint/js'
// import globals from 'globals'
// import reactHooks from 'eslint-plugin-react-hooks'
// import reactRefresh from 'eslint-plugin-react-refresh'
// import { defineConfig, globalIgnores } from 'eslint/config'

// export default defineConfig([
//   globalIgnores(['dist']),
//   {
//     files: ['**/*.{js,jsx}'],
//     extends: [
//       js.configs.recommended,
//       reactHooks.configs.flat.recommended,
//       reactRefresh.configs.vite,
//     ],
//     languageOptions: {
//       globals: globals.browser,
//       parserOptions: { ecmaFeatures: { jsx: true } },
//     },
//   },
// ])

import js from '@eslint/js';
import globals from 'globals';
import reactHooks from 'eslint-plugin-react-hooks';
import reactRefresh from 'eslint-plugin-react-refresh';
import { defineConfig, globalIgnores } from 'eslint/config';
import prettier from 'eslint-config-prettier';

export default defineConfig([
  // فایل‌ها و پوشه‌هایی که ESLint نباید بررسی کند
  globalIgnores(['dist']),

  {
    files: ['**/*.{js,jsx}'],
    ignores: ['vite.config.js', 'eslint.config.js'],

    extends: [
      js.configs.recommended,
      reactHooks.configs.flat.recommended,
      reactRefresh.configs.vite,
    ],

    languageOptions: {
      ecmaVersion: 'latest',
      globals: globals.browser,

      parserOptions: {
        ecmaFeatures: {
          jsx: true,
        },
        sourceType: 'module',
      },
    },
  },

  // تنظیم محیط Node.js برای فایل‌های پیکربندی
  {
    files: ['vite.config.js', 'eslint.config.js'],

    languageOptions: {
      ecmaVersion: 'latest',
      globals: globals.node,

      parserOptions: {
        sourceType: 'module',
      },
    },
  },

  // جلوگیری از تعارض قواعد ESLint با Prettier
  prettier,
]);
