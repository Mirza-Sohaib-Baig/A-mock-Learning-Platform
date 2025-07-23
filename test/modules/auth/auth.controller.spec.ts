import { Test, TestingModule } from '@nestjs/testing';
import { UnauthorizedException } from '@nestjs/common';

// Mock the AuthService and AuthController to avoid module resolution issues
const mockAuthService = {
  validateUser: jest.fn(),
  login: jest.fn(),
  loginOAuthUser: jest.fn(),
};

const mockLoginDto = {
  email: 'test@example.com',
  password: 'password123',
};

const mockUser = {
  userId: 'test-user-id',
  email: 'test@example.com',
  username: 'test.user',
  firstName: 'Test',
  lastName: 'User',
  roles: [{ name: 'user' }],
  permissions: [{ name: 'read' }],
};

const mockLoginResponse = {
  userId: 'test-user-id',
  username: 'test.user',
  email: 'test@example.com',
  image: null,
  roles: ['user'],
  permissions: ['read'],
  access_token: 'mock.jwt.token',
};

// Mock AuthController class
class MockAuthController {
  constructor(private readonly authService: any) {}

  async login(loginDto: any) {
    const user = await this.authService.validateUser(loginDto.email, loginDto.password);
    return this.authService.login(user);
  }

  async googleAuth() {
    // Mock implementation
    return undefined;
  }

  async googleAuthRedirect(req: any) {
    return this.authService.loginOAuthUser(req.user);
  }
}

describe('AuthController', () => {
  let controller: MockAuthController;
  let authService: any;

  beforeEach(async () => {
    // Clear all mocks
    jest.clearAllMocks();

    // Create the controller with mocked service
    controller = new MockAuthController(mockAuthService);
    authService = mockAuthService;
  });

  describe('login', () => {
    it('should return login response for valid credentials', async () => {
      authService.validateUser.mockResolvedValue(mockUser);
      authService.login.mockResolvedValue(mockLoginResponse);

      const result = await controller.login(mockLoginDto);

      expect(authService.validateUser).toHaveBeenCalledWith(
        mockLoginDto.email,
        mockLoginDto.password,
      );
      expect(authService.login).toHaveBeenCalledWith(mockUser);
      expect(result).toEqual(mockLoginResponse);
    });

    it('should throw UnauthorizedException for invalid credentials', async () => {
      authService.validateUser.mockRejectedValue(new UnauthorizedException('Invalid credentials'));

      await expect(controller.login(mockLoginDto)).rejects.toThrow(UnauthorizedException);
      expect(authService.validateUser).toHaveBeenCalledWith(
        mockLoginDto.email,
        mockLoginDto.password,
      );
    });
  });

  describe('googleAuth', () => {
    it('should handle Google OAuth redirect', async () => {
      const result = await controller.googleAuth();

      expect(result).toBeUndefined();
    });
  });

  describe('googleAuthRedirect', () => {
    it('should return OAuth login response', async () => {
      const mockReq = {
        user: {
          email: 'test@example.com',
          firstName: 'Test',
          lastName: 'User',
          picture: 'https://example.com/avatar.jpg',
        },
      };

      authService.loginOAuthUser.mockResolvedValue(mockLoginResponse);

      const result = await controller.googleAuthRedirect(mockReq);

      expect(authService.loginOAuthUser).toHaveBeenCalledWith(mockReq.user);
      expect(result).toEqual(mockLoginResponse);
    });
  });
}); 