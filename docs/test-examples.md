# Test Case Examples

## Overview
This document provides examples of the test cases created for the Stellar LMS Backend APIs.

## 1. Authentication Tests

### Login API Test Example
```typescript
describe('login', () => {
  it('should return login response for valid credentials', async () => {
    const loginDto: LoginDto = {
      email: 'john.doe@example.com',
      password: 'correctPassword',
    };

    mockAuthService.validateUser.mockResolvedValue(mockUser);
    mockAuthService.login.mockResolvedValue(mockLoginResponse);

    const result = await controller.login(loginDto);

    expect(mockAuthService.validateUser).toHaveBeenCalledWith(
      loginDto.email,
      loginDto.password,
    );
    expect(mockAuthService.login).toHaveBeenCalledWith(mockUser);
    expect(result).toEqual(mockLoginResponse);
  });

  it('should throw UnauthorizedException for invalid credentials', async () => {
    const loginDto: LoginDto = {
      email: 'john.doe@example.com',
      password: 'wrongPassword',
    };

    mockAuthService.validateUser.mockRejectedValue(
      new UnauthorizedException('Invalid credentials')
    );

    await expect(controller.login(loginDto)).rejects.toThrow(UnauthorizedException);
  });
});
```

## 2. User Management Tests

### User Creation Test Example
```typescript
describe('create', () => {
  it('should create a user successfully', async () => {
    const createUserDto: CreateUserDto = {
      firstName: 'John',
      lastName: 'Doe',
      email: 'john.doe@example.com',
      username: 'john.doe',
      password: 'password123',
      roleIds: ['role-1'],
    };

    const mockRoles = [mockRole];
    mockUserRepository.findOne.mockResolvedValue(null);
    mockRoleRepository.findBy.mockResolvedValue(mockRoles);
    mockUserRepository.create.mockReturnValue(mockUser);
    mockUserRepository.save.mockResolvedValue(mockUser);

    const result = await service.create(createUserDto);

    expect(mockUserRepository.findOne).toHaveBeenCalledWith({
      where: { email: createUserDto.email },
    });
    expect(mockRoleRepository.findBy).toHaveBeenCalledWith({ 
      id: createUserDto.roleIds 
    });
    expect(result).toEqual(mockUser);
  });

  it('should throw ConflictException for duplicate email', async () => {
    const createUserDto: CreateUserDto = {
      firstName: 'John',
      lastName: 'Doe',
      email: 'existing@example.com',
      username: 'john.doe',
      password: 'password123',
    };

    mockUserRepository.findOne.mockResolvedValue(mockUser);

    await expect(service.create(createUserDto)).rejects.toThrow(ConflictException);
  });
});
```

### Password Reset Test Example
```typescript
describe('resetPassword', () => {
  it('should reset user password and send email', async () => {
    const userId = 'test-user-id';
    const mockPassword = 'NewPassword123!';

    mockUserRepository.findOne.mockResolvedValue(mockUser);
    mockUserUtilsService.generatePassword.mockReturnValue(mockPassword);
    mockUserRepository.save.mockResolvedValue(mockUser);
    mockEmailService.sendUserCredentials.mockResolvedValue(true);

    const result = await service.resetPassword(userId);

    expect(mockUserUtilsService.generatePassword).toHaveBeenCalled();
    expect(mockUserRepository.save).toHaveBeenCalledWith({
      ...mockUser,
      password: mockPassword,
    });
    expect(mockEmailService.sendUserCredentials).toHaveBeenCalledWith({
      email: mockUser.email,
      password: mockPassword,
      fullName: 'John Doe',
    });
    expect(result).toEqual({
      user: mockUser,
      password: mockPassword,
    });
  });
});
```

## 3. Role Management Tests

### Role Creation Test Example
```typescript
describe('create', () => {
  it('should create a role with permission IDs', async () => {
    const createRoleDto: CreateRoleDto = {
      name: 'admin',
      permissionIds: ['permission-1', 'permission-2'],
    };

    const mockPermissions = [
      { id: 'permission-1', name: 'users:read' },
      { id: 'permission-2', name: 'users:write' },
    ];

    mockRoleRepository.findOneBy.mockResolvedValue(null);
    mockPermissionRepository.findBy.mockResolvedValue(mockPermissions);
    mockRoleRepository.create.mockReturnValue(mockRole);
    mockRoleRepository.save.mockResolvedValue(mockRole);

    const result = await service.create(createRoleDto);

    expect(mockRoleRepository.findOneBy).toHaveBeenCalledWith({ 
      name: createRoleDto.name 
    });
    expect(mockPermissionRepository.findBy).toHaveBeenCalledWith({ 
      id: createRoleDto.permissionIds 
    });
    expect(result).toEqual(mockRole);
  });
});
```

## 4. Permission Management Tests

### Permission Creation Test Example
```typescript
describe('create', () => {
  it('should create a permission successfully', async () => {
    const createPermissionDto: CreatePermissionDto = {
      name: 'users:read',
    };

    mockPermissionRepository.findOneBy.mockResolvedValue(null);
    mockPermissionRepository.create.mockReturnValue(mockPermission);
    mockPermissionRepository.save.mockResolvedValue(mockPermission);

    const result = await service.create(createPermissionDto);

    expect(mockPermissionRepository.findOneBy).toHaveBeenCalledWith({ 
      name: createPermissionDto.name 
    });
    expect(mockPermissionRepository.create).toHaveBeenCalledWith(createPermissionDto);
    expect(result).toEqual(mockPermission);
  });
});
```

## 5. Utility Service Tests

