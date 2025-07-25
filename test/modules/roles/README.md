# Roles Module Tests

This directory contains comprehensive unit and integration tests for the Roles module, covering all the new functionality we've implemented.

## 📁 Test Structure

```
test/modules/roles/
├── roles.service.spec.ts          # Service layer unit tests
├── roles.controller.spec.ts       # Controller layer unit tests
├── dto/
│   ├── create-role.dto.spec.ts    # CreateRoleDto validation tests
│   ├── update-role.dto.spec.ts    # UpdateRoleDto validation tests
│   ├── update-role-status.dto.spec.ts  # UpdateRoleStatusDto validation tests
│   └── export-roles-csv.dto.spec.ts    # ExportRolesCsvDto validation tests
├── roles.integration.spec.ts      # End-to-end integration tests
└── README.md                      # This documentation
```

## 🧪 Test Coverage

### 1. **Roles Service Tests** (`roles.service.spec.ts`)
- ✅ **Role CRUD Operations**
  - Create role with/without permissions
  - Read role by ID
  - Update role details and permissions
  - Delete role
- ✅ **Status Management**
  - Update role status (active/inactive)
  - Status validation
- ✅ **Filtering & Pagination**
  - Search by name/description
  - Filter by status
  - Pagination with page/limit
- ✅ **CSV Export**
  - Export all roles
  - Export specific roles
  - CSV formatting and headers
- ✅ **Permission Management**
  - Assign permissions to roles
  - Group permissions by module/function
  - Format permissions for response

### 2. **Roles Controller Tests** (`roles.controller.spec.ts`)
- ✅ **HTTP Endpoints**
  - POST `/roles` - Create role
  - GET `/roles` - List roles with filters
  - GET `/roles/:id` - Get role by ID
  - PATCH `/roles/:id` - Update role
  - PATCH `/roles/:id/status` - Update status
  - DELETE `/roles/:id` - Delete role
  - POST `/roles/export-csv` - Export CSV
- ✅ **Request/Response Handling**
  - DTO validation
  - Response formatting
  - Error handling
- ✅ **CSV Export Response**
  - Proper headers
  - File download
  - Content formatting

### 3. **DTO Validation Tests**
- ✅ **CreateRoleDto** (`create-role.dto.spec.ts`)
  - Required field validation
  - String length validation
  - UUID validation for permissionIds
- ✅ **UpdateRoleDto** (`update-role.dto.spec.ts`)
  - Optional field validation
  - Partial updates
  - Validation rules
- ✅ **UpdateRoleStatusDto** (`update-role-status.dto.spec.ts`)
  - Boolean validation
  - Required status field
- ✅ **ExportRolesCsvDto** (`export-roles-csv.dto.spec.ts`)
  - Mutually exclusive validation
  - Export options validation

### 4. **Integration Tests** (`roles.integration.spec.ts`)
- ✅ **Complete Workflows**
  - Full CRUD cycle
  - Status management flow
  - Permission assignment
- ✅ **Database Interactions**
  - Repository operations
  - Transaction handling
  - Data persistence
- ✅ **Error Scenarios**
  - Duplicate names
  - Non-existent records
  - Validation failures

## 🚀 Running Tests

### Run All Roles Tests
```bash
npm run test:roles
```

### Run Tests in Watch Mode
```bash
npm run test:roles:watch
```

### Run Tests with Coverage
```bash
npm run test:roles:cov
```

### Run Specific Test Files
```bash
# Service tests only
npm test -- --testPathPattern=roles.service.spec.ts

# Controller tests only
npm test -- --testPathPattern=roles.controller.spec.ts

# DTO tests only
npm test -- --testPathPattern="dto.*\.spec\.ts"

# Integration tests only
npm test -- --testPathPattern=roles.integration.spec.ts
```

### Run Tests with Verbose Output
```bash
npm test -- --testPathPattern=roles --verbose
```

## 📊 Test Utilities

### Global Test Utilities
The test setup provides global utilities for creating mock objects:

```typescript
// Create mock role
const mockRole = global.testUtils.createMockRole({
  name: 'Custom Role',
  status: false
});

// Create mock permission
const mockPermission = global.testUtils.createMockPermission({
  name: 'custom_permission',
  module: 'Custom'
});

// Create mock DTOs
const createDto = global.testUtils.createMockCreateRoleDto({
  name: 'Test Role'
});
```

### Mock Repositories
All tests use mocked repositories to ensure isolation:

```typescript
const mockRoleRepository = {
  create: jest.fn(),
  save: jest.fn(),
  findOne: jest.fn(),
  find: jest.fn(),
  delete: jest.fn(),
  createQueryBuilder: jest.fn(),
};
```

## 🔧 Test Configuration

### Jest Configuration
Tests use the following configuration:
- **Environment**: Node.js
- **Timeout**: 10 seconds
- **Coverage**: HTML, LCOV, and text reports
- **Setup**: Automatic mock clearing and restoration

### Database Setup
Integration tests require:
- PostgreSQL test database
- Proper environment variables
- Database migrations run

## 🐛 Debugging Tests

### Enable Debug Logging
```bash
npm test -- --testPathPattern=roles --verbose --detectOpenHandles
```

### Run Single Test
```bash
npm test -- --testNamePattern="should create a role successfully"
```

### Debug with Node Inspector
```bash
npm run test:debug -- --testPathPattern=roles
```

## 📈 Coverage Reports

After running tests with coverage, view reports at:
- **HTML Report**: `coverage/roles/index.html`
- **LCOV Report**: `coverage/roles/lcov.info`
- **Console Output**: Coverage summary in terminal

## 🎯 Test Best Practices

### 1. **Isolation**
- Each test is independent
- Database is cleaned between tests
- Mocks are reset after each test

### 2. **Descriptive Names**
- Test names describe the scenario
- Clear expectations in assertions
- Meaningful error messages

### 3. **Comprehensive Coverage**
- Happy path scenarios
- Error conditions
- Edge cases
- Boundary conditions

### 4. **Maintainability**
- Reusable test utilities
- Clear test structure
- Minimal code duplication

## 🔄 Continuous Integration

These tests are designed to run in CI/CD pipelines:

```yaml
# Example GitHub Actions
- name: Run Roles Tests
  run: npm run test:roles:cov
```

## 📝 Adding New Tests

When adding new functionality to the roles module:

1. **Update existing tests** to cover new features
2. **Add new test cases** for edge cases
3. **Update integration tests** for end-to-end scenarios
4. **Update documentation** to reflect changes

### Test Template
```typescript
describe('New Feature', () => {
  it('should handle normal case', async () => {
    // Arrange
    const input = { /* test data */ };
    
    // Act
    const result = await service.newFeature(input);
    
    // Assert
    expect(result).toEqual(expectedOutput);
  });

  it('should handle error case', async () => {
    // Arrange
    const invalidInput = { /* invalid data */ };
    
    // Act & Assert
    await expect(service.newFeature(invalidInput))
      .rejects.toThrow(ExpectedError);
  });
});
```

## 🎉 Success Criteria

Tests are considered successful when:
- ✅ All tests pass
- ✅ Coverage > 90%
- ✅ No flaky tests
- ✅ Clear error messages
- ✅ Fast execution (< 30 seconds)

---

**Last Updated**: January 2024
**Test Framework**: Jest
**Coverage Tool**: Istanbul 