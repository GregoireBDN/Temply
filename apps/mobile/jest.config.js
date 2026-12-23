/** @type {import('jest').Config} */
module.exports = {
  preset: 'jest-expo',
  testMatch: ['<rootDir>/src/**/*.test.{ts,tsx}'],
  moduleNameMapper: { '^@/(.*)$': '<rootDir>/src/$1' },
  // Without a cache, as on the CI, the first render also compiles React Native.
  testTimeout: 20000,
  setupFiles: ['<rootDir>/src/testing/setup.ts'],
  transformIgnorePatterns: [
    '/node_modules/(?!(.pnpm|((jest-)?react-native|@react-native(-community)?|expo(nent)?|@expo(nent)?/.*|expo-.*|@temply/.*|standard-navigation))/?)',
  ],
}
