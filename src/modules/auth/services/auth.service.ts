import { UsersService } from '../../users/services/users.service';
import { JwtService } from '@nestjs/jwt';
import { Logger } from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import {
  BadRequestException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { LoginResponseDto } from '../dto/login-response.dto';
import { User } from 'src/modules/users/entities/user.entity';
import { CreateUserDto } from 'src/modules/users/dto/create-user.dto';
import { RolesService } from 'src/modules/roles/services/roles.service';

@Injectable()
export class AuthService {
  constructor(
    private userService: UsersService,
    private jwtService: JwtService,
    private roleService: RolesService,
  ) {}

  async validateUser(email: string, password: string): Promise<any> {
    // Check if fields are provided
    if (!email || !password) {
      throw new BadRequestException('Email and password are required');
    }

    // Optionally: validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      throw new BadRequestException('Invalid email format');
    }

    // Find user by email
    const user = await this.userService.findByEmail(email);
    Logger.log(user, 'user try to login');
    if (!user) {
      throw new UnauthorizedException('Invalid credentials');
    }

    // Check if user is active (status === 1 means active, 0 means inactive)
    if (user.status !== 1) {
      throw new UnauthorizedException(
        'Your account is inactive. Please contact your administrator.',
      );
    }

    // Check password
    const isPasswordValid = await bcrypt.compare(password, user.password);
    if (!isPasswordValid) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const { password: _, ...result } = user;
    return result;
  }

  async login(user: User): Promise<LoginResponseDto> {
    // Update user's last active timestamp
    await this.userService.updateLastActive(user.userId);

    const rolePermissions =
      user.roles
        ?.flatMap((role) => role.permissions || [])
        .map((perm) => perm.name) ?? [];

    const uniquePermissions = Array.from(new Set(rolePermissions)); // remove duplicates

    const payload = {
      email: user.email,
      sub: user.userId,
      username: user.username,
      roles: user.roles?.map((role) => role.name) ?? [],
    };

    return {
      userId: user.userId,
      username: user.username,
      email: user.email,
      image: user.imageUrl,
      roles: user.roles?.map((role) => role.name) ?? [],
      permissions: uniquePermissions,
      access_token: this.jwtService.sign(payload, {
        expiresIn: '2h',
      }),
    };
  }

  async studentSignup(signupDto: CreateUserDto) {
    const role = await this.roleService.findByName('learner');
    Logger.log(role, 'role');
    if (!role) {
      throw new BadRequestException('Student role not found');
    }
    signupDto.roleIds = [role.id];
    const user = await this.userService.create(signupDto);
    return this.login(user);
  }

  // New method for OAuth login
  async loginOAuthUser(oauthUser: any) {
    // Check if user exists by email
    let user = await this.userService.findByEmail(oauthUser.email);

    if (!user) {
      // If user does not exist, create a new one (you can customize this logic)
      user = await this.userService.create({
        email: oauthUser.email,
        firstName: oauthUser.firstName || '',
        lastName: oauthUser.lastName || '',
        username: oauthUser.username || oauthUser.email.split('@')[0],
        imageUrl: oauthUser.picture || null,
        password: '', // No password for OAuth user
        // Add any other required fields here
      });
      // Note: User profile will be automatically created by UsersService.create()
    }

    // Check if user is active (status === 1 means active, 0 means inactive)
    if (user.status !== 1) {
      throw new UnauthorizedException(
        'Your account is inactive. Please contact your administrator.',
      );
    }

    // Update user's last active timestamp
    await this.userService.updateLastActive(user.userId);

    const payload = {
      email: user.email,
      sub: user.userId,
      username: user.username,
      roles: user.roles?.map((role) => role.name) ?? [],
    };

    return {
      username: user.username,
      userId: user.userId,
      image: user.imageUrl,
      email: user.email,
      access_token: this.jwtService.sign(payload, {
        expiresIn: '2h',
      }),
      roles: user.roles.map((r) => r.name),
      permissions: [
        ...new Set([
          ...user.permissions.map((p) => p.name),
          ...user.roles.flatMap((r) => r.permissions.map((p) => p.name)),
        ]),
      ],
    };
  }

  async getUserWithOrganizations(userId: string) {
    const user = await this.userService.findOne(userId);

    if (!user) {
      throw new UnauthorizedException('User not found');
    }

    return {
      userId: user.userId,
      email: user.email,
      username: user.username,
      roles: user.roles?.map((role) => role.name) ?? [],
      userOrganizations: [], // Will be loaded by JWT strategy
    };
  }
}
