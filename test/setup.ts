import 'reflect-metadata';

// Global test setup
beforeAll(() => {
  // Set test environment
  process.env.NODE_ENV = 'test';
  
  // Mock console methods to reduce noise in tests
  jest.spyOn(console, 'log').mockImplementation(() => {});
  jest.spyOn(console, 'warn').mockImplementation(() => {});
  jest.spyOn(console, 'error').mockImplementation(() => {});
});

afterAll(() => {
  // Restore console methods
  jest.restoreAllMocks();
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

// Type declarations for global test utilities
declare global {
  namespace NodeJS {
    interface Global {
      testUtils: {
        createMockRole: (overrides?: any) => any;
        createMockPermission: (overrides?: any) => any;
        createMockCreateRoleDto: (overrides?: any) => any;
        createMockUpdateRoleDto: (overrides?: any) => any;
        createMockExportRolesCsvDto: (overrides?: any) => any;
      };
    }
  }
} 