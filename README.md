# Stellar LMS Backend

A comprehensive Learning Management System (LMS) backend built with NestJS, TypeORM, and PostgreSQL. This project provides a robust API for managing users, roles, permissions, courses, and learning content.

## 🚀 Quick Start

### Prerequisites

- **Node.js**: v18.0.0 or higher
- **npm**: v9.0.0 or higher
- **PostgreSQL**: v14.0.0 or higher
- **TypeScript**: v5.0.0 or higher

### Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd stellar-lms-backend
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Environment Setup**
   ```bash
   # Copy environment template
   cp .env.example .env
   
   # Edit .env with your configuration
   nano .env
   ```

4. **Database Setup**
   ```bash
   # Create PostgreSQL database
   createdb stellar_lms
   
   # Run migrations
   npm run migration:run
   ```

5. **Start the application**
   ```bash
   # Development mode
   npm run start:dev
   
   # Production mode
   npm run start:prod
   ```

## 📁 Project Structure

```
stellar-lms-backend/
├── src/
│   ├── common/                    # Shared utilities and decorators
│   │   ├── decorators/           # Custom decorators
│   │   ├── enums/                # Enumerations
│   │   ├── filters/              # Exception filters
│   │   ├── guards/               # Authentication guards
│   │   ├── interceptors/         # Request/response interceptors
│   │   └── strategies/           # Passport strategies
│   ├── config/                   # Configuration files
│   ├── modules/                  # Feature modules
│   │   ├── auth/                 # Authentication module
│   │   ├── users/                # User management module
│   │   ├── roles/                # Role management module
│   │   └── permissions/          # Permission management module
│   ├── migrations/               # Database migrations
│   ├── scripts/                  # Utility scripts
│   ├── app.controller.ts         # Main application controller
│   ├── app.module.ts             # Root application module
│   ├── app.service.ts            # Application service
│   └── main.ts                   # Application entry point
├── test/                         # Test files
│   ├── modules/                  # Module-specific tests
│   ├── jest-unit-only.json       # Unit test configuration
│   ├── jest-e2e.json            # E2E test configuration
│   └── run-tests.js             # Custom test runner
├── docs/                         # API documentation
├── data-source.ts               # TypeORM data source
├── package.json                 # Dependencies and scripts
├── tsconfig.json               # TypeScript configuration
└── README.md                   # This file
```

## 🏗️ Architecture Overview

### Module Structure

The application follows a modular architecture where each feature is organized into its own module:

#### 1. **Auth Module** (`src/modules/auth/`)
- **Purpose**: Handles user authentication and authorization
- **Components**:
  - `AuthController`: Login, OAuth endpoints
  - `AuthService`: Authentication business logic
  - `GoogleStrategy`: Google OAuth integration
  - `JwtStrategy`: JWT token validation

#### 2. **Users Module** (`src/modules/users/`)
- **Purpose**: User management and operations
- **Components**:
  - `UsersController`: User CRUD endpoints
  - `UsersService`: User business logic
  - `UserRepository`: Database operations
  - `UserUtilsService`: Utility functions
  - `EmailService`: Email notifications

#### 3. **Roles Module** (`src/modules/roles/`)
- **Purpose**: Role-based access control
- **Components**:
  - `RolesController`: Role management endpoints
  - `RolesService`: Role business logic
  - `Role`: Role entity

#### 4. **Permissions Module** (`src/modules/permissions/`)
- **Purpose**: Fine-grained permission management
- **Components**:
  - `PermissionsController`: Permission endpoints
  - `PermissionsService`: Permission business logic
  - `Permission`: Permission entity

### Database Entities

#### Core Entities

1. **User** (`src/modules/users/entities/user.entity.ts`)
   - User profile and authentication data
   - Many-to-many relationships with roles and permissions
   - Includes subscription and billing information

2. **Role** (`src/modules/roles/entities/role.entity.ts`)
   - Defines user roles (admin, user, etc.)
   - Many-to-many relationship with permissions

3. **Permission** (`src/modules/permissions/entities/permission.entity.ts`)
   - Fine-grained permissions (users:read, courses:write, etc.)
   - Many-to-many relationship with roles and users

#### LMS Entities

4. **Course** (`tmp/entities/entities/Course.ts`)
   - Learning course information
   - Contains topics and assignments

5. **Topic** (`tmp/entities/entities/Topic.ts`)
   - Course topics and content
   - Belongs to courses

6. **Assignment** (`tmp/entities/entities/Assignment.ts`)
   - Course assignments and assessments
   - Tracks student submissions

