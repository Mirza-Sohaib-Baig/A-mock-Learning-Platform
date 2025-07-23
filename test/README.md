# Test Suite Documentation

## Overview
This folder contains all the test cases for the Stellar LMS Backend APIs, organized by modules.

## Folder Structure
```
test/
├── modules/
│   ├── auth/
│   │   └── auth.controller.spec.ts
│   └── users/
│       ├── users.controller.spec.ts
│       └── user-utils.service.spec.ts
├── jest-unit.json          # Jest configuration for unit tests (legacy)
├── jest-unit-only.json     # Jest configuration for unit tests only
├── jest-e2e.json          # Jest configuration for e2e tests
├── jest.setup.ts          # Jest setup file
├── run-tests.js           # Custom test runner
└── README.md              # This file
```

## Test Files

### Authentication Module
- **`modules/auth/auth.controller.spec.ts`** - Tests for AuthController endpoints
  - Login API tests
  - Google OAuth tests
  - Error handling tests

### Users Module
- **`modules/users/users.controller.spec.ts`** - Tests for UsersController endpoints
  - User CRUD operations
  - Admin user creation
  - Password reset functionality
  - User status management
- **`modules/users/user-utils.service.spec.ts`** - Tests for UserUtilsService
  - Name splitting logic
  - Username generation
  - Password generation

## Running Tests

### From Project Root (Recommended)

#### Run All Unit Tests
```bash
npm run test:unit
```

#### Run Unit Tests with Coverage
```bash
npm run test:unit:cov
```

#### Run Unit Tests in Watch Mode
```bash
npm run test:unit:watch
```

#### Run All Tests (Unit + E2E)
```bash
npm run test:all
```

### From Test Folder

#### Using Custom Test Runner
```bash
cd test
node run-tests.js
```

#### Using Jest Directly
```bash
cd test
npx jest --config jest-unit-only.json
```

#### Run Specific Test File
```bash
cd test
npx jest --config jest-unit-only.json modules/auth/auth.controller.spec.ts
```

#### Run Tests with Coverage
```bash
cd test
npx jest --config jest-unit-only.json --coverage
```

### Available Commands

| Command | Description |
|---------|-------------|
| `npm run test:unit` | Run all unit tests |
| `npm run test:unit:watch` | Run unit tests in watch mode |
| `npm run test:unit:cov` | Run unit tests with coverage |
| `npm run test:e2e` | Run end-to-end tests |
| `npm run test:all` | Run all tests (unit + e2e) |
| `npm test` | Run default tests (from src folder) |

## Test Configuration

### Jest Unit Configuration (`jest-unit-only.json`)
- **Test Pattern**: `modules/.*\\.spec\\.ts$` files (only unit tests)
- **Root Directory**: Test folder
- **Coverage**: Enabled with Istanbul
- **Module Mapping**: Maps `src/` to source files
- **Setup**: Uses `jest.setup.ts` for global configuration

### Jest Setup (`jest.setup.ts`)
- **Environment Variables**: Sets test environment
- **Timeout**: 10 seconds global timeout
- **Console Mocking**: Reduces noise in test output
- **Reflect Metadata**: Required for TypeORM decorators

## Test Categories

### 1. Controller Tests
- HTTP request/response handling
- Input validation
- Error responses
- Service method calls

### 2. Service Tests
- Business logic validation
- Database operations (mocked)
- External service integration
- Error handling

### 3. Utility Tests
- Helper function validation
- Edge case handling
- Input/output validation

## Coverage Goals

- **Line Coverage**: >90%
- **Branch Coverage**: >85%
- **Function Coverage**: >95%

## Adding New Tests

### 1. Create Test File
```bash
# Create test file in appropriate module folder
touch test/modules/your-module/your-service.spec.ts
```

### 2. Follow Naming Convention
- Use `.spec.ts` extension
- Place in `test/modules/[module-name]/` folder
- Name should match the service/controller being tested

### 3. Test Structure
```typescript
import { Test, TestingModule } from '@nestjs/testing';
import { YourService } from '../../../src/modules/your-module/services/your.service';

describe('YourService', () => {
  let service: YourService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [YourService],
    }).compile();

    service = module.get<YourService>(YourService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('yourMethod', () => {
    it('should do something', async () => {
      // Test implementation
    });
  });
});
```

### 4. Update Test Runner
Add your test file to the `testFiles` array in `run-tests.js`:

```javascript
const testFiles = [
  'modules/auth/auth.controller.spec.ts',
  'modules/users/users.controller.spec.ts',
  'modules/users/user-utils.service.spec.ts',
  'modules/your-module/your-service.spec.ts' // Add your test
];
```

## Best Practices

### 1. Test Isolation
- Each test should be independent
- Use `beforeEach` and `afterEach` hooks
- Clear mocks between tests

### 2. Mocking
- Mock external dependencies
- Mock database operations
- Mock external services

### 3. Test Naming
- Use descriptive test names
- Follow the pattern: "should [expected behavior] when [condition]"

### 4. Coverage
- Test both success and failure scenarios
- Test edge cases
- Test error conditions

### 5. Assertions
- Use specific assertions
- Test return values
- Verify method calls

## Troubleshooting

### Common Issues

#### 1. Module Resolution Errors
```bash
# Ensure TypeScript paths are configured correctly
# Check tsconfig.json for path mappings
```

#### 2. Jest Configuration Issues
```bash
# Verify jest-unit-only.json configuration
# Check module name mapping
```

#### 3. Import Path Issues
```bash
# Use relative paths from test folder
# Example: '../../../src/modules/auth/services/auth.service'
```

#### 4. Test Timeout Issues
```bash
# Increase timeout in jest.setup.ts
jest.setTimeout(30000);
```

### Debug Mode
```bash
# Run tests in debug mode
npm run test:debug
```

## Continuous Integration

### GitHub Actions Example
```yaml
- name: Run Tests
  run: |
    npm run test:unit:cov
    npm run test:e2e
```

### Coverage Reports
- Coverage reports are generated in the `coverage/` folder
- HTML reports available at `coverage/lcov-report/index.html`
- Coverage thresholds can be configured in `jest-unit-only.json`

## Notes

- All tests use Jest as the testing framework
- TypeORM repositories are mocked to avoid database dependencies
- External services (email, etc.) are mocked
- Tests are designed to run quickly and reliably
- Coverage reports are generated automatically 