/** @type {import('jest').Config} */
module.exports = {
  preset: 'jest-expo',
  setupFiles: ['<rootDir>/test/setup.ts'],
  testMatch: ['<rootDir>/**/*.test.ts', '<rootDir>/**/*.test.tsx'],
  transformIgnorePatterns: [
    '/node_modules/(?!(.pnpm|react-native|@react-native|@react-native-community|expo|@expo|@expo-google-fonts|react-navigation|@react-navigation|@sentry/react-native|native-base|@reduxjs|immer|react-redux|redux))',
    '/node_modules/react-native-reanimated/plugin/',
  ],
  collectCoverageFrom: [
    'src/app/App.tsx',
    'src/app/disable-scroll-bounce.ts',
    'src/app/splash/**/*.{ts,tsx}',
    'src/features/auth/**/*.{ts,tsx}',
    'src/features/onboarding/**/*.{ts,tsx}',
    'src/features/dashboard/**/*.{ts,tsx}',
    'src/features/verification/**/*.{ts,tsx}',
    'src/services/location/**/*.ts',
    'src/services/duty/**/*.ts',
    'src/services/push/**/*.ts',
    '!src/**/*.test.{ts,tsx}',
    '!src/**/index.ts',
  ],
  coverageThreshold: {
    global: { branches: 100, functions: 100, lines: 100, statements: 100 },
  },
  testTimeout: 15000,
};