7. **Quiz** (`tmp/entities/entities/Quiz.ts`)
   - Interactive quizzes and tests
   - Question management

8. **Resource** (`tmp/entities/entities/Resource.ts`)
   - Learning resources (files, links, etc.)
   - Access control and downloads tracking

## 🔧 Configuration

### Environment Variables

Create a `.env` file in the root directory:

```env
# Database Configuration
DB_HOST=localhost
DB_PORT=5432
DB_USERNAME=postgres
DB_PASSWORD=your_password
DB_DATABASE=stellar_lms

# JWT Configuration
JWT_SECRET=your_jwt_secret_key
JWT_EXPIRES_IN=24h

# Email Configuration
EMAIL_PROVIDER=mailtrap  # or sendgrid
MAILTRAP_HOST=smtp.mailtrap.io
MAILTRAP_PORT=2525
MAILTRAP_USER=your_mailtrap_user
MAILTRAP_PASS=your_mailtrap_pass

# SendGrid Configuration (if using SendGrid)
SENDGRID_API_KEY=your_sendgrid_api_key

# Google OAuth Configuration
GOOGLE_CLIENT_ID=your_google_client_id
GOOGLE_CLIENT_SECRET=your_google_client_secret
GOOGLE_CALLBACK_URL=http://localhost:3000/auth/google/callback

# Application Configuration
PORT=3000
NODE_ENV=development
```

### TypeScript Configuration

The project uses TypeScript with the following key configurations:

- **Target**: ES2023
- **Module**: CommonJS
- **Decorators**: Enabled
- **Strict Mode**: Enabled
- **Path Mapping**: Configured for absolute imports

## 🗄️ Database Management

### Migrations

The project uses TypeORM for database migrations.

#### Creating Migrations

```bash
# Generate a new migration
npm run migration:generate -- src/migrations/MigrationName

# Example
npm run migration:generate -- src/migrations/AddUserStatus
```

#### Running Migrations

```bash
# Run all pending migrations
npm run typeorm -- migration:run -d data-source.ts

# Revert last migration
npm run migration:revert
```

#### Migration Commands

| Command | Description |
|---------|-------------|
| `npm run typeorm -- migration:run -d data-source.ts` | Run all pending migrations |
| `npm run migration:revert` | Revert the last migration |
| `npm run migration:generate -- src/migrations/Name` | Generate new migration |
| `npm run migration:show` | Show migration status |

### Database Schema

The database follows a normalized structure with the following key tables:

- `lms_user`: User accounts and profiles
- `role`: User roles
- `permission`: System permissions
- `user_roles`: Many-to-many user-role relationship
- `user_permissions`: Many-to-many user-permission relationship
- `role_permissions`: Many-to-many role-permission relationship
- `course`: Learning courses
   - `course_progress`: User enrollment and progress tracking
   - `exam_bookings`: User exam timeslot bookings and scheduling

## 🧪 Testing

### Test Structure

Tests are organized in the `test/` folder following the module structure:

```
test/
├── modules/
│   ├── auth/
│   │   └── auth.controller.spec.ts
│   ├── users/
│   │   ├── users.controller.spec.ts
│   │   └── user-utils.service.spec.ts
│   ├── roles/
│   └── permissions/
├── jest-unit-only.json
├── jest-e2e.json
└── run-tests.js
```

### Running Tests

#### Unit Tests

```bash
# Run all unit tests
npm run test:unit

# Run unit tests with coverage
npm run test:unit:cov

# Run unit tests in watch mode
npm run test:unit:watch

# Run specific test file
cd test
npx jest --config jest-unit-only.json modules/auth/auth.controller.spec.ts
```

#### E2E Tests

```bash
# Run end-to-end tests
npm run test:e2e
```

#### All Tests

```bash
# Run both unit and e2e tests
npm run test:all
```

#### Custom Test Runner

```bash
# Use the custom test runner
cd test
node run-tests.js
```

### Test Configuration

- **Unit Tests**: Use `jest-unit-only.json` configuration
- **E2E Tests**: Use `jest-e2e.json` configuration
- **Coverage**: Generated in `coverage/` folder
- **Mocking**: External services and databases are mocked

### Test Categories

1. **Controller Tests**: HTTP request/response handling
2. **Service Tests**: Business logic validation
3. **Utility Tests**: Helper function validation
4. **Integration Tests**: Module interaction testing

## 🚀 Development

### Available Scripts

