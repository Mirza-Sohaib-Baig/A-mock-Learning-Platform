import {
  Injectable,
  ConflictException,
  NotFoundException,
  InternalServerErrorException,
  BadRequestException,
  ForbiddenException,
  Logger,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, In, Not } from 'typeorm';
import { User } from '../entities/user.entity';
import { CreateUserDto } from '../dto/create-user.dto';
import { CreateUserAdminDto } from '../dto/create-user-admin.dto';
import { UpdateUserDto } from '../dto/update-user.dto';
import { Role } from '../../roles/entities/role.entity';
import { ILike } from 'typeorm';
import { EmailService } from './email.service';
import { UserUtilsService } from './user-utils.service';
import { ExportUsersCsvDto } from '../dto/export-users-csv.dto';
import { UserProfile } from '../entities/user-profile.entity';
import { QuickStatsResponseDto } from '../dto/quick-stats.dto';
import {
  UserCourseInteraction,
  CourseInteractionType,
} from '../../learner/courses/entities/user-course-interaction.entity';
import { DeleteAccountDto } from '../dto/delete-account.dto';
import { ToggleThemeDto, ThemeResponseDto } from '../dto/toggle-theme.dto';
import { UserFilterUtils } from '../../../common/utils/user-filter.utils';
import { TenantFilterUtils } from '../../../common/utils/tenant-filter.utils';
import { UserOrganization } from '../../organizations/entities/user-organization.entity';
import { Organization } from '../../organizations/entities/organization.entity';
import { EmploymentHistory } from '../entities/employment-history.entity';
import { IsNull } from 'typeorm';
import { PermissionCacheService } from '../../../common/services/permission-cache.service';

@Injectable()
export class UsersService {
  private readonly logger = new Logger(UsersService.name);

  constructor(
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    @InjectRepository(Role)
    private readonly roleRepo: Repository<Role>,
    @InjectRepository(UserProfile)
    private readonly userProfileRepository: Repository<UserProfile>,
    @InjectRepository(UserCourseInteraction)
    private readonly userCourseInteractionRepository: Repository<UserCourseInteraction>,
    @InjectRepository(UserOrganization)
    private readonly userOrganizationRepository: Repository<UserOrganization>,
    @InjectRepository(Organization)
    private readonly organizationRepository: Repository<Organization>,
    @InjectRepository(EmploymentHistory)
    private readonly employmentHistoryRepository: Repository<EmploymentHistory>,
    private readonly emailService: EmailService,
    private readonly userUtilsService: UserUtilsService,
    private readonly permissionCacheService: PermissionCacheService,
  ) {}

  async create(createUserDto: CreateUserDto): Promise<User> {
    try {
      await this.checkUniqueConstraints(createUserDto);

      const { roleIds, ...userData } = createUserDto;
      const user = this.userRepository.create(userData);

      if (roleIds?.length) {
        user.roles = await this.roleRepo.findBy({ id: In(roleIds) });
      }

      const savedUser = await this.userRepository.save(user);

      // Automatically create a user profile for the new user
      await this.createDefaultUserProfile(savedUser.userId);

      return savedUser;
    } catch (error) {
      if (error instanceof ConflictException) {
        throw error;
      }
      throw new InternalServerErrorException('Failed to create user');
    }
  }

