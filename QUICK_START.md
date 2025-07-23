# Quick Start Guide - Stellar LMS Backend

## 🚀 Essential Commands

### Development
```bash
# Install dependencies
npm install

# Start development server
npm run start:dev

# Build for production
npm run build

# Start production server
npm run start:prod
```

### Database Management
```bash
# Run migrations
npm run migration:run

# Generate new migration
npm run migration:generate -- src/migrations/MigrationName

# Revert last migration
npm run migration:revert
```

### Testing
```bash
# Run unit tests
npm run test:unit

# Run unit tests with coverage
npm run test:unit:cov

# Run e2e tests
npm run test:e2e

# Run all tests
npm run test:all

# Custom test runner
cd test && node run-tests.js
```

### Code Quality
```bash
# Lint code
npm run lint

# Format code
npm run format

# Generate documentation
npm run docs

# Serve documentation
npm run docs:serve
```

## 📋 Environment Setup

### Required Environment Variables
```env
# Database
DB_HOST=localhost
DB_PORT=5432
DB_USERNAME=postgres
DB_PASSWORD=your_password
DB_DATABASE=stellar_lms

# JWT
JWT_SECRET=your_jwt_secret_key
JWT_EXPIRES_IN=24h

# Email (choose one)
EMAIL_PROVIDER=mailtrap
MAILTRAP_HOST=smtp.mailtrap.io
MAILTRAP_PORT=2525
MAILTRAP_USER=your_user
MAILTRAP_PASS=your_pass

# OR
EMAIL_PROVIDER=sendgrid
SENDGRID_API_KEY=your_api_key

# Google OAuth
GOOGLE_CLIENT_ID=your_client_id
GOOGLE_CLIENT_SECRET=your_client_secret
GOOGLE_CALLBACK_URL=http://localhost:3000/auth/google/callback
```

## 🏗️ Project Structure Quick Reference

```
src/
├── modules/
│   ├── auth/          # Authentication & OAuth
│   ├── users/         # User management
│   ├── roles/         # Role management
│   └── permissions/   # Permission management
├── common/            # Shared utilities
├── migrations/        # Database migrations
└── scripts/          # Utility scripts

test/
├── modules/          # Unit tests
├── jest-unit-only.json
└── run-tests.js
```

## 🔑 Key API Endpoints

### Authentication
- `POST /auth/login` - User login
- `GET /auth/google` - Google OAuth
- `GET /auth/google/callback` - OAuth callback

### Users
- `POST /users` - Create user
- `GET /users` - Get all users
- `GET /users/:id` - Get user by ID
- `PUT /users/:id` - Update user
- `DELETE /users/:id` - Delete user
- `POST /users/:id/reset-password` - Reset password

### Roles
- `POST /roles` - Create role
- `GET /roles` - Get all roles
- `GET /roles/:id` - Get role by ID
- `PUT /roles/:id` - Update role
- `DELETE /roles/:id` - Delete role

### Permissions
- `POST /permissions` - Create permission
- `GET /permissions` - Get all permissions
- `GET /permissions/:id` - Get permission by ID
- `PUT /permissions/:id` - Update permission
- `DELETE /permissions/:id` - Delete permission

## 🧪 Testing Quick Reference

### Test Structure
```
test/modules/
├── auth/
│   └── auth.controller.spec.ts
├── users/
│   ├── users.controller.spec.ts
│   └── user-utils.service.spec.ts
├── roles/
└── permissions/
```

### Running Tests
```bash
# All unit tests
npm run test:unit

# Specific test file
cd test
npx jest --config jest-unit-only.json modules/auth/auth.controller.spec.ts

# With coverage
npm run test:unit:cov

# Custom runner
cd test && node run-tests.js
```

## 🗄️ Database Quick Reference

### Migration Commands
```bash
# Run migrations
npm run typeorm -- migration:run -d data-source.ts

# Generate migration
npm run migration:generate -- src/migrations/AddFeature

# Revert migration
npm run migration:revert
```

### Key Tables
- `lms_user` - User accounts
- `role` - User roles
- `permission` - System permissions
- `user_roles` - User-role relationships
- `user_permissions` - User-permission relationships
- `role_permissions` - Role-permission relationships

## 🔧 Development Workflow

1. **Setup Environment**
   ```bash
   npm install
   cp .env.example .env
   # Edit .env file
   ```

2. **Database Setup**
   ```bash
   createdb stellar_lms
   npm run migration:run
   ```

3. **Start Development**
   ```bash
   npm run start:dev
   ```

4. **Make Changes**
   - Add new modules in `src/modules/`
   - Create migrations for database changes
   - Add tests in `test/modules/`

5. **Test Changes**
   ```bash
   npm run test:unit
   npm run lint
   npm run format
   ```

## 🚨 Common Issues & Solutions

### Module Resolution Errors
- Ensure TypeScript paths are configured correctly
- Check `tsconfig.json` for path mappings
- Use relative imports in test files

### Database Connection Issues
- Verify PostgreSQL is running
- Check environment variables
- Ensure database exists: `createdb stellar_lms`

### Test Failures
- Clear Jest cache: `npx jest --clearCache`
- Check test configuration in `jest-unit-only.json`
- Verify mock implementations

### Migration Issues
- Check database connection
- Verify migration files are in correct location
- Use `npm run migration:show` to check status

## 📞 Support

- **Documentation**: Check `docs/` folder
- **Issues**: Create GitHub issue
- **Tests**: Run `npm run test:unit` for unit tests
- **API Docs**: Run `npm run docs:serve` for interactive docs

---

**For detailed information, see the main README.md file.** 