| Script | Description |
|--------|-------------|
| `npm run start` | Start the application |
| `npm run start:dev` | Start in development mode with hot reload |
| `npm run start:debug` | Start in debug mode |
| `npm run start:prod` | Start in production mode |
| `npm run build` | Build the application |
| `npm run test` | Run default tests |
| `npm run test:unit` | Run unit tests |
| `npm run test:e2e` | Run e2e tests |
| `npm run test:cov` | Run tests with coverage |
| `npm run lint` | Run ESLint |
| `npm run format` | Format code with Prettier |
| `npm run docs` | Generate API documentation |
| `npm run docs:serve` | Serve API documentation |

### Development Workflow

1. **Feature Development**
   ```bash
   # Create new module
   npm run gen:module -- users
   
   # Start development server
   npm run start:dev
   ```

2. **Database Changes**
   ```bash
   # Generate migration
   npm run migration:generate -- src/migrations/FeatureName
   
   # Run migration
   npm run typeorm -- migration:run -d data-source.ts
   ```

3. **Testing**
   ```bash
   # Run tests
   npm run test:unit
   
   # Check coverage
   npm run test:unit:cov
   ```

4. **Code Quality**
   ```bash
   # Lint code
   npm run lint
   
   # Format code
   npm run format
   ```

## 📚 API Documentation

### Authentication Endpoints

#### POST `/auth/login`
User login with email and password.

**Request:**
```json
{
  "email": "user@example.com",
  "password": "password123"
}
```

**Response:**
```json
{
  "userId": "uuid",
  "username": "user",
  "email": "user@example.com",
  "roles": ["user"],
  "permissions": ["read"],
  "access_token": "jwt_token"
}
```

#### GET `/auth/google`
Initiate Google OAuth login.

#### GET `/auth/google/callback`
Google OAuth callback endpoint.

### User Management Endpoints

#### POST `/users`
Create a new user.

#### GET `/users`
Get all users (admin only).

#### GET `/users/:id`
Get user by ID.

#### PUT `/users/:id`
Update user information.

#### DELETE `/users/:id`
Delete user (admin only).

#### POST `/users/:id/reset-password`
Reset user password and send email.

#### POST `/users/export-csv`
Export users to CSV file (specific users by IDs or all users).

### Exam Management Endpoints

The exam module supports three types of exams with different workflows:

#### **Practicum Exams** (4 tabs: Exam Details, Assessment, Rubrics, Preview & Publish)
#### **Proctored Exams** (3 tabs: Exam Details, Questions, Preview & Publish)  
#### **Practice Assignment Exams** (3 tabs: Exam Details, Questions, Preview & Publish)

#### POST `/exams`
Create a new exam (Practicum, Proctored, or Practice Assignment).

#### GET `/exams`
Get all exams with filtering and pagination (supports exam type filtering).

#### GET `/exams/:id`
Get exam by ID with all details.

#### PATCH `/exams/:id`
Update exam details (draft exams only).

#### DELETE `/exams/:id`
Delete exam.

#### POST `/exams/:id/questions`
Add question to exam (supports difficulty levels for Proctored/Practice exams).

#### PATCH `/exams/questions/:questionId`
Update question.

#### DELETE `/exams/questions/:questionId`
Remove question from exam.

#### POST `/exams/:id/rubrics`
Add rubric to exam (Practicum exams only).

#### PATCH `/exams/rubrics/:rubricId`
Update rubric (Practicum exams only).

#### DELETE `/exams/rubrics/:rubricId`
Remove rubric from exam (Practicum exams only).

#### POST `/exams/:id/publish`
Publish or schedule exam (validates exam type specific requirements).

### Learner Course Enrollment Endpoints

#### GET `/learner/resources/courses`
Get list of courses the authenticated learner is enrolled in.

**Query Parameters:**
- `search` (string, optional): Search by course title or description

**Response:**
```json
[
  {
    "courseId": "uuid",
    "title": "Introduction to JavaScript",
    "imageUrl": "https://example.com/course-images/js-intro.jpg"
  }
]
```

#### GET `/learner/resources/courses/:courseId`
Get detailed information about a specific enrolled course.

**Response:**
```json
{
  "courseId": "uuid",
  "title": "Introduction to JavaScript",
  "description": "Learn JavaScript fundamentals...",
  "imageUrl": "https://example.com/course-images/js-intro.jpg",
  "duration": 120,
  "level": "beginner",
  "language": "English"
}
```

### Exam Timeslot Endpoints

#### GET `/exams/timeslots/course/:courseId`
Get all available exam timeslots for a specific course.

