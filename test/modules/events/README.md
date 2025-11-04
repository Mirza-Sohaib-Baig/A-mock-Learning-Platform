# Events Module Tests

This directory contains comprehensive unit and integration tests for the Events module, following the same pattern as the courses and exams modules.

## 📁 Test Structure

```
test/modules/events/
├── events.service.spec.ts          # Service layer unit tests
├── events.controller.spec.ts       # Controller layer unit tests
├── dto/
│   └── create-event.dto.spec.ts   # CreateEventDto validation tests
├── events.integration.spec.ts      # End-to-end integration tests
└── README.md                       # This documentation
```

## 🎯 Test Coverage

### 1. **Events Service Tests** (`events.service.spec.ts`)
- ✅ **Event CRUD Operations**
  - Create event with/without optional fields
  - Read event by ID
  - Update event details
  - Delete event
- ✅ **Event Listing & Filtering**
  - List all events
  - Filter by type (coach, webinar, group_coaching)
  - Filter by hostRole (learner, instructor, company_admin)
  - Filter by status (published, completed, cancelled)
  - Search by query string
  - Filter upcoming events
  - Pagination (limit/offset)
- ✅ **User Registration Status**
  - Include registration status for authenticated users
  - Handle guest users (no registration data)
  - Map registration status to response
- ✅ **Error Handling**
  - Event not found
  - Validation errors
  - Default values (currency, registrationRequired)

### 2. **Events Controller Tests** (`events.controller.spec.ts`)
- ✅ **HTTP Endpoints**
  - POST `/events` - Create event
  - GET `/events` - List events with filters
  - GET `/events/:id` - Get event by ID
  - PATCH `/events/:id` - Update event
  - DELETE `/events/:id` - Delete event
- ✅ **Request/Response Handling**
  - Query parameter parsing (type, hostRole, status, q, limit, offset, upcoming)
  - User authentication (extract userId from req.user)
  - Response formatting
  - Error handling

### 3. **DTO Validation Tests** (`create-event.dto.spec.ts`)
- ✅ **Required Fields**
  - title (1-200 characters)
  - type (EventType enum)
  - hostName (1-120 characters)
  - hostRole (HostRole enum)
  - startTime (ISO8601 format)
  - endTime (ISO8601 format)
- ✅ **Optional Fields**
  - description
  - hostId (UUID validation)
  - meetingLink (max 255 characters)
  - capacity (positive integer)
  - priceCents (integer)
  - currency (3 characters)
  - registrationRequired (boolean)
  - visibility (EventVisibility enum)
  - status (EventStatus enum)
- ✅ **Enum Validation**
  - EventType: coach, webinar, group_coaching
  - HostRole: learner, instructor, company_admin
  - EventStatus: published, completed, cancelled
  - EventVisibility: public, org, private

### 4. **Integration Tests** (`events.integration.spec.ts`)
- ✅ **Complete Workflows**
  - Full CRUD cycle
  - Event registration creation and updates
  - Registration status tracking
- ✅ **Database Interactions**
  - Repository operations
  - Relationship handling (Event -> EventRegistration)
  - Cascade deletion
  - Data persistence
- ✅ **Filtering & Querying**
  - Filter by type, hostRole, status
  - Filter upcoming events
  - Search functionality
- ✅ **Error Scenarios**
  - Non-existent records
  - Validation failures

## 🎯 Test Best Practices

### 1. **Isolation**
- Each test is independent
- Database is cleaned between tests
- Mocks are reset after each test

### 2. **Comprehensive Coverage**
- Happy path scenarios
- Error conditions
- Edge cases
- Relationship handling (events and registrations)
- User-specific data (registration status)

### 3. **Maintainability**
- Reusable test utilities
- Clear test structure
- Descriptive test names
- Follows existing module patterns

## 🔄 Continuous Integration

These tests are designed to run in CI/CD pipelines and provide comprehensive coverage of the events module functionality, including:
- Event management (CRUD)
- User registration tracking
- Filtering and search capabilities
- Authentication-aware responses

