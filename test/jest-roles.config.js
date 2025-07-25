module.exports = {
  displayName: 'Roles Module Tests',
  testEnvironment: 'node',
  roots: ['<rootDir>/test/modules/roles'],
  testMatch: [
    '**/__tests__/**/*.ts',
    '**/?(*.)+(spec|test).ts'
  ],
  transform: {
    '^.+\\.(t|j)s$': 'ts-jest',
  },
  collectCoverageFrom: [
    'src/modules/roles/**/*.ts',
    '!src/modules/roles/**/*.dto.ts',
    '!src/modules/roles/**/*.entity.ts',
    '!src/modules/roles/**/*.module.ts',
  ],
  coverageDirectory: 'coverage/roles',
  coverageReporters: ['text', 'lcov', 'html'],
  setupFilesAfterEnv: ['<rootDir>/test/setup.ts'],
  moduleNameMapping: {
    '^@/(.*)$': '<rootDir>/src/$1',
  },
  testTimeout: 10000,
  verbose: true,
  clearMocks: true,
  restoreMocks: true,
}; 