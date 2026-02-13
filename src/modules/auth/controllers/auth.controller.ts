import {
  Controller,
  Post,
  Body,
  UnauthorizedException,
  Logger,
  Get,
  Req,
  UseGuards,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { AuthService } from '../services/auth.service';
import { LoginDto } from '../dto/login.dto';
import { Public } from '../../../common/decorators/public.decorator';
import { JwtAuthGuard } from 'src/common/guards/jwt-auth.guard';
import { RolesGuard } from 'src/common/guards/roles.guard';
import { CreateUserDto } from 'src/modules/users/dto/create-user.dto';
import { RolesService } from 'src/modules/roles/services/roles.service';
import { OrganizationsService } from 'src/modules/organizations/services/organizations.service';
import { CreateOrganizationWithAdminDto } from 'src/modules/organizations/dto/create-organization-with-admin.dto';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, IsNull } from 'typeorm';
import { User } from 'src/modules/users/entities/user.entity';
import { Role } from 'src/modules/roles/entities/role.entity';
import { ApiOperation, ApiResponse } from '@nestjs/swagger';

@Controller('auth')
export class AuthController {
  constructor(
    private readonly authService: AuthService,
    private readonly rolesService: RolesService,
    private readonly organizationsService: OrganizationsService,
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    @InjectRepository(Role)
    private readonly roleRepository: Repository<Role>,
  ) {}
  @Public()
  @Post('login')
  async login(@Body() loginDto: LoginDto) {
    const user = await this.authService.validateUser(
      loginDto.email,
      loginDto.password,
    );
    if (!user) {
      throw new UnauthorizedException('Invalid credentials');
    }
    return this.authService.login(user);
  }

  @Public()
  @Post('student-signup')
  async studentSignup(@Body() signupDto: CreateUserDto) {
    return this.authService.studentSignup(signupDto);
  }