  async createAdminUser(
    createUserAdminDto: CreateUserAdminDto,
    currentUser?: any,
    frontendUrl?: string,
  ): Promise<{ user: User; password: string }> {
    try {
      // Check if email already exists
      const existingUser = await this.findByEmail(createUserAdminDto.email);
      
      // If user exists, check if they have any active organizations
      if (existingUser) {
        // Load user with organizations to check active status
        const userWithOrgs = await this.userRepository.findOne({
          where: { userId: existingUser.userId },
          relations: ['userOrganizations'],
        });

        // Check if user has any active organizations
        const hasActiveOrganization = userWithOrgs?.userOrganizations?.some(
          (uo) => uo.status === 'active',
        );

        // If user has active organizations, throw error (existing behavior)
        if (hasActiveOrganization) {
          throw new ConflictException('Email already exists');
        }

        // If user exists but has no active organizations, we'll create a new organization relationship
        // Continue with the flow below to assign organization
      }

      // Check if current user is superadmin or organization admin
      const isSuperadmin = currentUser
        ? UserFilterUtils.isSuperadmin(currentUser)
        : false;

      // Organization admins must have at least one organization
      if (
        !isSuperadmin &&
        (!currentUser?.userOrganizations ||
          currentUser.userOrganizations.length === 0)
      ) {
        throw new ForbiddenException(
          'You must be assigned to an organization to create users',
        );
      }

      // Handle multiple roles: support both roleIds (array) and roleId (single, for backward compatibility)
      let roleIds: string[] = [];
      if (createUserAdminDto.roleIds && createUserAdminDto.roleIds.length > 0) {
        // New format: multiple roles
        roleIds = createUserAdminDto.roleIds;
      } else if (createUserAdminDto.roleId) {
        // Old format: single role (backward compatibility)
        roleIds = [createUserAdminDto.roleId];
      } else {
        throw new BadRequestException(
          'Either roleId or roleIds must be provided',
        );
      }

      // Fetch all roles
      const roles = await this.roleRepo.findBy({ id: In(roleIds) });
      if (roles.length !== roleIds.length) {
        const foundIds = roles.map((r) => r.id);
        const missingIds = roleIds.filter((id) => !foundIds.includes(id));
        throw new NotFoundException(
          `Role(s) with ID(s) ${missingIds.join(', ')} not found`,
        );
      }

      // For backward compatibility, use first role for organization relationship logic
      const role = roles[0];

      let savedUser: User;
      let password: string = '';
      let isExistingUser = false;

      // If user exists but has no active organizations, update existing user
      if (existingUser) {
        isExistingUser = true;
        
        // Reload user with roles to ensure proper relationship handling
        const reloadedUser = await this.userRepository.findOne({
          where: { userId: existingUser.userId },
          relations: ['roles'],
        });

        if (!reloadedUser) {
          throw new NotFoundException('User not found');
        }
        
        savedUser = reloadedUser;
        
        // Update user details if provided
        if (createUserAdminDto.fullName) {
          const { firstName, lastName } = this.userUtilsService.splitFullName(
            createUserAdminDto.fullName,
          );
          if (firstName) {
            savedUser.firstName = firstName;
            savedUser.lastName = lastName || '';
          }
        }
        
        if (createUserAdminDto.phoneNumber) {
          savedUser.phoneNumber = createUserAdminDto.phoneNumber;
        }
        
        if (createUserAdminDto.department) {
          savedUser.department = createUserAdminDto.department;
        }
        
        if (createUserAdminDto.joinDate) {
          savedUser.joinDate = new Date(createUserAdminDto.joinDate);
        }
        
        if (createUserAdminDto.assignedTier) {
          savedUser.subscriptionProductNames = [createUserAdminDto.assignedTier];
        }
        
        // Update roles (multiple roles support)
        savedUser.roles = roles;
        
        savedUser = await this.userRepository.save(savedUser);
        this.logger.log(
          `✅ Updated existing user ${savedUser.email} and will assign to organization`,
        );
      } else {
        // Create new user
        // Split full name into first and last name
        const { firstName, lastName } = this.userUtilsService.splitFullName(
          createUserAdminDto.fullName,
        );

        if (!firstName) {
          throw new BadRequestException(
            'Full name must contain at least a first name',
          );
        }

        // Generate username
        let username = this.userUtilsService.generateUsername(
          firstName,
          lastName,
        );

        // Check if username exists and generate a unique one
        let counter = 1;
        let originalUsername = username;
        while (await this.findByUsername(username)) {
          username = `${originalUsername}${counter}`;
          counter++;
        }

        // Use provided password (validated by DTO: required, min 8 chars)
        password = createUserAdminDto.password;

        // Create user object
        const userData = {
          firstName,
          lastName,
          email: createUserAdminDto.email,
          username,
          password, // Will be hashed by the entity lifecycle hook
          phoneNumber: createUserAdminDto.phoneNumber,
          department: createUserAdminDto.department,
          joinDate: createUserAdminDto.joinDate
            ? new Date(createUserAdminDto.joinDate)
            : new Date(),
          subscriptionProductNames: createUserAdminDto.assignedTier
            ? [createUserAdminDto.assignedTier]
            : [],
          roles: roles, // Multiple roles support
        };

        const user = this.userRepository.create(userData);
        savedUser = await this.userRepository.save(user);

        // Automatically create a user profile for the new admin user
        await this.createDefaultUserProfile(savedUser.userId);
      }

      // Create user-organization association if organizationId is provided (for super admin)
      if (createUserAdminDto.organizationId) {
        // Verify organization exists
        const organization = await this.organizationRepository.findOne({
          where: { organizationId: createUserAdminDto.organizationId },
        });

        if (!organization) {
          throw new NotFoundException(
            `Organization with ID ${createUserAdminDto.organizationId} not found`,
          );
        }

        // Check if user-organization relationship already exists
        const existingUserOrg = await this.userOrganizationRepository.findOne({
          where: {
            userId: savedUser.userId,
            organizationId: createUserAdminDto.organizationId,
          },
        });

        // Determine isAdmin based on role names (if any role contains "admin")
        // Check all roles to see if any is admin
        const hasAdminRole = roles.some((r) => {
          const roleNameLower = r.name.toLowerCase();
          return (
            roleNameLower.includes('admin') ||
            roleNameLower === 'organization_admin'
          );
        });
        const isAdmin = hasAdminRole;

        // Use first role name for backward compatibility with userOrganizations.role field
        // Or use comma-separated role names if multiple roles
        const roleNameForOrg = roles.length > 1 
          ? roles.map(r => r.name).join(', ')
          : role.name;

        if (existingUserOrg) {
          // Update existing relationship to active
          existingUserOrg.status = 'active';
          existingUserOrg.isAdmin = isAdmin;
          existingUserOrg.role = roleNameForOrg;
          await this.userOrganizationRepository.save(existingUserOrg);
          this.logger.log(
            `✅ Reactivated user ${savedUser.email} to organization ${organization.name} (isAdmin: ${isAdmin})`,
          );
        } else {
          // Create new user-organization relationship
          const userOrg = this.userOrganizationRepository.create({
            userId: savedUser.userId,
            organizationId: createUserAdminDto.organizationId,
            isAdmin,
            role: roleNameForOrg,
            status: 'active',
          });

          await this.userOrganizationRepository.save(userOrg);
          this.logger.log(
            `✅ Assigned user ${savedUser.email} to organization ${organization.name} (isAdmin: ${isAdmin})`,
          );
        }
      }

      // Auto-assign user to organization(s) if current user is an organization admin
      if (currentUser && !isSuperadmin) {
        const organizationIds =
          currentUser.userOrganizations?.map(
            (uo: any) => uo.organizationId,
          ) || [];

        for (const organizationId of organizationIds) {
          // Skip if already assigned via organizationId parameter
          if (createUserAdminDto.organizationId === organizationId) {
            continue;
          }

          // Check if relationship already exists
          const existingUserOrg = await this.userOrganizationRepository.findOne({
            where: {
              userId: savedUser.userId,
              organizationId,
            },
          });

          // Determine isAdmin based on role names (if any role contains "admin")
          const hasAdminRole = roles.some((r) => {
            const roleNameLower = r.name.toLowerCase();
            return (
              roleNameLower.includes('admin') ||
              roleNameLower === 'organization_admin'
            );
          });
          const isAdminForOrg = hasAdminRole;

          // Use first role name for backward compatibility with userOrganizations.role field
          // Or use comma-separated role names if multiple roles
          const roleNameForOrg = roles.length > 1 
            ? roles.map(r => r.name).join(', ')
            : role.name;

          if (existingUserOrg) {
            // Reactivate existing relationship
            existingUserOrg.status = 'active';
            existingUserOrg.isAdmin = isAdminForOrg;
            existingUserOrg.role = roleNameForOrg;
            await this.userOrganizationRepository.save(existingUserOrg);
            this.logger.log(
              `✅ Reactivated user ${savedUser.email} to organization ${organizationId}`,
            );
          } else {
            // Create new relationship
            const userOrg = this.userOrganizationRepository.create({
              userId: savedUser.userId,
              organizationId,
              isAdmin: isAdminForOrg,
              role: roleNameForOrg,
              status: 'active',
            });
            await this.userOrganizationRepository.save(userOrg);
            this.logger.log(
              `✅ Assigned user ${savedUser.email} to organization ${organizationId}`,
            );
          }
        }
      }

      // Send email with credentials only for new users
      if (!isExistingUser) {
        try {
          console.log(
            '📧 Attempting to send email to:',
            createUserAdminDto.email,
          );
          console.log('📧 Generated password:', password);
          console.log('📧 Full name:', createUserAdminDto.fullName);

          const emailResult = await this.emailService.sendUserCredentials({
            email: createUserAdminDto.email,
            password,
            fullName: createUserAdminDto.fullName,
            frontendUrl: frontendUrl,
          });

          console.log('📧 Email sending result:', emailResult);

          if (emailResult) {
            console.log(
              '✅ Email sent successfully to:',
              createUserAdminDto.email,
            );
          } else {
            console.log('❌ Email sending failed for:', createUserAdminDto.email);
          }
        } catch (emailError) {
          // Log email error but don't fail the user creation
          console.error('❌ Failed to send email:', emailError);
          console.error('❌ Email error details:', {
            email: createUserAdminDto.email,
            error: emailError.message,
            stack: emailError.stack,
          });
        }
      } else {
        this.logger.log(
          `ℹ️  Skipping email for existing user ${savedUser.email}`,
        );
      }

      // Load user with userOrganizations and roles for response
      const userWithOrganizations = await this.userRepository.findOne({
        where: { userId: savedUser.userId },
        relations: ['userOrganizations', 'userOrganizations.organization', 'roles'],
      });

      return {
        user: userWithOrganizations || savedUser,
        password: isExistingUser ? '' : password, // Only return password for new users
      };
    } catch (error) {
      if (
        error instanceof ConflictException ||
        error instanceof NotFoundException ||
        error instanceof BadRequestException ||
        error instanceof ForbiddenException
      ) {
        throw error;
      }
      // Log the actual error for debugging
      this.logger.error(
        `Failed to create admin user: ${error.message}`,
        error.stack,
      );
      throw new InternalServerErrorException(
        `Failed to create admin user: ${error.message}`,
      );
    }
  }