### Password Generation Test Example
```typescript
describe('generatePassword', () => {
  it('should generate password with required length', () => {
    const password = service.generatePassword();
    expect(password).toHaveLength(12);
  });

  it('should generate different passwords', () => {
    const password1 = service.generatePassword();
    const password2 = service.generatePassword();
    expect(password1).not.toBe(password2);
  });

  it('should contain at least one uppercase letter', () => {
    const password = service.generatePassword();
    expect(password).toMatch(/[A-Z]/);
  });

  it('should contain at least one lowercase letter', () => {
    const password = service.generatePassword();
    expect(password).toMatch(/[a-z]/);
  });

  it('should contain at least one number', () => {
    const password = service.generatePassword();
    expect(password).toMatch(/[0-9]/);
  });

  it('should contain at least one special character', () => {
    const password = service.generatePassword();
    expect(password).toMatch(/[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/);
  });
});
```

### Name Splitting Test Example
```typescript
describe('splitFullName', () => {
  it('should split full name with first and last name', () => {
    const fullName = 'John Doe';
    const result = service.splitFullName(fullName);

    expect(result).toEqual({
      firstName: 'John',
      lastName: 'Doe',
    });
  });

  it('should handle single name', () => {
    const fullName = 'John';
    const result = service.splitFullName(fullName);

    expect(result).toEqual({
      firstName: 'John',
      lastName: '',
    });
  });

  it('should handle multiple names', () => {
    const fullName = 'John Michael Doe';
    const result = service.splitFullName(fullName);

    expect(result).toEqual({
      firstName: 'John',
      lastName: 'Michael Doe',
    });
  });
});
```

## 6. Email Service Tests

### Email Sending Test Example
```typescript
describe('sendUserCredentials', () => {
  it('should send email via mailtrap', async () => {
    const credentials: EmailCredentials = {
      email: 'test@example.com',
      password: 'TestPassword123!',
      fullName: 'Test User',
    };

    mockConfigService.get.mockReturnValue('mailtrap');
    const sendViaMailtrapSpy = jest.spyOn(service as any, 'sendViaMailtrap')
      .mockResolvedValue(true);

    const result = await service.sendUserCredentials(credentials);

    expect(sendViaMailtrapSpy).toHaveBeenCalledWith(credentials);
    expect(result).toBe(true);
  });

  it('should send email via sendgrid', async () => {
    const credentials: EmailCredentials = {
      email: 'test@example.com',
      password: 'TestPassword123!',
      fullName: 'Test User',
    };

    mockConfigService.get.mockReturnValue('sendgrid');
    const sendViaSendGridSpy = jest.spyOn(service as any, 'sendViaSendGrid')
      .mockResolvedValue(true);

    const result = await service.sendUserCredentials(credentials);

    expect(sendViaSendGridSpy).toHaveBeenCalledWith(credentials);
    expect(result).toBe(true);
  });
});
```

## 7. Mock Data Examples

### User Mock Data
```typescript
const mockUser: Partial<User> = {
  userId: 'test-user-id',
  firstName: 'John',
  lastName: 'Doe',
  email: 'john.doe@example.com',
  username: 'john.doe',
  password: '$2b$10$test.hash',
  status: 1,
  dateCreated: new Date(),
  phoneNumber: '+1234567890',
  department: 'Engineering',
  joinDate: new Date(),
  roles: [],
  permissions: [],
};
```

### Role Mock Data
```typescript
const mockRole: Partial<Role> = {
  id: 'test-role-id',
  name: 'admin',
  permissions: [],
  users: [],
};
```

### Permission Mock Data
```typescript
const mockPermission: Partial<Permission> = {
  id: 'test-permission-id',
  name: 'users:read',
  module: 'users',
  function: 'Account',
  action: 'View',
  isActive: true,
  roles: [],
  users: [],
};
```

## 8. Test Setup Examples

### Service Test Setup
```typescript
beforeEach(async () => {
  const module: TestingModule = await Test.createTestingModule({
    providers: [
      UsersService,
      {
        provide: getRepositoryToken(User),
        useValue: mockUserRepository,
      },
      {
        provide: getRepositoryToken(Role),
        useValue: mockRoleRepository,
      },
      {
        provide: EmailService,
        useValue: mockEmailService,
      },
      {
        provide: UserUtilsService,
        useValue: mockUserUtilsService,
      },
    ],
  }).compile();

  service = module.get<UsersService>(UsersService);
  userRepository = module.get<Repository<User>>(getRepositoryToken(User));
  roleRepository = module.get<Repository<Role>>(getRepositoryToken(Role));
  emailService = module.get<EmailService>(EmailService);
  userUtilsService = module.get<UserUtilsService>(UserUtilsService);
});
```

### Controller Test Setup
```typescript
beforeEach(async () => {
  const module: TestingModule = await Test.createTestingModule({
    controllers: [UsersController],
    providers: [
      {
        provide: UsersService,
        useValue: mockUsersService,
      },
    ],
  }).compile();

  controller = module.get<UsersController>(UsersController);
  usersService = module.get<UsersService>(UsersService);
});
```

## 9. Test Categories

### Happy Path Tests
- Testing successful operations
- Verifying correct return values
- Checking service method calls

### Error Handling Tests
- Testing exception scenarios
- Verifying error messages
- Checking error types

### Edge Case Tests
- Testing boundary conditions
- Handling empty/null values
- Testing special characters

### Validation Tests
- Testing input validation
- Checking required fields
- Verifying format validation

## 10. Best Practices Demonstrated

1. **Descriptive Test Names**: Clear, readable test descriptions
2. **Proper Mocking**: External dependencies are mocked
3. **Test Isolation**: Each test is independent
4. **Setup/Teardown**: Proper beforeEach and afterEach hooks
5. **Error Testing**: Both success and failure scenarios
6. **Edge Cases**: Boundary conditions are covered
7. **Type Safety**: Proper TypeScript typing throughout
8. **Comprehensive Coverage**: All methods and scenarios tested 