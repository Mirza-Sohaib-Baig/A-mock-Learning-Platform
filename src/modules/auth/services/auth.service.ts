import { UsersService } from '../../users/services/users.service';
import { JwtService } from '@nestjs/jwt';
import { Logger } from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import {
  BadRequestException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';

@Injectable()
export class AuthService {
  constructor(
    private userService: UsersService,
    private jwtService: JwtService,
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
    if (!user) {
      throw new UnauthorizedException('Invalid credentials');
    }

    // Check password
    const isPasswordValid = await bcrypt.compare(password, user.password);
    if (!isPasswordValid) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const { password: _, ...result } = user;
    return result;
  }

  async login(user: any) {
    const payload = {
      email: user.email,
      sub: user.userId,
      username: user.username,
    };
    return {
      username: user.username,
      userId: user.userId,
      image: user.imageUrl,
      email: user.email,
      access_token: this.jwtService.sign(payload, {
        expiresIn: '2h',
      }),
    };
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
    }

    const payload = {
      email: user.email,
      sub: user.userId,
      username: user.username,
    };

    return {
      username: user.username,
      userId: user.userId,
      image: user.imageUrl,
      email: user.email,
      access_token: this.jwtService.sign(payload, {
        expiresIn: '2h',
      }),
    };
  }
}