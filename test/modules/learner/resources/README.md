# Learner Resources Module Tests

This directory contains comprehensive unit and integration tests for the Learner Resources module, covering all the functionality we've implemented for learners to interact with resources.

## 📁 Test Structure

```
test/modules/learner/resources/
├── learner-resources.service.spec.ts      # Service layer unit tests
├── learner-resources.controller.spec.ts   # Controller layer unit tests
├── dto/
│   └── resource-interaction.dto.spec.ts  # CreateResourceInteractionDto validation tests
├── learner-resources.integration.spec.ts  # End-to-end integration tests
└── README.md                              # This documentation
```

## 🧪 Test Coverage

### 1. **Learner Resources Service Tests** (`learner-resources.service.spec.ts`)
- ✅ **Resource Retrieval Operations**
  - Find all resources with pagination
  - Find resource by ID
  - Apply search filters
  - Apply category filters
  - Handle favorites filter
- ✅ **User Interaction Management**
  - Toggle like/dislike/favorite interactions
  - Create new interactions
  - Toggle existing interactions
  - Handle interaction validation
- ✅ **Resource Metadata**
  - Get all resource categories
  - Get resource attachments with URLs
  - Increment view/download counts
- ✅ **Resource Package Download**
  - Generate PDF content
  - Create ZIP packages
  - Handle file attachments
  - Error handling for missing resources

### 2. **Learner Resources Controller Tests** (`learner-resources.controller.spec.ts`)
- ✅ **HTTP Endpoints**
  - GET `/api/learner/resources` - List resources with filters
  - GET `/api/learner/resources/:id` - Get resource by ID
  - GET `/api/learner/resources/favorites` - Get favorite resources
  - GET `/api/learner/resources/formats` - Get available formats
  - GET `/api/learner/resources/categories` - Get resource categories
  - POST `/api/learner/resources/:id/like` - Like a resource
  - POST `/api/learner/resources/:id/dislike` - Dislike a resource
  - POST `/api/learner/resources/:id/favorite` - Favorite a resource
  - POST `/api/learner/resources/:id/increment-download` - Increment download count
  - GET `/api/learner/resources/:id/download-package` - Download resource package
- ✅ **Request/Response Handling**
  - User authentication
  - DTO validation
  - Response formatting
  - Error handling
- ✅ **Filtering & Pagination**
  - Search functionality
  - Category filtering
  - Favorites filtering
  - Pagination parameters

### 3. **DTO Validation Tests**
- ✅ **CreateResourceInteractionDto** (`resource-interaction.dto.spec.ts`)
  - Required field validation
  - UUID validation for resourceId
  - Enum validation for interactionType
  - All interaction types (LIKE, DISLIKE, FAVORITE, VIEW, DOWNLOAD)
  - Edge case handling (null, undefined, empty strings)

### 4. **Integration Tests** (`learner-resources.integration.spec.ts`)
- ✅ **Complete Workflows**
  - Full resource browsing flow
  - User interaction cycles
  - Resource package download
  - Authentication flow
- ✅ **Database Interactions**
  - Repository operations
  - Data persistence
  - Relationship handling
- ✅ **API Endpoint Testing**
  - HTTP status codes
  - Response body validation
  - Header validation
  - Error responses

## 🚀 Running Tests

### Run All Learner Resources Tests
```bash
npm run test -- --testPathPattern=learner/resources
```

### Run Tests in Watch Mode
```bash
npm run test -- --testPathPattern=learner/resources --watch
```

### Run Specific Test Categories

#### Unit Tests Only
```bash
npm run test:unit -- --testPathPattern=learner/resources
```

#### Integration Tests Only
```bash
npm run test:integration -- --testPathPattern=learner/resources
```

#### Service Tests Only
```bash
npm run test -- --testPathPattern=learner-resources.service.spec.ts
```

#### Controller Tests Only
```bash
npm run test -- --testPathPattern=learner-resources.controller.spec.ts
```

#### DTO Tests Only
```bash
npm run test -- --testPathPattern=resource-interaction.dto.spec.ts
```

## 📊 Test Categories

### **Unit Tests**
- **Service Layer**: Business logic, data processing, error handling
- **Controller Layer**: Request/response handling, parameter validation
- **DTO Validation**: Input validation, type checking, constraint testing

### **Integration Tests**
- **End-to-End**: Complete API workflows
- **Database**: Repository operations, data persistence
- **Authentication**: JWT token handling, user context

## 🔧 Test Configuration

### **Mocking Strategy**
- **Repositories**: Mocked with Jest functions
- **External Services**: Mocked with Jest spies
- **File System**: Mocked for PDF generation and ZIP creation
- **Database**: In-memory SQLite for integration tests

### **Test Data**
- **Users**: Mock user with valid JWT token
- **Resources**: Sample resource with attachments
- **Categories**: Resource categories with proper types
- **Courses**: Associated course data
- **Interactions**: User interaction records

## 🧹 Test Cleanup

### **Before Each Test**
- Clear all database tables
- Reset mock functions
- Seed fresh test data

### **After All Tests**
- Close database connections
- Clean up temporary files
- Restore original mocks

## 📈 Coverage Goals

### **Target Coverage**
- **Lines**: >90%
- **Functions**: >95%
- **Branches**: >85%
- **Statements**: >90%

### **Critical Paths**
- ✅ Resource retrieval with filters
- ✅ User interaction management
- ✅ Resource package generation
- ✅ Authentication and authorization
- ✅ Error handling and validation

## 🐛 Common Test Issues

### **Mocking Challenges**
- **File System Operations**: Use Jest spies for PDF/ZIP generation
- **External Dependencies**: Mock puppeteer and archiver libraries
- **Database Transactions**: Mock repository methods for unit tests

### **Integration Test Setup**
- **Database Connection**: Ensure test database is available
- **JWT Tokens**: Use valid test tokens for authentication
- **File Uploads**: Mock file handling for attachment tests

## 🚀 Performance Considerations

### **Test Execution Time**
- **Unit Tests**: <2 seconds total
- **Integration Tests**: <10 seconds total
- **Full Suite**: <15 seconds total

### **Resource Usage**
- **Memory**: <100MB per test
- **Database**: In-memory SQLite
- **File System**: Temporary files only

## 📝 Best Practices

### **Test Organization**
- Group related tests in describe blocks
- Use descriptive test names
- Follow AAA pattern (Arrange, Act, Assert)

### **Mock Management**
- Reset mocks after each test
- Use appropriate mock implementations
- Verify mock calls for behavior testing

### **Data Management**
- Use unique identifiers for test data
- Clean up after each test
- Avoid test data conflicts

## 🔍 Debugging Tests

### **Running Single Tests**
```bash
npm run test -- --testNamePattern="should return paginated resources"
```

### **Verbose Output**
```bash
npm run test -- --verbose --testPathPattern=learner/resources
```

### **Debug Mode**
```bash
npm run test:debug -- --testPathPattern=learner/resources
```

## 📚 Related Documentation

- [Learner Resources API Documentation](../../../../docs/learner-resources-api.md)
- [Resource Management Guide](../../../../docs/resource-management.md)
- [User Interaction System](../../../../docs/user-interactions.md)
- [File Handling & Attachments](../../../../docs/file-handling.md)

## 🤝 Contributing

When adding new tests:
1. Follow the existing test structure
2. Use descriptive test names
3. Mock external dependencies
4. Test both success and failure scenarios
5. Update this README with new test coverage

## 📞 Support

For test-related issues:
1. Check the test logs for detailed error messages
2. Verify mock configurations
3. Ensure test database is accessible
4. Review test data setup and cleanup