  async findAll(
    params: {
      page: number;
      limit: number;
      search?: string;
      name?: string;
      phoneNumber?: string;
      role?: string;
      department?: string;
      status?: string;
      employmentStatus?: string;
      organizationId?: string;
      joinDateFrom?: string;
      joinDateTo?: string;
      domain?: string;
    },
    currentUser?: User,
  ): Promise<{
    items: User[];
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  }> {
    const {
      page,
      limit,
      search,
      name,
      phoneNumber,
      role,
      department,
      status,
      employmentStatus,
      organizationId,
      joinDateFrom,
      joinDateTo,
      domain,
    } = params;

    // Helper function to check if a parameter has a value (not empty string)
    const hasValue = (value: string | undefined): boolean => {
      return value !== undefined && value !== null && value.trim() !== '';
    };

    this.logger.log(`Finding users with params:`, {
      page,
      limit,
      search,
      name,
      phoneNumber,
      role,
      department,
      status,
      employmentStatus,
      organizationId,
      joinDateFrom,
      joinDateTo,
      domain,
    });
    this.logger.log(`Current user:`, {
      userId: currentUser?.userId,
      email: currentUser?.email,
      organizationIds:
        currentUser?.userOrganizations?.map((uo) => uo.organizationId) || [],
      isSuperadmin: currentUser
        ? UserFilterUtils.isSuperadmin(currentUser)
        : false,
    });

    const queryBuilder = this.userRepository
      .createQueryBuilder('user')
      .leftJoinAndSelect('user.roles', 'roles');

    // Apply organization-based filtering for non-superadmin users
    const isSuperadmin = currentUser
      ? UserFilterUtils.isSuperadmin(currentUser)
      : false;

    // Always filter users by active organization status
    // If organizationId is provided, use it for filtering
    // Otherwise, use existing organization-based filtering logic
    if (hasValue(organizationId)) {
      // Filter by the provided organizationId and ensure it's active
      queryBuilder
        .innerJoin(
          'user.userOrganizations',
          'userOrg',
          'userOrg.organizationId = :filterOrganizationId AND userOrg.status = :activeStatus',
          { filterOrganizationId: organizationId, activeStatus: 'active' },
        )
        .leftJoinAndSelect('user.userOrganizations', 'userOrgAll') // Load all organizations for display
        .leftJoinAndSelect('userOrgAll.organization', 'organization'); // Load organization details
    } else if (currentUser) {
      if (!isSuperadmin) {
        // Organization admins can only see users in their organization(s) with active status
        const organizationIds =
          currentUser.userOrganizations?.map((uo) => uo.organizationId) || [];

        if (organizationIds.length > 0) {
          // Use INNER JOIN to filter users by organization and active status
          queryBuilder
            .innerJoin(
              'user.userOrganizations',
              'userOrg',
              'userOrg.organizationId IN (:...organizationIds) AND userOrg.status = :activeStatus',
              { organizationIds, activeStatus: 'active' },
            )
            .leftJoinAndSelect('user.userOrganizations', 'userOrgAll') // Load all organizations for display
            .leftJoinAndSelect('userOrgAll.organization', 'organization'); // Load organization details
        } else {
          // If admin has no organization, they can only see themselves
          queryBuilder
            .leftJoinAndSelect('user.userOrganizations', 'userOrg')
            .leftJoinAndSelect('userOrg.organization', 'organization')
            .andWhere('user.user_id = :userId', { userId: currentUser.userId });
        }
      } else {
        // Superadmins see all users but only those with active organizations
        queryBuilder
          .innerJoin(
            'user.userOrganizations',
            'userOrg',
            'userOrg.status = :activeStatus',
            { activeStatus: 'active' },
          )
          .leftJoinAndSelect('user.userOrganizations', 'userOrgAll') // Load all organizations for display
          .leftJoinAndSelect('userOrgAll.organization', 'organization'); // Load organization details
      }
    } else {
      // For unauthenticated requests, only show users with active organizations
      queryBuilder
        .innerJoin(
          'user.userOrganizations',
          'userOrg',
          'userOrg.status = :activeStatus',
          { activeStatus: 'active' },
        )
        .leftJoinAndSelect('user.userOrganizations', 'userOrgAll') // Load all organizations for display
        .leftJoinAndSelect('userOrgAll.organization', 'organization'); // Load organization details
    }

    // General search across multiple fields
    if (hasValue(search)) {
      queryBuilder.andWhere(
        '(user.firstName ILIKE :search OR user.lastName ILIKE :search OR user.email ILIKE :search OR user.username ILIKE :search)',
        { search: `%${search}%` },
      );
    }

    // Name filter (partial match, case-insensitive)
    if (hasValue(name)) {
      queryBuilder.andWhere(
        '(user.firstName ILIKE :name OR user.lastName ILIKE :name OR CONCAT(user.firstName, \' \', user.lastName) ILIKE :name)',
        { name: `%${name}%` },
      );
    }

    // Phone number filter (partial match)
    if (hasValue(phoneNumber)) {
      queryBuilder.andWhere('user.phoneNumber ILIKE :phoneNumber', {
        phoneNumber: `%${phoneNumber}%`,
      });
    }

    // Role filter (exact match, case-sensitive as per docs)
    if (hasValue(role) && role !== 'all') {
      this.logger.log(`Filtering by role: ${role}`);
      queryBuilder.andWhere('roles.name = :role', { role });
    }

    // Department filter (exact match)
    if (hasValue(department)) {
      queryBuilder.andWhere('user.department = :department', { department });
    }

    // Status filter (case-sensitive: "Active" or "Inactive")
    if (hasValue(status)) {
      if (status === 'Active') {
        queryBuilder.andWhere('user.status = :status', { status: 1 });
      } else if (status === 'Inactive') {
        queryBuilder.andWhere('user.status = :status', { status: 0 });
      }
    }

    // Date range filters for joinDate
    if (hasValue(joinDateFrom)) {
      const fromDate = new Date(joinDateFrom!);
      fromDate.setHours(0, 0, 0, 0);
      queryBuilder.andWhere('user.joinDate >= :joinDateFrom', {
        joinDateFrom: fromDate,
      });
    }

    if (hasValue(joinDateTo)) {
      const toDate = new Date(joinDateTo!);
      toDate.setHours(23, 59, 59, 999);
      queryBuilder.andWhere('user.joinDate <= :joinDateTo', {
        joinDateTo: toDate,
      });
    }

    // Domain filter (legacy support)
    if (hasValue(domain) && domain !== 'all') {
      queryBuilder.andWhere("user.customFields ->> 'domain' = :domain", {
        domain,
      });
    }

    // Employment status filter - needs to be handled separately due to relationship
    if (hasValue(employmentStatus)) {
      this.logger.log(`Filtering by employment status: ${employmentStatus}`);
      
      if (employmentStatus === 'employed-full-time') {
        const employmentQuery = this.employmentHistoryRepository
          .createQueryBuilder('eh')
          .select('DISTINCT eh.user_id', 'userId')
          .where('eh.isCurrent = :isCurrent', { isCurrent: true })
          .andWhere('eh.employment_type = :type', { type: 'Full Time' });
        
        const employedUsers = await employmentQuery.getRawMany();
        const userIdsToFilter = employedUsers.map((r) => r.userId);
        
        if (userIdsToFilter.length === 0) {
          // No users match the employment status, return empty result
          return {
            items: [],
            total: 0,
            page,
            limit,
            totalPages: 0,
          };
        }
        
        queryBuilder.andWhere('user.user_id IN (:...userIdsToFilter)', {
          userIdsToFilter,
        });
      } else if (employmentStatus === 'employed-part-time') {
        const employmentQuery = this.employmentHistoryRepository
          .createQueryBuilder('eh')
          .select('DISTINCT eh.user_id', 'userId')
          .where('eh.isCurrent = :isCurrent', { isCurrent: true })
          .andWhere('eh.employment_type = :type', { type: 'Part Time' });
        
        const employedUsers = await employmentQuery.getRawMany();
        const userIdsToFilter = employedUsers.map((r) => r.userId);
        
        if (userIdsToFilter.length === 0) {
          // No users match the employment status, return empty result
          return {
            items: [],
            total: 0,
            page,
            limit,
            totalPages: 0,
          };
        }
        
        queryBuilder.andWhere('user.user_id IN (:...userIdsToFilter)', {
          userIdsToFilter,
        });
      } else if (employmentStatus === 'unemployed') {
        // Users without any current employment
        const employedUserIds = await this.employmentHistoryRepository
          .createQueryBuilder('eh')
          .select('DISTINCT eh.user_id', 'userId')
          .where('eh.isCurrent = :isCurrent', { isCurrent: true })
          .getRawMany();
        
        const employedIds = employedUserIds.map((r) => r.userId);
        
        if (employedIds.length > 0) {
          queryBuilder.andWhere('user.user_id NOT IN (:...employedIds)', {
            employedIds,
          });
        }
        // If no employed users exist, all users are unemployed (no filter needed)
      }
    }

    // Order by dateCreated in descending order (newest first)
    queryBuilder.orderBy('user.dateCreated', 'DESC');

    // Get total count before pagination
    const total = await queryBuilder.getCount();

    // Apply pagination
    queryBuilder.skip((page - 1) * limit).take(limit);

    // Log the generated SQL query for debugging
    const sql = queryBuilder.getSql();
    this.logger.log(`Generated SQL query:`, sql);

    const items = await queryBuilder.getMany();

    this.logger.log(`Found ${items.length} users out of ${total} total`);

    // Calculate total pages
    const totalPages = Math.ceil(total / limit);

    // Additional debugging: Check if users have roles
    if (items.length > 0) {
      const userRoles = items.map((user) => ({
        userId: user.userId,
        email: user.email,
        roles: user.roles?.map((role) => role.name) || [],
      }));
      this.logger.log(`Users with roles:`, userRoles);
    } else {
      // Check if there are any users with roles at all
      const usersWithRoles = await this.userRepository
        .createQueryBuilder('user')
        .leftJoinAndSelect('user.roles', 'roles')
        .where('roles.id IS NOT NULL')
        .getMany();

      this.logger.log(`Total users with any roles: ${usersWithRoles.length}`);
      if (usersWithRoles.length > 0) {
        const allRoles = usersWithRoles.map((user) => ({
          userId: user.userId,
          email: user.email,
          roles: user.roles?.map((role) => role.name) || [],
        }));
        this.logger.log(`All users with roles:`, allRoles);
      }
    }

    // Transform userOrganizations to include organizationName and filter only active ones
    const transformedItems = items.map((user) => {
      if (user.userOrganizations) {
        // Filter to only include active organizations
        user.userOrganizations = user.userOrganizations
          .filter((userOrg) => userOrg.status === 'active')
          .map((userOrg) => {
            (userOrg as any).organizationName =
              userOrg.organization?.name || null;
            return userOrg;
          });
      }
      return user;
    });

    return {
      items: transformedItems,
      total,
      page,
      limit,
      totalPages,
    };
  }