**Response:**
```json
[
  {
    "examId": "uuid",
    "examTitle": "Introduction to JavaScript Final Exam",
    "examType": "proctored",
    "timeslots": [
      {
        "timeslotId": "uuid",
        "startTime": "2025-08-20T09:00:00.000Z",
        "endTime": "2025-08-20T11:00:00.000Z",
        "maxCapacity": 30,
        "currentBookings": 5,
        "availableSpots": 25,
        "status": "available"
      }
    ]
  }
]
```

#### GET `/exams/:examId/timeslots`
Get timeslots for a specific exam.

### Exam Booking Endpoints

#### POST `/exams/bookings`
Book an exam timeslot for the authenticated user.

**Request Body:**
```json
{
  "courseId": "uuid",
  "examId": "uuid", 
  "timeslotId": "uuid",
  "bookingDetails": {
    "specialRequirements": "Extra time needed"
  }
}
```

**Response:**
```json
{
  "bookingId": "uuid",
  "userId": "uuid",
  "courseId": "uuid",
  "examId": "uuid",
  "timeslotId": "uuid",
  "status": "booked",
  "bookingDate": "2025-08-20T10:30:00.000Z",
  "exam": {
    "examId": "uuid",
    "title": "JavaScript Final Exam",
    "examType": "proctored"
  },
  "timeslot": {
    "timeslotId": "uuid",
    "startTime": "2025-08-25T09:00:00.000Z",
    "endTime": "2025-08-25T11:00:00.000Z"
  }
}
```

#### GET `/exams/bookings/upcoming`
Get upcoming booked exams for the authenticated user. Only shows exams where time has not passed.

**Description:**
- **Future dates**: Shows all exams on future dates
- **Today's exams**: Only shows exams where the start time hasn't passed yet
- **Example**: If it's 2 PM today and you have a 3 PM exam, it will show. If you have a 9 AM exam, it won't show.

**Query Parameters:**
- `courseId` (optional): Filter by specific course ID
- `examTitle` (optional): Search by exam title (partial match)
- `courseTitle` (optional): Search by course title (partial match)

**Examples:**
```http
GET /exams/bookings/upcoming?courseId=123&examTitle=javascript
GET /exams/bookings/upcoming?courseTitle=database
```

**Response:** Array of upcoming exam bookings with computed permissions (canStart, canCancel, canReschedule)

#### GET `/exams/bookings/past`
Get past/completed booked exams for the authenticated user.

**Description:**
- **Completed exams**: Status = 'completed'
- **Cancelled exams**: Status = 'cancelled' 
- **No-show exams**: Status = 'no_show'
- **Past time exams**: Booked exams where the scheduled time has already passed

**Query Parameters:**
- `courseId` (optional): Filter by specific course ID
- `examTitle` (optional): Search by exam title (partial match)
- `courseTitle` (optional): Search by course title (partial match)
- `status` (optional): Filter by booking status (comma-separated: completed,cancelled,no_show)

**Examples:**
```http
GET /exams/bookings/past?status=completed,cancelled
GET /exams/bookings/past?courseId=123&status=completed
```

**Response:** Array of past exam bookings with computed permissions (canRetake, canViewResults, canBookAgain)

#### GET `/exams/bookings/:bookingId/available-timeslots`
Get available timeslots for rescheduling a specific exam booking.

**Response:** Current timeslot and list of available alternative timeslots with capacity information

#### PATCH `/exams/bookings/:bookingId/reschedule`
Reschedule an existing exam booking to a different timeslot.

**Description:**
- No time restrictions - can reschedule anytime
- Allows rescheduling for any booking status (booked, cancelled, completed, etc.)
- Automatically handles capacity updates for old and new timeslots
- Prevents overlapping timeslot conflicts

**Request Body:**
```json
{
  "newTimeslotId": "uuid-of-new-timeslot"
}
```

**Response:** Updated booking with new timeslot information

#### GET `/exams/bookings/my`
Get all exam bookings for the authenticated user.

**Query Parameters:**
- `courseId` (optional): Filter bookings by course

**Response:**
```json
[
  {
    "bookingId": "uuid",
    "status": "booked",
    "bookingDate": "2025-08-20T10:30:00.000Z",
    "exam": {
      "examId": "uuid", 
      "title": "JavaScript Final Exam",
      "examType": "proctored"
    },
    "timeslot": {
      "timeslotId": "uuid",
      "startTime": "2025-08-25T09:00:00.000Z",
      "endTime": "2025-08-25T11:00:00.000Z"
    },
    "course": {
      "courseId": "uuid",
      "title": "Introduction to JavaScript"
    }
  }
]
```