  /**
   * Public endpoint: create an organization and an admin user in one request.
   * No authentication required (e.g. for beta signup or self-service registration).
   */
  @Public()
  @Post('register-organization')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({
    summary: 'Create organization with admin user (public)',
    description:
      'Creates a new organization and an admin user in one call. Does not require authentication. Used for beta signup or self-service org registration.',
  })
  @ApiResponse({ status: HttpStatus.CREATED, description: 'Organization and admin user created' })
  @ApiResponse({ status: HttpStatus.CONFLICT, description: 'Organization name, email, or username already exists' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Validation error or invalid input' })
  async registerOrganization(
    @Body() dto: CreateOrganizationWithAdminDto,
    @Req() req: { get: (name: string) => string | undefined },
  ) {
    let frontendUrl = req.get?.('origin') || req.get?.('referer');
    if (frontendUrl) {
      try {
        const url = new URL(frontendUrl);
        frontendUrl = `${url.protocol}//${url.host}`;
      } catch {
        frontendUrl = undefined;
      }
    }
    return this.organizationsService.createOrganizationWithAdmin(dto, frontendUrl);
  }

  // Redirect to Google for OAuth
  @Public()
  @Get('google')
  @UseGuards(AuthGuard('google'))
  async googleAuth() {
    // This route triggers Google OAuth redirect
  }

  // Callback route after Google login
  @Public()
  @Get('google/redirect')
  @UseGuards(AuthGuard('google'))
  async googleAuthRedirect(@Req() req) {
    // req.user will have data from Google profile
    const user = req.user;

    // Optionally save user in DB if not exists, etc.
    return this.authService.loginOAuthUser(user);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Get('/whoami')
  async whoami(@Req() req: any) {
    try {
      console.log(
        '📥 Whoami endpoint called - FULL req.user:',
        JSON.stringify(req.user, null, 2),
      );

      if (!req.user) {
        throw new UnauthorizedException('No user data found in request');
      }

      // Fetch user with roles and permissions
      const user = await this.userRepository.findOne({
        where: { userId: req.user.userId },
        relations: ['roles', 'roles.permissions'],
      });

      if (!user) {
        throw new UnauthorizedException('User not found');
      }

      // Get the system role "Learner" to check if user is a learner
      const systemLearnerRole = await this.roleRepository.findOne({
        where: {
          name: 'learner',
          isSystemRole: true,
          organizationId: IsNull(),
        },
      });

      // Check if user is a learner
      // Condition 1: User has the system role "Learner"
      // Condition 2: User has a role with baseRoleId matching the system role "Learner" id
      let isLearner = false;
      if (systemLearnerRole) {
        isLearner = (user.roles || []).some(
          (role) =>
            role.id === systemLearnerRole.id ||
            role.baseRoleId === systemLearnerRole.id,
        );
      }

      // Format roles with permissions using the same structure as roles API
      // For whoami, we only want to show assigned permissions (no false values, no empty sections)
      // We skip merging with base role permissions to show only what's actually assigned
      const formattedRoles = await Promise.all(
        (user.roles || []).map(async (role) => {
          // Get only assigned permissions (no merging with base role)
          const assignedPermissions = role.permissions || [];
          const permissionsStructure =
            this.groupPermissionsByModule(assignedPermissions);

          // Clean up permissions to only show assigned ones (remove false values and empty sections)
          const cleanedPermissions =
            this.cleanPermissionsStructure(permissionsStructure);

          // Get organization name if organizationId exists
          let organizationName: string | null = null;
          if (role.organizationId) {
            const orgResult = await this.userRepository.manager
              .createQueryBuilder()
              .select('org.name', 'name')
              .from('organization', 'org')
              .where('org.organization_id = :orgId', {
                orgId: role.organizationId,
              })
              .getRawOne();
            organizationName = orgResult?.name || null;
          }

          return {
            id: role.id,
            name: role.name,
            description: role.description,
            status: role.status,
            permissions: cleanedPermissions,
            createdAt: role.createdAt,
            updatedAt: role.updatedAt,
            baseRoleId: role.baseRoleId,
            organizationId: role.organizationId,
            organizationName: organizationName,
            isSystemRole: role.isSystemRole,
          };
        }),
      );

      // Fetch logos for each organization
      const userOrganizationsWithLogos = await Promise.all(
        (req.user.userOrganizations || []).map(async (userOrg: any) => {
          try {
            const logos = await this.organizationsService.getOrganizationLogosWithSasUrls(
              userOrg.organizationId,
            );
            return {
              ...userOrg,
              logos,
            };
          } catch (error) {
            // If logo fetch fails, return organization without logos
            console.error(
              `Failed to fetch logos for organization ${userOrg.organizationId}:`,
              error,
            );
            return {
              ...userOrg,
              logos: {},
            };
          }
        }),
      );

      // Return response with structured roles
      return {
        userId: req.user.userId,
        email: req.user.email,
        username: req.user.username,
        firstName: user.firstName,
        lastName: user.lastName,
        roles: formattedRoles,
        userOrganizations: userOrganizationsWithLogos,
        isLearner: isLearner,
        timestamp: new Date().toISOString(),
      };
    } catch (error) {
      console.error('Whoami endpoint error:', {
        error: error.message,
        stack: error.stack,
        timestamp: new Date().toISOString(),
      });
      throw error;
    }
  }

  /**
   * Group permissions by module, function, and action
   * Similar to RolesService.groupPermissionsByModule but accessible here
   */
  private groupPermissionsByModule(permissions: any[]): any {
    const grouped: any = {};

    permissions.forEach((permission) => {
      if (!grouped[permission.module]) {
        grouped[permission.module] = {};
      }

      if (!grouped[permission.module][permission.function]) {
        grouped[permission.module][permission.function] = {};
      }

      grouped[permission.module][permission.function][permission.action] = true;
    });

    return grouped;
  }

  /**
   * Clean permissions structure to only show assigned permissions
   * Removes false values and empty sections
   */
  private cleanPermissionsStructure(permissions: any): any {
    const cleaned: any = {};

    Object.keys(permissions).forEach((module) => {
      const moduleObj = permissions[module];
      const cleanedModule: any = {};

      Object.keys(moduleObj).forEach((func) => {
        const funcObj = moduleObj[func];
        const cleanedFunc: any = {};

        // Only include actions that are true
        Object.keys(funcObj).forEach((action) => {
          if (funcObj[action] === true) {
            cleanedFunc[action] = true;
          }
        });

        // Only include function if it has at least one action
        if (Object.keys(cleanedFunc).length > 0) {
          cleanedModule[func] = cleanedFunc;
        }
      });

      // Only include module if it has at least one function
      if (Object.keys(cleanedModule).length > 0) {
        cleaned[module] = cleanedModule;
      }
    });

    return cleaned;
  }

  @UseGuards(JwtAuthGuard)
  @Get('/debug/token')
  async debugToken(@Req() req: any) {
    try {
      const token = req.headers.authorization?.replace('Bearer ', '');
      if (!token) {
        throw new UnauthorizedException('No token provided');
      }

      // Decode token without verification to get payload
      const payload = JSON.parse(
        Buffer.from(token.split('.')[1], 'base64').toString(),
      );
      const currentTime = Math.floor(Date.now() / 1000);

      return {
        tokenInfo: {
          issuedAt: new Date(payload.iat * 1000).toISOString(),
          expiresAt: new Date(payload.exp * 1000).toISOString(),
          currentTime: new Date(currentTime * 1000).toISOString(),
          isExpired: payload.exp < currentTime,
          timeUntilExpiry: payload.exp - currentTime,
          userId: payload.sub || payload.userId,
          email: payload.email,
          roles: payload.roles,
        },
        userData: req.user,
        timestamp: new Date().toISOString(),
      };
    } catch (error) {
      console.error('Token debug error:', error);
      throw new UnauthorizedException('Invalid token or debug error');
    }
  }
}