  /**
   * Get users by role for dropdown purposes
   * Returns only userId and full name (firstName + lastName)
   * Special case: When requesting "Student" role, also includes "Learner" role
   * For "Coach" role: Uses baseRoleId matching logic and organization filtering
   * Can optionally filter by organizationId for other roles
   */
  async getUsersByRole(
    role: string,
    currentUser?: any,
    organizationId?: string,
  ): Promise<
    Array<{
      userId: string;
      fullName: string;
    }>
  > {
    this.logger.log(
      `Getting users by role: ${role}${organizationId ? ` for organization: ${organizationId}` : ''}`,
    );

    const isSuperadmin = currentUser
      ? TenantFilterUtils.isSuperadmin(currentUser)
      : false;
    const userOrgIds = currentUser
      ? TenantFilterUtils.getUserOrganizationIds(currentUser)
      : [];

    // Special handling for Coach role
    if (role.toLowerCase() === 'coach') {
      // Find the coach base role (system role with persona='coach')
      const coachBaseRole = await this.roleRepo.findOne({
        where: {
          persona: 'coach',
          organizationId: IsNull(),
          isSystemRole: true,
        },
      });

      if (!coachBaseRole) {
        this.logger.warn('Coach base role not found in system');
        return [];
      }

      // Build query to find users with coach role
      const queryBuilder = this.userRepository
        .createQueryBuilder('user')
        .leftJoinAndSelect('user.roles', 'roles')
        .leftJoinAndSelect('user.userOrganizations', 'userOrganizations')
        .where('user.status = :status', { status: 1 }) // Only active users
        .andWhere(
          '(roles.baseRoleId = :coachBaseRoleId OR (roles.baseRoleId IS NULL AND roles.id = :coachBaseRoleId))',
          { coachBaseRoleId: coachBaseRole.id },
        );

      // Apply organization filtering
      // If organizationId is provided, use it; otherwise use currentUser's organizations for non-superadmin users
      if (organizationId) {
        // Filter by specific organizationId if provided
        queryBuilder.andWhere('userOrganizations.organizationId = :organizationId', {
          organizationId,
        });
      } else if (!isSuperadmin) {
        if (userOrgIds.length === 0) {
          // User has no organizations, return empty array
          this.logger.log('User has no organizations, returning empty array');
          return [];
        }
        // Filter by organization membership
        queryBuilder.andWhere('userOrganizations.organizationId IN (:...organizationIds)', {
          organizationIds: userOrgIds,
        });
      }

      queryBuilder
        .orderBy('user.firstName', 'ASC')
        .addOrderBy('user.lastName', 'ASC');

      const users = await queryBuilder.getMany();

      // Remove duplicates (in case user has multiple org memberships)
      const uniqueUsers = Array.from(
        new Map(users.map((user) => [user.userId, user])).values(),
      );

      const items = uniqueUsers.map((user) => ({
        userId: user.userId,
        fullName:
          `${user.firstName || ''} ${user.lastName || ''}`.trim() ||
          user.email ||
          'Unknown User',
      }));

      this.logger.log(`Found ${items.length} coaches`);

      return items;
    }

    // Original logic for other roles (Instructor, Student, etc.)
    // Special case: When requesting Student role, also include Learner role
    const rolesToSearch =
      role.toLowerCase() === 'student'
        ? ['student', 'learner']
        : [role.toLowerCase()];

    const queryBuilder = this.userRepository
      .createQueryBuilder('user')
      .leftJoinAndSelect('user.roles', 'roles')
      .where('LOWER(roles.name) IN (:...roles)', { roles: rolesToSearch })
      .andWhere('user.status = :status', { status: 1 }); // Only active users

    // Filter by organization
    if (organizationId) {
      // If organizationId is provided, filter by that specific organization
      queryBuilder
        .innerJoin(
          'user.userOrganizations',
          'userOrg',
          'userOrg.organizationId = :organizationId',
          { organizationId },
        );
    } else if (!isSuperadmin) {
      // If organizationId is not provided and user is not superadmin,
      // filter by user's organizations
      if (userOrgIds.length > 0) {
        queryBuilder
          .innerJoin(
            'user.userOrganizations',
            'userOrg',
            'userOrg.organizationId IN (:...organizationIds)',
            { organizationIds: userOrgIds },
          );
      } else {
        // User has no organizations, return empty array
        this.logger.log('User has no organizations, returning empty array');
        return [];
      }
    }
    // If organizationId is not provided and user is superadmin,
    // no organization filter is applied (returns all users with the role)

    queryBuilder
      .orderBy('user.firstName', 'ASC')
      .addOrderBy('user.lastName', 'ASC');

    const users = await queryBuilder.getMany();

    const items = users.map((user) => ({
      userId: user.userId,
      fullName:
        `${user.firstName || ''} ${user.lastName || ''}`.trim() ||
        user.email ||
        'Unknown User',
    }));

    this.logger.log(
      `Found ${users.length} users with role(s): ${rolesToSearch.join(', ')}${
        organizationId ? ` in organization: ${organizationId}` : ''
      }`,
    );

    return items;
  }