#### DELETE `/exams/bookings/:bookingId`
Cancel an exam booking (must be more than 24 hours before exam).

**Authentication:** All booking endpoints require JWT authentication and `learner` role.

> 📖 **Detailed Documentation:** See [Learner Course API Documentation](docs/api/learner-courses.md) for complete usage guide, examples, and frontend integration patterns.

### Role Management Endpoints

#### POST `/roles`
Create a new role with permissions.

#### GET `/roles`
Get all roles with filtering and pagination.
- **Query Parameters:**
  - `page` (optional): Page number (default: 1)
  - `limit` (optional): Items per page (default: 10)
  - `search` (optional): Search in name and description
  - `status` (optional): Filter by status (true = active, false = inactive)
  - `name` (optional): Filter by role name

#### GET `/roles/:id`
Get a specific role by ID.

#### PATCH `/roles/:id`
Update a role and its permissions.

#### PATCH `/roles/:id/status`
Toggle role status (activate/deactivate).

#### DELETE `/roles/:id`
Delete a role.

### Permission Management Endpoints

#### POST `/permissions`
Create a new permission.

#### GET `/permissions`
Get all permissions.

#### GET `/permissions/:id`
Get permission by ID.

#### PUT `/permissions/:id`
Update permission.

#### DELETE `/permissions/:id`
Delete permission.

## 🔐 Security

### Authentication

- **JWT Tokens**: Used for API authentication
- **Google OAuth**: Social login integration
- **Password Hashing**: bcrypt for password security
- **Session Management**: JWT-based sessions

### Authorization

- **Role-Based Access Control (RBAC)**: User roles determine access levels
- **Permission-Based Access Control**: Fine-grained permissions
- **Guards**: Route-level access control
- **Decorators**: Method-level authorization

### Security Features

- **Input Validation**: Class-validator for request validation
- **SQL Injection Protection**: TypeORM parameterized queries
- **CORS Configuration**: Cross-origin request handling
- **Rate Limiting**: Request throttling (configurable)
- **Helmet**: Security headers

## 📦 Dependencies

### Core Dependencies

- **@nestjs/common**: NestJS core framework
- **@nestjs/typeorm**: TypeORM integration
- **@nestjs/jwt**: JWT authentication
- **@nestjs/passport**: Passport authentication
- **typeorm**: Database ORM
- **pg**: PostgreSQL driver
- **bcrypt**: Password hashing
- **class-validator**: Input validation
- **class-transformer**: Object transformation

### Development Dependencies

- **@nestjs/testing**: Testing utilities
- **jest**: Testing framework
- **supertest**: HTTP testing
- **@types/jest**: Jest TypeScript types
- **eslint**: Code linting
- **prettier**: Code formatting
- **compodoc**: API documentation

## 🚀 Deployment

### Production Build

```bash
# Build the application
npm run build

# Start production server
npm run start:prod
```

### Docker Deployment

```dockerfile
FROM node:18-alpine

WORKDIR /app

COPY package*.json ./
RUN npm ci --only=production

COPY dist ./dist

EXPOSE 3000

CMD ["node", "dist/main"]
```

### Environment Variables for Production

```env
NODE_ENV=production
PORT=3000
DB_HOST=your_db_host
DB_PORT=5432
DB_USERNAME=your_db_user
DB_PASSWORD=your_db_password
DB_DATABASE=stellar_lms
JWT_SECRET=your_secure_jwt_secret
```

## 🤝 Contributing

### Development Setup

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests for new features
5. Run the test suite
6. Submit a pull request

### Code Standards

- Follow TypeScript best practices
- Use ESLint and Prettier
- Write comprehensive tests
- Document new features
- Follow the existing module structure

### Testing Requirements

- Unit tests for all new features
- E2E tests for critical user flows
- Maintain >90% code coverage
- All tests must pass before merging

## 📄 License

This project is licensed under the MIT License - see the LICENSE file for details.

## 🆘 Support

For support and questions:

1. Check the documentation in the `docs/` folder
2. Review existing issues on GitHub
3. Create a new issue with detailed information
4. Contact the development team

## 🔄 Version History

- **v1.0.0**: Initial release with user management and authentication
- **v1.1.0**: Added role-based access control
- **v1.2.0**: Implemented permission system
- **v1.3.0**: Added comprehensive testing suite
- **v1.4.0**: Enhanced API documentation and security features

---

**Built with ❤️ using NestJS and TypeScript**
