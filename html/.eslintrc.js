module.exports = {
    env: {
        browser: true,
        commonjs: true,
        es6: true,
        jquery: true,
        es2024: true
    },
    extends: 'eslint:recommended',
    parserOptions: {
        sourceType: 'module'
    },
    rules: {
        quotes: [
            'error',
            'single',
            { 'avoidEscape': true }
        ],
        semi: [
            'error',
            'always'
        ],
        'no-console': [
            'warn', { allow: ['warn', 'error'] }
        ],
        'no-debugger': [
            'warn'
        ],
        'no-unused-vars': [
            'warn',
            { 'argsIgnorePattern': '^_' }
        ]
    }
};