  async findOne(userId: string, currentUser?: User): Promise<User> {
    const user = await this.userRepository.findOne({
      where: { userId },
      relations: [
        'roles',
        'userOrganizations',
        'userOrganizations.organization',
      ],
    });
    if (!user) throw new NotFoundException('User not found');

    // Check if current user has access to this user
    if (currentUser) {
      const isSuperadmin = UserFilterUtils.isSuperadmin(currentUser);
      const currentUserId = currentUser.userId;

      if (!isSuperadmin && user.userId !== currentUserId) {
        throw new NotFoundException('User not found');
      }
    }

    // Transform userOrganizations to include organizationName
    if (user.userOrganizations) {
      user.userOrganizations = user.userOrganizations.map((userOrg) => {
        (userOrg as any).organizationName = userOrg.organization?.name || null;
        return userOrg;
      });
    }

    return user;
  }

  async findByEmail(email: string): Promise<User | null> {
    return this.userRepository.findOne({
      where: { email },
      relations: ['roles', 'roles.permissions'],
    });
  }

  async findByUsername(username: string): Promise<User | null> {
    return this.userRepository.findOne({ where: { username } });
  }

  async findByAuth0Id(auth0UserId: string): Promise<User | null> {
    return this.userRepository.findOne({ where: { auth0UserId } });
  }

