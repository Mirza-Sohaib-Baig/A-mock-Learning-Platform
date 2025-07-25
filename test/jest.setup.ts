// Jest setup file for unit tests
import 'reflect-metadata';

// Mock environment variables
process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test-secret';
process.env.EMAIL_PROVIDER = 'mailtrap';

// Global test timeout
jest.setTimeout(10000);

// Mock console methods to reduce noise in tests
const originalConsole = { ...console };
global.console = {
  ...console,
  log: jest.fn(),
  debug: jest.fn(),
  info: jest.fn(),
  warn: jest.fn(),
  error: jest.fn(),
};

// Restore console after all tests
afterAll(() => {
  global.console = originalConsole;
});

// Global test utilities
global.testUtils = {
  createMockRole: (overrides = {}) => ({
    id: 'test-role-id',
    name: 'Test Role',
    description: 'Test description',
    status: true,
    permissions: [],
    createdAt: new Date(),
    updatedAt: new Date(),
    ...overrides,
  }),

  createMockPermission: (overrides = {}) => ({
    id: 'test-permission-id',
    name: 'test_permission',
    module: 'Test',
    function: 'Test',
    action: 'Test',
    isActive: true,
    ...overrides,
  }),

  createMockCreateRoleDto: (overrides = {}) => ({
    name: 'Test Role',
    description: 'Test description',
    ...overrides,
  }),

  createMockUpdateRoleDto: (overrides = {}) => ({
    name: 'Updated Role',
    description: 'Updated description',
    ...overrides,
  }),

  createMockExportRolesCsvDto: (overrides = {}) => ({
    exportAll: 'all',
    ...overrides,
  }),
}; 