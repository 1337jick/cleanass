/** @type {import('jest').Config} */
module.exports = {
    testMatch: [
        '**/__tests__/**/*.(mjs|[jt]s?(x))',
        '**/?(*.)+(spec|test).(mjs|[jt]s?(x))'
    ],
    testPathIgnorePatterns: [
        '/node_modules/',
        '/src/html/data/',
    ],
    transform: {
        '\\.[jt]sx?$': 'babel-jest',
    },
};