  async update(
    userId: string,
    updateUserDto: UpdateUserDto,
    currentUser?: any,
  ): Promise<User> {
    try {
      this.logger.log(`Updating user ${userId} with data:`, updateUserDto);

      const user = await this.findOne(userId);
      this.logger.log(`Found user:`, {
        userId: user.userId,
        email: user.email,
      });

      if (updateUserDto.email || updateUserDto.username) {
        await this.checkUniqueConstraints(updateUserDto, userId);
      }

      const { roleIds, roleId, fullName, status, organizationId, ...updateData } =
        updateUserDto;

      // Handle fullName by splitting into firstName and lastName
      if (fullName) {
        const { firstName, lastName } =
          this.userUtilsService.splitFullName(fullName);
        updateData.firstName = firstName;
        updateData.lastName = lastName;
        this.logger.log(
          `Split fullName: ${fullName} -> firstName: ${firstName}, lastName: ${lastName}`,
        );
      }

      // Handle status conversion
      let processedStatus: number | undefined;
      if (status !== undefined) {
        if (status === 'active') {
          processedStatus = 1;
        } else if (status === 'inactive') {
          processedStatus = 0;
        } else {
          processedStatus = status as number;
        }
        this.logger.log(`Status conversion: ${status} -> ${processedStatus}`);
      }

      this.logger.log(`Update data after processing:`, updateData);
      Object.assign(user, updateData);

      // Assign processed status separately
      if (processedStatus !== undefined) {
        user.status = processedStatus;
      }

      // Handle role assignment with security check
      if (roleId) {
        this.logger.log(`Looking for role with ID: ${roleId}`);
        const role = await this.roleRepo.findOne({ where: { id: roleId } });
        if (!role) {
          throw new NotFoundException(`Role with ID ${roleId} not found`);
        }
        this.logger.log(`Found role:`, { id: role.id, name: role.name });

        // Security check: Only superadmins can assign superadmin role
        if (role.name === 'superadmin' && currentUser) {
          const isSuperadmin = currentUser.roles?.some(
            (r: any) =>
              (typeof r === 'string' && r === 'superadmin') ||
              (typeof r === 'object' && r.name === 'superadmin'),
          );

          if (!isSuperadmin) {
            throw new ForbiddenException(
              'Only superadmins can assign the superadmin role',
            );
          }
        }

        user.roles = [role];
      } else if (roleIds?.length) {
        this.logger.log(`Looking for roles with IDs: ${roleIds}`);
        const roles = await this.roleRepo.findBy({ id: In(roleIds) });
        this.logger.log(
          `Found roles:`,
          roles.map((r) => ({ id: r.id, name: r.name })),
        );

        // Security check: Only superadmins can assign superadmin role
        const hasSuperadminRole = roles.some((r) => r.name === 'superadmin');
        if (hasSuperadminRole && currentUser) {
          const isSuperadmin = currentUser.roles?.some(
            (r: any) =>
              (typeof r === 'string' && r === 'superadmin') ||
              (typeof r === 'object' && r.name === 'superadmin'),
          );

          if (!isSuperadmin) {
            throw new ForbiddenException(
              'Only superadmins can assign the superadmin role',
            );
          }
        }

        user.roles = roles;
      }

      this.logger.log(`Saving user with final data:`, {
        userId: user.userId,
        firstName: user.firstName,
        lastName: user.lastName,
        status: user.status,
        roles: user.roles?.map((r) => r.name),
      });

      // Save user first to ensure userId is persisted
      const savedUser = await this.userRepository.save(user);
      this.logger.log(`User updated successfully:`, {
        userId: savedUser.userId,
      });

      // If roles were updated, invalidate permission cache to ensure fresh permissions
      if (roleId || roleIds?.length) {
        // Reload user from database to ensure TypeORM has fresh entity data
        await this.userRepository.findOne({
          where: { userId: savedUser.userId },
          relations: ['roles', 'roles.permissions'],
        });
        
        // Invalidate permission cache so next permission check gets fresh data
        this.permissionCacheService.invalidateUserPermissions(savedUser.userId);
        this.logger.log(
          `Invalidated permission cache for user ${savedUser.userId} after role update`,
        );
      }

      // Handle organization assignment AFTER saving the user
      if (organizationId) {
        this.logger.log(`Processing organizationId: ${organizationId} for user: ${savedUser.userId}`);

        // Verify organization exists
        const organization = await this.organizationRepository.findOne({
          where: { organizationId },
        });

        if (!organization) {
          throw new NotFoundException(
            `Organization with ID ${organizationId} not found`,
          );
        }

        // Check if user already has this organization
        const existingUserOrg = await this.userOrganizationRepository.findOne({
          where: {
            userId: savedUser.userId,
            organizationId,
          },
        });

        if (!existingUserOrg) {
          // Check if user has any other active organizations
          const existingUserOrgs = await this.userOrganizationRepository.find({
            where: {
              userId: savedUser.userId,
              status: 'active',
            },
          });

          // Deactivate old organizations if user is being assigned to a new one
          if (existingUserOrgs.length > 0) {
            for (const oldUserOrg of existingUserOrgs) {
              oldUserOrg.status = 'inactive';
              await this.userOrganizationRepository.save(oldUserOrg);
              this.logger.log(
                `✅ Deactivated old organization ${oldUserOrg.organizationId} for user ${savedUser.email}`,
              );
            }
          }

          // Reload user with roles to get the latest role information
          const userWithRoles = await this.userRepository.findOne({
            where: { userId: savedUser.userId },
            relations: ['roles'],
          });

          // Get user's role to determine if they should be admin
          const userRole = userWithRoles?.roles?.[0] || user.roles?.[0];
          const roleNameLower = userRole?.name?.toLowerCase() || '';
          const isAdmin =
            roleNameLower.includes('admin') ||
            roleNameLower === 'organization_admin';

          // Create new user-organization relationship using saved user's ID
          const userOrg = this.userOrganizationRepository.create({
            userId: savedUser.userId,
            organizationId,
            isAdmin,
            role: userRole?.name || null,
            status: 'active',
          });

          this.logger.log(`Creating UserOrganization with:`, {
            userId: savedUser.userId,
            organizationId,
            isAdmin,
            role: userRole?.name || null,
          });

          const savedUserOrg = await this.userOrganizationRepository.save(userOrg);
          this.logger.log(
            `✅ Assigned user ${savedUser.email} (${savedUser.userId}) to organization ${organization.name} (isAdmin: ${isAdmin}). UserOrg ID: ${savedUserOrg.userOrgId}`,
          );
        } else {
          // User already has this organization
          // Check if there are other active organizations and deactivate them
          const otherActiveOrgs = await this.userOrganizationRepository.find({
            where: {
              userId: savedUser.userId,
              status: 'active',
              organizationId: Not(organizationId),
            },
          });

          if (otherActiveOrgs.length > 0) {
            for (const oldUserOrg of otherActiveOrgs) {
              oldUserOrg.status = 'inactive';
              await this.userOrganizationRepository.save(oldUserOrg);
              this.logger.log(
                `✅ Deactivated old organization ${oldUserOrg.organizationId} for user ${savedUser.email}`,
              );
            }
          }

          // Reload user with roles to get the latest role information
          const userWithRoles = await this.userRepository.findOne({
            where: { userId: savedUser.userId },
            relations: ['roles'],
          });

          // Get user's current role to determine if they should be admin
          const userRole = userWithRoles?.roles?.[0] || user.roles?.[0];
          const roleNameLower = userRole?.name?.toLowerCase() || '';
          const isAdmin =
            roleNameLower.includes('admin') ||
            roleNameLower === 'organization_admin';

          // Update existing relationship with latest role and admin status
          let needsUpdate = false;
          if (existingUserOrg.status !== 'active') {
            existingUserOrg.status = 'active';
            needsUpdate = true;
          }
          if (existingUserOrg.role !== userRole?.name) {
            existingUserOrg.role = userRole?.name || null;
            needsUpdate = true;
          }
          if (existingUserOrg.isAdmin !== isAdmin) {
            existingUserOrg.isAdmin = isAdmin;
            needsUpdate = true;
          }

          if (needsUpdate) {
            await this.userOrganizationRepository.save(existingUserOrg);
            this.logger.log(
              `✅ Updated user-organization relationship for user ${savedUser.email} and organization ${organization.name} (role: ${userRole?.name || 'none'}, isAdmin: ${isAdmin})`,
            );
          } else {
            this.logger.log(
              `ℹ️ User ${savedUser.email} already has active relationship with organization ${organization.name}`,
            );
          }
        }
      }

      // Reload user with organizations for response
      const userWithOrganizations = await this.userRepository.findOne({
        where: { userId: savedUser.userId },
        relations: ['userOrganizations', 'userOrganizations.organization'],
      });

      return userWithOrganizations || savedUser;
    } catch (error) {
      this.logger.error(
        `Failed to update user ${userId}:`,
        error.message,
        error.stack,
      );
      if (
        error instanceof ConflictException ||
        error instanceof NotFoundException
      ) {
        throw error;
      }
      throw new InternalServerErrorException(
        `Failed to update user: ${error.message}`,
      );
    }
  }

  async delete(userId: string): Promise<void> {
    const result = await this.userRepository.delete(userId);
    if (result.affected === 0) {
      throw new NotFoundException('User not found');
    }
  }

  async updateStatus(userId: string, status: number): Promise<User> {
    try {
      const user = await this.findOne(userId);
      user.status = status;
      return await this.userRepository.save(user);
    } catch (error) {
      if (error instanceof NotFoundException) {
        throw error;
      }
      throw new InternalServerErrorException('Failed to update user status');
    }
  }

  async resetPassword(
    userId: string,
    frontendUrl?: string,
  ): Promise<{ user: User; password: string }> {
    try {
      const user = await this.findOne(userId);

      // Generate new password
      const newPassword = this.userUtilsService.generatePassword();

      // Update user's password (will be hashed by entity lifecycle hook)
      user.password = newPassword;
      await this.userRepository.save(user);

      // Send email with new password
      const fullName =
        `${user.firstName || ''} ${user.lastName || ''}`.trim() ||
        user.username;
      const emailSent = await this.emailService.sendUserCredentials({
        email: user.email,
        password: newPassword,
        fullName: fullName,
        frontendUrl: frontendUrl,
      });

      if (!emailSent) {
        this.logger.warn(
          `Failed to send password reset email to user ${userId}`,
        );
      }

      return { user, password: newPassword };
    } catch (error) {
      if (error instanceof NotFoundException) {
        throw error;
      }
      throw new InternalServerErrorException('Failed to reset user password');
    }
  }

  async updateLastActive(userId: string): Promise<User> {
    const user = await this.findOne(userId);
    user.lastActive = new Date();
    return this.userRepository.save(user);
  }

  async updateStripeSubscription(
    userId: string,
    stripeSubId: string,
    stripeCustomerId: string,
    expirationDate: Date,
  ): Promise<User> {
    const user = await this.findOne(userId);
    user.stripeSubId = stripeSubId;
    user.stripeCustomerId = stripeCustomerId;
    user.stripeSubExpirationDate = expirationDate;
    return this.userRepository.save(user);
  }

