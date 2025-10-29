import { ExtractJwt, Strategy } from 'passport-jwt';
import { PassportStrategy } from '@nestjs/passport';
import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Request } from 'express';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User } from '../../modules/users/entities/user.entity';
import { PermissionCacheService } from '../services/permission-cache.service';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(
    private readonly configService: ConfigService,
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    private readonly permissionCacheService: PermissionCacheService,
  ) {
    super({
      jwtFromRequest: ExtractJwt.fromExtractors([
        (request: Request) => {
          // Check token in cookies first
          return request?.cookies?.access_token;
        },
        // If not found in cookies, check Authorization header
        ExtractJwt.fromAuthHeaderAsBearerToken(),
      ]),
      ignoreExpiration: false,
      secretOrKey: configService.get<string>('JWT_SECRET'),
    });
  }

  async validate(payload: any) {
    const userId = payload.sub || payload.userId;
    console.log(
      '🔍 JWT Strategy - Loading user with organizations and permissions:',
      userId,
    );

    // Load user with organizations for tenant filtering
    const user = await this.userRepository.findOne({
      where: { userId },
      relations: [
        'userOrganizations',
        'userOrganizations.organization',
        'roles',
      ],
    });

    if (!user) {
      console.log('❌ JWT Strategy - User not found:', userId);
      return null;
    }

    const mappedOrgs =
      user.userOrganizations?.map((userOrg) => ({
        organizationId: userOrg.organizationId,
        organizationName: userOrg.organization?.name,
        isAdmin: userOrg.isAdmin,
        role: userOrg.role,
        status: userOrg.status,
      })) || [];

    // Get user's effective permissions
    const userPermissions =
      await this.permissionCacheService.getUserPermissions(userId);
    const permissionsArray = Array.from(userPermissions);

    console.log('✅ JWT Strategy - User loaded:', {
      userId: user.userId,
      email: user.email,
      userOrganizations: user.userOrganizations?.length || 0,
      mappedOrgs: mappedOrgs.length,
      permissionsCount: permissionsArray.length,
    });

    const result = {
      userId: user.userId,
      email: user.email,
      username: user.username,
      roles: user.roles?.map((role) => role.name) || [],
      permissions: permissionsArray,
      userOrganizations: mappedOrgs,
    };

    console.log('📤 JWT Strategy - Returning:', {
      ...result,
      userOrganizations: result.userOrganizations.length + ' organizations',
      permissions: result.permissions.length + ' permissions',
    });

    return result;
  }
}