  async exportUsersCsv(
    exportDto: ExportUsersCsvDto,
  ): Promise<{ csvContent: string; filename: string }> {
    try {
      let users: User[];

      if (exportDto.userIds && exportDto.userIds.length > 0) {
        // Export specific users by IDs
        users = await this.userRepository.find({
          where: { userId: In(exportDto.userIds) },
          relations: ['roles', 'permissions'],
          order: { dateCreated: 'DESC' }, // Order by dateCreated in descending order
        });

        if (users.length !== exportDto.userIds.length) {
          const foundIds = users.map((user) => user.userId);
          const missingIds = exportDto.userIds.filter(
            (id) => !foundIds.includes(id),
          );
          this.logger.warn(`Some user IDs not found: ${missingIds.join(', ')}`);
        }
      } else if (exportDto.all === 'all') {
        // Export all users
        users = await this.userRepository.find({
          relations: ['roles', 'permissions'],
          order: { dateCreated: 'DESC' }, // Order by dateCreated in descending order
        });
      } else {
        throw new BadRequestException(
          'Either userIds array or "all" parameter must be provided',
        );
      }

      if (users.length === 0) {
        throw new NotFoundException('No users found for export');
      }

      // Generate CSV content
      const csvContent = this.generateCsvContent(users);

      // Generate filename with timestamp
      const timestamp = new Date()
        .toISOString()
        .replace(/[:.]/g, '-')
        .split('T')[0];
      const filename = `users_export_${timestamp}.csv`;

      return { csvContent, filename };
    } catch (error) {
      this.logger.error(
        `Failed to export users CSV: ${error.message}`,
        error.stack,
      );
      if (
        error instanceof BadRequestException ||
        error instanceof NotFoundException
      ) {
        throw error;
      }
      throw new InternalServerErrorException('Failed to export users CSV');
    }
  }

  async deleteOwnAccount(
    userId: string,
    deleteAccountDto?: DeleteAccountDto,
  ): Promise<void> {
    // Optional confirmation check
    if (
      deleteAccountDto?.confirmation &&
      deleteAccountDto.confirmation !== 'DELETE'
    ) {
      throw new BadRequestException(
        'Invalid confirmation. Please type "DELETE" to confirm account deletion.',
      );
    }

    try {
      // Start a transaction to ensure all deletions succeed or none do
      await this.userRepository.manager.transaction(
        async (transactionalEntityManager) => {
          // 1. Find user with all relations to ensure they exist
          const user = await transactionalEntityManager.findOne(User, {
            where: { userId },
            relations: [
              'roles',
              'permissions',
              'profile',
              'careerObjectives',
              'learningGoals',
              'employmentHistory',
              'profileQuestionAnswers',
            ],
          });

          if (!user) {
            throw new NotFoundException('User not found');
          }

          this.logger.log(`Starting account deletion for user: ${userId}`);

          // 2. Delete profile-related files first (profile images, resumes, etc.)
          if (user.imageUrl) {
            try {
              // Note: This should integrate with your file storage service
              // For now, we'll just clear the reference
              this.logger.warn(
                `Profile image cleanup needed for user ${userId}: ${user.imageUrl}`,
              );
            } catch (error) {
              this.logger.error(
                `Failed to delete profile image: ${error.message}`,
              );
            }
          }

          if (user.bannerUrl) {
            try {
              this.logger.warn(
                `Banner image cleanup needed for user ${userId}: ${user.bannerUrl}`,
              );
            } catch (error) {
              this.logger.error(
                `Failed to delete banner image: ${error.message}`,
              );
            }
          }

          // 3. Delete profile and related data
          if (user.profile?.resumePath) {
            try {
              this.logger.warn(
                `Resume file cleanup needed for user ${userId}: ${user.profile.resumePath}`,
              );
            } catch (error) {
              this.logger.error(
                `Failed to delete resume file: ${error.message}`,
              );
            }
          }

          // 4. Delete user interactions and progress data
          try {
            await transactionalEntityManager
              .createQueryBuilder()
              .delete()
              .from('user_course_interactions')
              .where('user_id = :userId', { userId })
              .execute();

            await transactionalEntityManager
              .createQueryBuilder()
              .delete()
              .from('user_resource_interactions')
              .where('user_id = :userId', { userId })
              .execute();
          } catch (error) {
            this.logger.error(
              `Failed to delete user interactions: ${error.message}`,
            );
            throw new InternalServerErrorException(
              'Failed to delete user interaction data',
            );
          }

          // 5. Delete user profile and related entities
          try {
            await transactionalEntityManager
              .createQueryBuilder()
              .delete()
              .from('profile_question_answers')
              .where('user_id = :userId', { userId })
              .execute();

            await transactionalEntityManager
              .createQueryBuilder()
              .delete()
              .from('career_objectives')
              .where('user_id = :userId', { userId })
              .execute();

            await transactionalEntityManager
              .createQueryBuilder()
              .delete()
              .from('learning_goals')
              .where('user_id = :userId', { userId })
              .execute();

            await transactionalEntityManager
              .createQueryBuilder()
              .delete()
              .from('employment_history')
              .where('user_id = :userId', { userId })
              .execute();

            await transactionalEntityManager
              .createQueryBuilder()
              .delete()
              .from('user_profile')
              .where('user_id = :userId', { userId })
              .execute();
          } catch (error) {
            this.logger.error(
              `Failed to delete user profile data: ${error.message}`,
            );
            throw new InternalServerErrorException(
              'Failed to delete user profile data',
            );
          }

          // 6. Handle courses and resources created by the user
          // Set creator to null instead of deleting (preserves content for other users)
          try {
            await transactionalEntityManager
              .createQueryBuilder()
              .update('course')
              .set({ created_by: null })
              .where('created_by = :userId', { userId })
              .execute();

            await transactionalEntityManager
              .createQueryBuilder()
              .update('resources')
              .set({ created_by: null })
              .where('created_by = :userId', { userId })
              .execute();
          } catch (error) {
            this.logger.error(
              `Failed to update content ownership: ${error.message}`,
            );
            // This is not critical, so we'll continue
          }

          // 7. Remove role assignments (many-to-many relationships)
          try {
            await transactionalEntityManager
              .createQueryBuilder()
              .delete()
              .from('user_roles')
              .where('user_id = :userId', { userId })
              .execute();
          } catch (error) {
            this.logger.error(
              `Failed to remove role assignments: ${error.message}`,
            );
            throw new InternalServerErrorException(
              'Failed to remove role assignments',
            );
          }

          // 8. Remove permission assignments (many-to-many relationships)
          try {
            await transactionalEntityManager
              .createQueryBuilder()
              .delete()
              .from('user_permissions')
              .where('user_id = :userId', { userId })
              .execute();
          } catch (error) {
            this.logger.error(
              `Failed to remove permission assignments: ${error.message}`,
            );
            // This might not exist in all setups, so we'll continue
          }

          // 9. Finally, delete the user
          // Note: Entities with CASCADE relationships will be handled automatically
          const result = await transactionalEntityManager.delete(User, userId);
          if (result.affected === 0) {
            throw new NotFoundException('User not found during deletion');
          }

          this.logger.log(`User account deleted successfully: ${userId}`);
        },
      );
    } catch (error) {
      this.logger.error(
        `Failed to delete user account ${userId}: ${error.message}`,
        error.stack,
      );

      if (
        error instanceof NotFoundException ||
        error instanceof BadRequestException
      ) {
        throw error;
      }

      throw new InternalServerErrorException(
        'Failed to delete user account. Please try again later.',
      );
    }
  }

  private generateCsvContent(users: User[]): string {
    // Define CSV headers
    const headers = [
      'User ID',
      'First Name',
      'Last Name',
      'Email',
      'Username',
      'Phone Number',
      'Department',
      'Join Date',
      'Status',
      'Date Created',
      'Subscription Product Names',
    ];

    // Generate CSV rows
    const rows = users.map((user) => [
      user.userId,
      user.firstName || '',
      user.lastName || '',
      user.email,
      user.username,
      user.phoneNumber || '',
      user.department || '',
      user.joinDate ? user.joinDate.toISOString().split('T')[0] : '',
      user.status,
      user.dateCreated ? user.dateCreated.toISOString().split('T')[0] : '',
      user.subscriptionProductNames?.join('; ') || '',
    ]);

    // Escape CSV values (handle commas, quotes, and newlines)
    const escapeCsvValue = (value: string): string => {
      if (value.includes(',') || value.includes('"') || value.includes('\n')) {
        return `"${value.replace(/"/g, '""')}"`;
      }
      return value;
    };

    // Combine headers and rows
    const csvRows = [
      headers.map(escapeCsvValue).join(','),
      ...rows.map((row) =>
        row.map((cell) => escapeCsvValue(String(cell))).join(','),
      ),
    ];

    return csvRows.join('\n');
  }

  private async checkUniqueConstraints(
    dto: CreateUserDto | UpdateUserDto,
    currentUserId?: string,
  ) {
    if (dto.email) {
      const existingEmail = await this.userRepository.findOne({
        where: { email: dto.email },
      });
      if (existingEmail && existingEmail.userId !== currentUserId) {
        throw new ConflictException('Email already in use');
      }
    }

    if (dto.username) {
      const existingUsername = await this.userRepository.findOne({
        where: { username: dto.username },
      });
      if (existingUsername && existingUsername.userId !== currentUserId) {
        throw new ConflictException('Username already taken');
      }
    }

    if (dto.auth0UserId) {
      const existingAuth0Id = await this.userRepository.findOne({
        where: { auth0UserId: dto.auth0UserId },
      });
      if (existingAuth0Id && existingAuth0Id.userId !== currentUserId) {
        throw new ConflictException(
          'Auth0 ID already associated with another user',
        );
      }
    }
  }

  // Role assignment methods
  async assignRoles(userId: string, roleIds: string[]): Promise<User> {
    const user = await this.findOne(userId);
    const roles = await this.roleRepo.findBy({ id: In(roleIds) });

    if (roles.length !== roleIds.length) {
      throw new NotFoundException('One or more roles not found');
    }

    user.roles = roles;
    return await this.userRepository.save(user);
  }

  async removeRoles(userId: string, roleIds: string[]): Promise<User> {
    const user = await this.findOne(userId);
    user.roles = user.roles.filter((role) => !roleIds.includes(role.id));
    return await this.userRepository.save(user);
  }

  async getUserRoles(userId: string): Promise<Role[]> {
    const user = await this.userRepository.findOne({
      where: { userId },
      relations: ['roles', 'roles.permissions'],
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    return user.roles;
  }

  async getUserPermissions(userId: string): Promise<string[]> {
    const user = await this.userRepository.findOne({
      where: { userId },
      relations: ['roles', 'roles.permissions', 'permissions'],
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    // Get permissions from roles
    const rolePermissions = user.roles.flatMap((role) =>
      role.permissions.map((permission) => permission.name),
    );

    // Get direct permissions
    const directPermissions = user.permissions.map(
      (permission) => permission.name,
    );

    // Combine and remove duplicates
    return [...new Set([...rolePermissions, ...directPermissions])];
  }

  /**
   * Create a default user profile for a new user
   */
  private async createDefaultUserProfile(userId: string): Promise<UserProfile> {
    try {
      const defaultProfile = this.userProfileRepository.create({
        user: { userId },
        careerStage: 'Learner', // Default career stage
        skillsAndInterests: [], // Empty array for skills
        // Other fields will be null by default
      });

      return await this.userProfileRepository.save(defaultProfile);
    } catch (error) {
      this.logger.error(
        `Failed to create default profile for user ${userId}:`,
        error,
      );
      // Don't throw error here as profile creation failure shouldn't fail user creation
      throw error;
    }
  }

  // ===== QUICK STATS =====

  /**
   * Get quick stats for the user (courses completed, certificates earned, study streak)
   */
  async getQuickStats(userId: string): Promise<QuickStatsResponseDto> {
    try {
      // Count completed courses
      const coursesCompleted = await this.userCourseInteractionRepository.count(
        {
          where: {
            userId,
            interactionType: CourseInteractionType.COMPLETE,
            isActive: true,
          },
        },
      );

      // Count certificates earned using raw query
      // Using raw query since CertificationInstance entity doesn't exist in main src
      const certificatesResult = await this.userRepository.query(
        'SELECT COUNT(*) as count FROM certification_instance WHERE user_id = $1',
        [userId],
      );
      const certificatesEarned = parseInt(
        certificatesResult[0]?.count || '0',
        10,
      );

      // Study streak placeholder (returns 0 for now)
      const studyStreak = 0;

      return {
        coursesCompleted,
        certificatesEarned,
        studyStreak,
      };
    } catch (error) {
      this.logger.error(`Failed to get quick stats for user ${userId}:`, error);
      throw new InternalServerErrorException(
        'Failed to retrieve user statistics',
      );
    }
  }

  /**
   * Toggle or set user theme preference
   */
  async toggleTheme(
    userId: string,
    toggleThemeDto?: ToggleThemeDto,
  ): Promise<ThemeResponseDto> {
    try {
      // Find the user's profile
      const userProfile = await this.userProfileRepository.findOne({
        where: { user: { userId } },
        relations: ['user'],
      });

      if (!userProfile) {
        throw new NotFoundException('User profile not found');
      }

      let newTheme: 'dark' | 'light';

      if (toggleThemeDto?.theme) {
        // Set to specific theme
        newTheme = toggleThemeDto.theme;
      } else {
        // Toggle between themes
        newTheme = userProfile.theme === 'dark' ? 'light' : 'dark';
      }

      // Update the theme
      userProfile.theme = newTheme;
      await this.userProfileRepository.save(userProfile);

      this.logger.log(`Theme updated for user ${userId}: ${newTheme}`);

      return {
        theme: newTheme,
        message: 'Theme updated successfully',
      };
    } catch (error) {
      this.logger.error(`Failed to toggle theme for user ${userId}:`, error);
      if (error instanceof NotFoundException) {
        throw error;
      }
      throw new InternalServerErrorException(
        'Failed to update theme preference',
      );
    }
  }

  /**
   * Get user's current theme preference
   */
  async getCurrentTheme(userId: string): Promise<{ theme: 'dark' | 'light' }> {
    try {
      const userProfile = await this.userProfileRepository.findOne({
        where: { user: { userId } },
      });

      if (!userProfile) {
        throw new NotFoundException('User profile not found');
      }

      return { theme: userProfile.theme || 'light' };
    } catch (error) {
      this.logger.error(
        `Failed to get current theme for user ${userId}:`,
        error,
      );
      if (error instanceof NotFoundException) {
        throw error;
      }
      throw new InternalServerErrorException(
        'Failed to retrieve theme preference',
      );
    }
  }
}
