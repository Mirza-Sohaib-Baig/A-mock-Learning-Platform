import {
  Injectable,
  NotFoundException,
  ConflictException,
  BadRequestException,
  InternalServerErrorException,
  Logger,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ConfigService } from '@nestjs/config';
import { Organization } from '../entities/organization.entity';
import { OrganizationLogo, LogoType } from '../entities/organization-logo.entity';
import { UserOrganization } from '../entities/user-organization.entity';
import { User } from '../../users/entities/user.entity';
import { Role } from '../../roles/entities/role.entity';
import { CreateOrganizationDto } from '../dto/create-organization.dto';
import { UpdateOrganizationDto } from '../dto/update-organization.dto';
import { CreateOrganizationAdminDto } from '../dto/create-organization-admin.dto';
import { CreateOrganizationWithAdminDto } from '../dto/create-organization-with-admin.dto';
import {
  OrganizationAdminResponseDto,
  OrganizationAdminsListResponseDto,
} from '../dto/organization-admin-response.dto';
import { OrganizationResponseDto } from '../dto/organization-response.dto';
import { PermissionCacheService } from '../../../common/services/permission-cache.service';
import { EmailService } from '../../users/services/email.service';
import { SpacesService } from '../../courses/services/spaces.service';
import * as bcrypt from 'bcrypt';
import sharp from 'sharp';
import { v4 as uuidv4 } from 'uuid';

@Injectable()
export class OrganizationsService {
  private readonly logger = new Logger(OrganizationsService.name);
  private readonly logosContainerName: string;

  constructor(
    @InjectRepository(Organization)
    private organizationRepository: Repository<Organization>,
    @InjectRepository(OrganizationLogo)
    private organizationLogoRepository: Repository<OrganizationLogo>,
    @InjectRepository(UserOrganization)
    private userOrganizationRepository: Repository<UserOrganization>,
    @InjectRepository(User)
    private userRepository: Repository<User>,
    @InjectRepository(Role)
    private roleRepository: Repository<Role>,
    private permissionCacheService: PermissionCacheService,
    private readonly emailService: EmailService,
    private readonly spacesService: SpacesService,
    private readonly configService: ConfigService,
  ) {
    this.logosContainerName =
      this.configService.get<string>(
        'AZURE_STORAGE_ORGANIZATION_LOGOS_CONTAINER',
      ) || 'organization-logos';
  }

  /**
   * Validate logo dimensions using Sharp
   */
  private async validateLogoDimensions(
    file: Express.Multer.File,
    logoType: LogoType,
  ): Promise<{ width: number; height: number }> {
    try {
      const metadata = await sharp(file.buffer).metadata();

      if (!metadata.width || !metadata.height) {
        throw new BadRequestException(
          'Unable to read image dimensions. Please ensure the file is a valid image.',
        );
      }

      const { width, height } = metadata;

      // Validate dimensions based on logo type
      if (logoType === LogoType.LOGO) {
        if (width > 64 || height > 64) {
          throw new BadRequestException(
            `Logo dimensions must be exactly 64x64 pixels. Received: ${width}x${height}px`,
          );
        }
        if (width !== 64 || height !== 64) {
          throw new BadRequestException(
            `Logo dimensions must be exactly 64x64 pixels. Received: ${width}x${height}px`,
          );
        }
      } else if (logoType === LogoType.LOGO_WITH_NAME) {
        if (width > 256 || height > 60) {
          throw new BadRequestException(
            `Logo with name dimensions must be exactly 256x60 pixels. Received: ${width}x${height}px`,
          );
        }
        if (width !== 256 || height !== 60) {
          throw new BadRequestException(
            `Logo with name dimensions must be exactly 256x60 pixels. Received: ${width}x${height}px`,
          );
        }
      }

      return { width, height };
    } catch (error) {
      if (error instanceof BadRequestException) {
        throw error;
      }
      this.logger.error('Error validating logo dimensions:', error);
      throw new BadRequestException(
        'Failed to validate image dimensions. Please ensure the file is a valid image.',
      );
    }
  }

  /**
   * Upload logo file to Azure Blob Storage
   */
  private async uploadLogoFile(
    file: Express.Multer.File,
    organizationId: string,
    logoType: LogoType,
  ): Promise<{ fileKey: string; dimensions: { width: number; height: number } }> {
    // Validate dimensions
    const dimensions = await this.validateLogoDimensions(file, logoType);

    // Ensure container exists
    await this.spacesService.ensureContainerExists(this.logosContainerName);

    // Generate unique filename
    const fileExtension = file.originalname.split('.').pop() || 'png';
    const logoId = uuidv4();
    const fileKey = `organizations/${organizationId}/${logoType}/${logoId}.${fileExtension}`;

    // Upload to Azure Blob Storage (makePublic=false since we use SAS URLs)
    await this.spacesService.uploadFileFromBuffer(
      this.logosContainerName,
      fileKey,
      file.buffer,
      file.mimetype,
      false, // Don't make public, use SAS URLs
    );

    return { fileKey, dimensions };
  }

  async create(
    createOrganizationDto: CreateOrganizationDto,
    logoFile?: Express.Multer.File,
    logoWithNameFile?: Express.Multer.File,
  ): Promise<Organization> {
    try {
      // Validate file types and sizes only if files are provided
      const allowedMimeTypes = [
        'image/png',
        'image/jpeg',
        'image/jpg',
        'image/gif',
        'image/webp',
      ];
      const maxFileSize = 5 * 1024 * 1024; // 5MB

      if (logoFile) {
        if (!allowedMimeTypes.includes(logoFile.mimetype)) {
          throw new BadRequestException(
            'Invalid logo file type. Only PNG, JPG, JPEG, GIF, and WebP are allowed.',
          );
        }
        if (logoFile.size > maxFileSize) {
          throw new BadRequestException(
            'Logo file size exceeds 5MB limit.',
          );
        }
      }

      if (logoWithNameFile) {
        if (!allowedMimeTypes.includes(logoWithNameFile.mimetype)) {
          throw new BadRequestException(
            'Invalid logoWithName file type. Only PNG, JPG, JPEG, GIF, and WebP are allowed.',
          );
        }
        if (logoWithNameFile.size > maxFileSize) {
          throw new BadRequestException(
            'Logo with name file size exceeds 5MB limit.',
          );
        }
      }

      // Create organization first
      const organization = this.organizationRepository.create({
        ...createOrganizationDto,
        status: 'active',
      });
      const savedOrganization =
        await this.organizationRepository.save(organization);

      // Upload logo files only if provided
      if (logoFile || logoWithNameFile) {
        try {
          const uploadPromises: Promise<any>[] = [];
          const logoRecords: any[] = [];

          if (logoFile) {
            uploadPromises.push(
              this.uploadLogoFile(logoFile, savedOrganization.organizationId, LogoType.LOGO),
            );
          }

          if (logoWithNameFile) {
            uploadPromises.push(
              this.uploadLogoFile(
                logoWithNameFile,
                savedOrganization.organizationId,
                LogoType.LOGO_WITH_NAME,
              ),
            );
          }

          const uploadResults = await Promise.all(uploadPromises);

          let resultIndex = 0;

          if (logoFile) {
            const logoUpload = uploadResults[resultIndex++];
            const logoRecord = this.organizationLogoRepository.create({
              organizationId: savedOrganization.organizationId,
              logoType: LogoType.LOGO,
              fileName: logoFile.originalname,
              fileKey: logoUpload.fileKey,
              fileSize: logoFile.size,
              mimeType: logoFile.mimetype,
              width: logoUpload.dimensions.width,
              height: logoUpload.dimensions.height,
              isActive: true,
              uploadedAt: new Date(),
            });
            logoRecords.push(logoRecord);
          }

          if (logoWithNameFile) {
            const logoWithNameUpload = uploadResults[resultIndex++];
            const logoWithNameRecord = this.organizationLogoRepository.create({
              organizationId: savedOrganization.organizationId,
              logoType: LogoType.LOGO_WITH_NAME,
              fileName: logoWithNameFile.originalname,
              fileKey: logoWithNameUpload.fileKey,
              fileSize: logoWithNameFile.size,
              mimeType: logoWithNameFile.mimetype,
              width: logoWithNameUpload.dimensions.width,
              height: logoWithNameUpload.dimensions.height,
              isActive: true,
              uploadedAt: new Date(),
            });
            logoRecords.push(logoWithNameRecord);
          }

          if (logoRecords.length > 0) {
            await Promise.all(
              logoRecords.map((record) =>
                this.organizationLogoRepository.save(record),
              ),
            );
          }

          this.logger.log(
            `Successfully created organization ${savedOrganization.organizationId}${logoFile || logoWithNameFile ? ' with logos' : ''}`,
          );
        } catch (logoError) {
          // If logo upload fails, delete the organization
          await this.organizationRepository.remove(savedOrganization);
          throw logoError;
        }
      } else {
        this.logger.log(
          `Successfully created organization ${savedOrganization.organizationId} without logos`,
        );
      }

      return savedOrganization;
    } catch (error) {
      if (error.code === '23505') {
        // Unique constraint violation
        throw new ConflictException(
          'Organization with this name already exists',
        );
      }
      if (error instanceof BadRequestException) {
        throw error;
      }
      this.logger.error('Error creating organization:', error);
      throw error;
    }
  }

  async findAll(
    page: number = 1,
    limit: number = 10,
    search?: string,
  ): Promise<{
    organizations: OrganizationResponseDto[];
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  }> {
    const queryBuilder =
      this.organizationRepository.createQueryBuilder('organization');

    if (search) {
      queryBuilder.where(
        'organization.name ILIKE :search OR organization.email ILIKE :search',
        { search: `%${search}%` },
      );
    }

    const [organizations, total] = await queryBuilder
      .orderBy('organization.createdAt', 'DESC')
      .skip((page - 1) * limit)
      .take(limit)
      .getManyAndCount();

    // Fetch logos with SAS URLs for each organization
    const organizationsWithLogos: OrganizationResponseDto[] = await Promise.all(
      organizations.map(async (org) => {
        try {
          const logos = await this.getOrganizationLogosWithSasUrls(
            org.organizationId,
          );
          return {
            organizationId: org.organizationId,
            name: org.name,
            address: org.address,
            email: org.email,
            config: org.config,
            status: org.status,
            description: org.description,
            phoneNumber: org.phoneNumber,
            website: org.website,
            createdAt: org.createdAt,
            updatedAt: org.updatedAt,
            logos: Object.keys(logos).length > 0 ? logos : {},
          } as OrganizationResponseDto;
        } catch (error) {
          this.logger.error(
            `Failed to fetch logos for organization ${org.organizationId}:`,
            error,
          );
          return {
            organizationId: org.organizationId,
            name: org.name,
            address: org.address,
            email: org.email,
            config: org.config,
            status: org.status,
            description: org.description,
            phoneNumber: org.phoneNumber,
            website: org.website,
            createdAt: org.createdAt,
            updatedAt: org.updatedAt,
            logos: {},
          } as OrganizationResponseDto;
        }
      }),
    );

    return {
      organizations: organizationsWithLogos,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  /**
   * Get all organizations as a simple list (for dropdowns)
   * Returns only id and name for simplicity
   */
  async findAllSimple(): Promise<
    Array<{ organizationId: string; name: string }>
  > {
    const organizations = await this.organizationRepository.find({
      select: ['organizationId', 'name'],
      where: { status: 'active' },
      order: { name: 'ASC' },
    });

    return organizations.map((org) => ({
      organizationId: org.organizationId,
      name: org.name,
    }));
  }

  /**
   * Get organization entity by ID (for internal use)
   */
  private async findOneEntity(id: string): Promise<Organization> {
    const organization = await this.organizationRepository.findOne({
      where: { organizationId: id },
      relations: ['userOrganizations', 'userOrganizations.user'],
    });

    if (!organization) {
      throw new NotFoundException('Organization not found');
    }

    return organization;
  }

  /**
   * Get organization with logos for API response
   */
  async findOne(id: string): Promise<OrganizationResponseDto> {
    const organization = await this.findOneEntity(id);

    // Fetch logos with SAS URLs
    try {
      const logos = await this.getOrganizationLogosWithSasUrls(
        organization.organizationId,
      );
      return {
        organizationId: organization.organizationId,
        name: organization.name,
        address: organization.address,
        email: organization.email,
        config: organization.config,
        status: organization.status,
        description: organization.description,
        phoneNumber: organization.phoneNumber,
        website: organization.website,
        createdAt: organization.createdAt,
        updatedAt: organization.updatedAt,
        logos: Object.keys(logos).length > 0 ? logos : {},
      } as OrganizationResponseDto;
    } catch (error) {
      this.logger.error(
        `Failed to fetch logos for organization ${organization.organizationId}:`,
        error,
      );
      return {
        organizationId: organization.organizationId,
        name: organization.name,
        address: organization.address,
        email: organization.email,
        config: organization.config,
        status: organization.status,
        description: organization.description,
        phoneNumber: organization.phoneNumber,
        website: organization.website,
        createdAt: organization.createdAt,
        updatedAt: organization.updatedAt,
        logos: {},
      } as OrganizationResponseDto;
    }
  }

  async update(
    id: string,
    updateOrganizationDto: UpdateOrganizationDto,
    logoFile?: Express.Multer.File,
    logoWithNameFile?: Express.Multer.File,
  ): Promise<Organization> {
    const organization = await this.findOneEntity(id);

    Object.assign(organization, updateOrganizationDto);
    const savedOrganization =
      await this.organizationRepository.save(organization);

    // Upload and upsert logos if provided
    if (logoFile || logoWithNameFile) {
      const allowedMimeTypes = [
        'image/png',
        'image/jpeg',
        'image/jpg',
        'image/gif',
        'image/webp',
      ];
      const maxFileSize = 5 * 1024 * 1024; // 5MB

      if (logoFile) {
        if (!allowedMimeTypes.includes(logoFile.mimetype)) {
          throw new BadRequestException(
            'Invalid logo file type. Only PNG, JPG, JPEG, GIF, and WebP are allowed.',
          );
        }
        if (logoFile.size > maxFileSize) {
          throw new BadRequestException('Logo file size exceeds 5MB limit.');
        }
      }

      if (logoWithNameFile) {
        if (!allowedMimeTypes.includes(logoWithNameFile.mimetype)) {
          throw new BadRequestException(
            'Invalid logoWithName file type. Only PNG, JPG, JPEG, GIF, and WebP are allowed.',
          );
        }
        if (logoWithNameFile.size > maxFileSize) {
          throw new BadRequestException(
            'Logo with name file size exceeds 5MB limit.',
          );
        }
      }

      try {
        const uploadPromises: Promise<{
          fileKey: string;
          dimensions: { width: number; height: number };
        }>[] = [];
        if (logoFile) {
          uploadPromises.push(
            this.uploadLogoFile(logoFile, id, LogoType.LOGO),
          );
        }
        if (logoWithNameFile) {
          uploadPromises.push(
            this.uploadLogoFile(
              logoWithNameFile,
              id,
              LogoType.LOGO_WITH_NAME,
            ),
          );
        }

        const uploadResults = await Promise.all(uploadPromises);
        let resultIndex = 0;

        if (logoFile) {
          const logoUpload = uploadResults[resultIndex++];
          await this.upsertOrganizationLogo(id, LogoType.LOGO, {
            fileName: logoFile.originalname,
            fileKey: logoUpload.fileKey,
            fileSize: logoFile.size,
            mimeType: logoFile.mimetype,
            width: logoUpload.dimensions.width,
            height: logoUpload.dimensions.height,
          });
        }

        if (logoWithNameFile) {
          const logoWithNameUpload = uploadResults[resultIndex++];
          await this.upsertOrganizationLogo(id, LogoType.LOGO_WITH_NAME, {
            fileName: logoWithNameFile.originalname,
            fileKey: logoWithNameUpload.fileKey,
            fileSize: logoWithNameFile.size,
            mimeType: logoWithNameFile.mimetype,
            width: logoWithNameUpload.dimensions.width,
            height: logoWithNameUpload.dimensions.height,
          });
        }

        this.logger.log(
          `Successfully updated logos for organization ${id}`,
        );
      } catch (logoError) {
        if (logoError instanceof BadRequestException) {
          throw logoError;
        }
        this.logger.error(
          `Failed to update logos for organization ${id}:`,
          logoError,
        );
        throw logoError;
      }
    }

    return savedOrganization;
  }

  /**
   * Upsert a single organization logo (update existing or create new by organizationId + logoType)
   */
  private async upsertOrganizationLogo(
    organizationId: string,
    logoType: LogoType,
    data: {
      fileName: string;
      fileKey: string;
      fileSize: number;
      mimeType: string;
      width: number;
      height: number;
    },
  ): Promise<void> {
    const existing = await this.organizationLogoRepository.findOne({
      where: { organizationId, logoType },
    });

    if (existing) {
      existing.fileName = data.fileName;
      existing.fileKey = data.fileKey;
      existing.fileSize = data.fileSize;
      existing.mimeType = data.mimeType;
      existing.width = data.width;
      existing.height = data.height;
      existing.uploadedAt = new Date();
      existing.isActive = true;
      await this.organizationLogoRepository.save(existing);
    } else {
      const record = this.organizationLogoRepository.create({
        organizationId,
        logoType,
        fileName: data.fileName,
        fileKey: data.fileKey,
        fileSize: data.fileSize,
        mimeType: data.mimeType,
        width: data.width,
        height: data.height,
        isActive: true,
        uploadedAt: new Date(),
      });
      await this.organizationLogoRepository.save(record);
    }
  }

  async remove(id: string): Promise<void> {
    const organization = await this.findOneEntity(id);
    await this.organizationRepository.remove(organization);
  }

  async createOrganizationAdmin(
    createAdminDto: CreateOrganizationAdminDto,
    frontendUrl?: string,
  ): Promise<{
    user: User;
    userOrganization: UserOrganization;
    password: string;
  }> {
    // Enforce password rules (same as create user): required, min 8 characters
    const password = createAdminDto.password;
    if (!password || typeof password !== 'string') {
      throw new BadRequestException('Password is required');
    }
    if (password.length < 8) {
      throw new BadRequestException(
        'Password must be at least 8 characters long',
      );
    }

    // Check if organization exists
    const organization = await this.findOneEntity(createAdminDto.organizationId);

    // Check if user already exists
    const existingUser = await this.userRepository.findOne({
      where: [
        { email: createAdminDto.email },
        { username: createAdminDto.username },
      ],
    });

    if (existingUser) {
      throw new ConflictException(
        'User with this email or username already exists',
      );
    }

    // Create user
    const user = this.userRepository.create({
      email: createAdminDto.email,
      username: createAdminDto.username,
      firstName: createAdminDto.firstName,
      lastName: createAdminDto.lastName,
      password: createAdminDto.password,
      status: 1, // Active
    });

    const savedUser = await this.userRepository.save(user);

    // Assign roles to the user based on the role specified
    const roleName = createAdminDto.role ?? 'admin';
    
    // Validate that the role exists in the system
    const role = await this.roleRepository.findOne({
      where: { name: roleName },
    });

    if (!role) {
      throw new NotFoundException(
        `Role '${roleName}' not found in system. Please provide a valid role name.`,
      );
    }

    // Load user with roles to update the relationship
    const userWithRoles = await this.userRepository.findOne({
      where: { userId: savedUser.userId },
      relations: ['roles'],
    });

    if (userWithRoles) {
      userWithRoles.roles = [...(userWithRoles.roles || []), role];
      await this.userRepository.save(userWithRoles);
      console.log(`✅ Assigned ${roleName} role to user ${savedUser.email}`);
    }

    // Create user-organization relationship
    const userOrganization = this.userOrganizationRepository.create({
      userId: savedUser.userId,
      organizationId: createAdminDto.organizationId,
      isAdmin: createAdminDto.isAdmin ?? true,
      role: createAdminDto.role ?? 'admin',
      status: 'active',
    });

    const savedUserOrganization =
      await this.userOrganizationRepository.save(userOrganization);

    // Send email with credentials
    try {
      const fullName = `${createAdminDto.firstName} ${createAdminDto.lastName}`.trim();
      
      console.log(
        '📧 Attempting to send email to:',
        createAdminDto.email,
      );
      console.log('📧 Password from DTO:', createAdminDto.password);
      console.log('📧 Full name:', fullName);

      const emailResult = await this.emailService.sendUserCredentials({
        email: createAdminDto.email,
        password: createAdminDto.password,
        fullName: fullName,
        frontendUrl: frontendUrl,
      });

      console.log('📧 Email sending result:', emailResult);

      if (emailResult) {
        console.log(
          '✅ Email sent successfully to:',
          createAdminDto.email,
        );
      } else {
        console.log('❌ Email sending failed for:', createAdminDto.email);
      }
    } catch (emailError) {
      // Log email error but don't fail the user creation
      console.error('❌ Failed to send email:', emailError);
      console.error('❌ Email error details:', {
        email: createAdminDto.email,
        error: emailError.message,
        stack: emailError.stack,
      });
    }

    return {
      user: savedUser,
      userOrganization: savedUserOrganization,
      password: createAdminDto.password,
    };
  }

  /**
   * Public (unauthenticated) flow: create an organization and an admin user in one call.
   * Used e.g. for beta signup or self-service org registration.
   */
  async createOrganizationWithAdmin(
    dto: CreateOrganizationWithAdminDto,
    frontendUrl?: string,
  ): Promise<{
    organization: Organization;
    user: Omit<User, 'password'> & { password?: undefined };
    userOrganization: UserOrganization;
  }> {
    // 1. Create organization (no logos)
    const createOrgDto: CreateOrganizationDto = {
      name: dto.organizationName.trim(),
      description: dto.description,
      email: dto.organizationEmail,
      address: dto.organizationAddress,
      website: dto.organizationWebsite,
      phoneNumber: dto.organizationPhoneNumber,
    };
    const organization = await this.create(createOrgDto);

    // 2. Resolve username: use provided or derive from email (ensure unique)
    let username = dto.username?.trim();
    if (!username) {
      const localPart = dto.email.split('@')[0] || 'user';
      username = localPart.replace(/[^a-zA-Z0-9]/g, '_').slice(0, 40) || 'user';
      let candidate = username;
      let suffix = 0;
      while (await this.userRepository.findOne({ where: { username: candidate } })) {
        suffix += 1;
        candidate = `${username}_${suffix}`.slice(0, 50);
      }
      username = candidate;
    } else {
      const existing = await this.userRepository.findOne({ where: { username } });
      if (existing) {
        await this.organizationRepository.remove(organization);
        throw new ConflictException(
          'User with this username already exists. Please provide a different username.',
        );
      }
    }

    const createAdminDto: CreateOrganizationAdminDto = {
      organizationId: organization.organizationId,
      email: dto.email,
      firstName: dto.firstName,
      lastName: dto.lastName,
      username,
      password: dto.password,
      role: 'admin',
      isAdmin: true,
    };

    try {
      const result = await this.createOrganizationAdmin(createAdminDto, frontendUrl);
      const { user, userOrganization, password: _password } = result;
      const { password: _p, ...userWithoutPassword } = user;
      return {
        organization,
        user: userWithoutPassword as Omit<User, 'password'> & { password?: undefined },
        userOrganization,
      };
    } catch (err) {
      await this.organizationRepository.remove(organization);
      throw err;
    }
  }

  async getOrganizationAdmins(
    page: number = 1,
    limit: number = 10,
    search?: string,
    organizationId?: string,
  ): Promise<OrganizationAdminsListResponseDto> {
    try {
      const queryBuilder = this.userOrganizationRepository
        .createQueryBuilder('userOrg')
        .leftJoinAndSelect('userOrg.user', 'user')
        .leftJoinAndSelect('user.roles', 'roles')
        .leftJoinAndSelect('userOrg.organization', 'organization')
        .where('userOrg.status = :status', { status: 'active' });

      if (organizationId) {
        queryBuilder.andWhere('userOrg.organizationId = :organizationId', {
          organizationId,
        });
      }

      if (search) {
        const trimmedSearch = search.trim();
        const searchParts = trimmedSearch.split(/\s+/);
        
        // If search contains space(s), treat it as full name search
        if (searchParts.length > 1) {
          const firstNamePart = `%${searchParts[0]}%`;
          const lastNamePart = `%${searchParts[searchParts.length - 1]}%`;
          
          // Search for full name: firstName matches first part AND lastName matches last part
          // OR firstName matches last part AND lastName matches first part (to handle reverse order)
          queryBuilder.andWhere(
            '((user.firstName ILIKE :firstNamePart AND user.lastName ILIKE :lastNamePart) OR ' +
            '(user.firstName ILIKE :lastNamePart AND user.lastName ILIKE :firstNamePart) OR ' +
            'user.email ILIKE :search OR organization.name ILIKE :search)',
            {
              firstNamePart,
              lastNamePart,
              search: `%${trimmedSearch}%`,
            },
          );
        } else {
          // Single word search - search in individual fields
          queryBuilder.andWhere(
            '(user.firstName ILIKE :search OR user.lastName ILIKE :search OR user.email ILIKE :search OR organization.name ILIKE :search)',
            { search: `%${trimmedSearch}%` },
          );
        }
      }

      const [userOrganizations, total] = await queryBuilder
        .orderBy('userOrg.userOrgId', 'DESC')
        .skip((page - 1) * limit)
        .take(limit)
        .getManyAndCount();

      const admins: OrganizationAdminResponseDto[] = userOrganizations.map(
        (userOrg) => ({
          userId: userOrg.user?.userId || '',
          firstName: userOrg.user?.firstName || '',
          lastName: userOrg.user?.lastName || '',
          email: userOrg.user?.email || '',
          username: userOrg.user?.username || '',
          organizationId: userOrg.organization?.organizationId || '',
          organizationName: userOrg.organization?.name || '',
          role: userOrg.role,
          roleId: userOrg.user?.roles?.[0]?.id || null,
          isAdmin: userOrg.isAdmin,
          status: userOrg.status,
          createdAt: userOrg.createdAt,
          updatedAt: userOrg.updatedAt,
        }),
      );

      return {
        admins,
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      };
    } catch (error) {
      console.error('Error in getOrganizationAdmins:', error);
      throw new InternalServerErrorException(
        'Failed to retrieve organization admins',
      );
    }
  }

  async getOrganizationById(id: string): Promise<Organization> {
    return this.findOneEntity(id);
  }

  async updateOrganizationAdmin(
    userId: string,
    organizationId: string,
    updateData: any,
  ): Promise<{ user: any; userOrganization: any }> {
    console.log(
      `🔄 Updating organization admin: ${userId} for org: ${organizationId}`,
    );
    console.log('📝 Update data received:', updateData);

    // Find the user-organization relationship
    const userOrganization = await this.userOrganizationRepository.findOne({
      where: { userId, organizationId },
      relations: ['user', 'organization'],
    });

    if (!userOrganization) {
      throw new NotFoundException('Organization admin not found');
    }

    console.log('👤 Current user data:', {
      firstName: userOrganization.user.firstName,
      lastName: userOrganization.user.lastName,
      email: userOrganization.user.email,
      username: userOrganization.user.username,
    });

    // Update user information if provided
    const userUpdateData: any = {};
    if (updateData.firstName !== undefined)
      userUpdateData.firstName = updateData.firstName;
    if (updateData.lastName !== undefined)
      userUpdateData.lastName = updateData.lastName;
    if (updateData.email !== undefined) userUpdateData.email = updateData.email;
    if (updateData.username !== undefined)
      userUpdateData.username = updateData.username;
    if (updateData.password !== undefined)
      userUpdateData.password = updateData.password;

    // Update user if there are user fields to update
    if (Object.keys(userUpdateData).length > 0) {
      console.log('🔧 User update data:', userUpdateData);

      // Get the user first
      const userToUpdate = await this.userRepository.findOne({
        where: { userId },
      });

      if (userToUpdate) {
        // Update the user object
        Object.assign(userToUpdate, userUpdateData);
        await this.userRepository.save(userToUpdate);
        console.log(`✅ Updated user information for ${userId}`);
      } else {
        console.error(`❌ User not found: ${userId}`);
      }
    } else {
      console.log('ℹ️  No user fields to update');
    }

    // Update user-organization relationship
    const userOrgUpdateData: any = {};
    if (updateData.role !== undefined) userOrgUpdateData.role = updateData.role;
    if (updateData.isAdmin !== undefined)
      userOrgUpdateData.isAdmin = updateData.isAdmin;
    if (updateData.status !== undefined)
      userOrgUpdateData.status = updateData.status;

    // Update user-organization if there are relationship fields to update
    if (Object.keys(userOrgUpdateData).length > 0) {
      Object.assign(userOrganization, userOrgUpdateData);
      await this.userOrganizationRepository.save(userOrganization);
      console.log(`✅ Updated user-organization relationship for ${userId}`);
    }

    // If role is being updated, also update the user's roles
    if (updateData.role !== undefined) {
      const role = await this.roleRepository.findOne({
        where: { name: updateData.role },
      });

      if (!role) {
        throw new NotFoundException(
          `Role '${updateData.role}' not found in system. Please provide a valid role name.`,
        );
      }

      // Get current user with roles
      const userWithRoles = await this.userRepository.findOne({
        where: { userId },
        relations: ['roles'],
      });

      if (userWithRoles) {
        // Remove old roles and add new role
        userWithRoles.roles = [role];
        await this.userRepository.save(userWithRoles);
        console.log(
          `✅ Updated user role to ${updateData.role} for ${userId}`,
        );

        // Reload user from database to ensure TypeORM has fresh entity data
        // This is critical because TypeORM may cache the entity, and we need
        // the permission cache service to see the updated roles
        await this.userRepository.findOne({
          where: { userId },
          relations: ['roles', 'roles.permissions'],
        });

        // Invalidate user's permission cache to ensure fresh permissions are loaded
        // This is critical when a user's role changes (e.g., from learner to admin)
        // Without this, the cached permissions would still reflect the old role
        this.permissionCacheService.invalidateUserPermissions(userId);
        console.log(
          `✅ Invalidated permission cache for user ${userId} after role update`,
        );
      }
    }

    // Return updated data
    const updatedUserOrganization =
      await this.userOrganizationRepository.findOne({
        where: { userId, organizationId },
        relations: ['user', 'organization'],
      });

    if (!updatedUserOrganization) {
      throw new NotFoundException('Updated organization admin not found');
    }

    console.log('✅ Final updated user data:', {
      firstName: updatedUserOrganization.user.firstName,
      lastName: updatedUserOrganization.user.lastName,
      email: updatedUserOrganization.user.email,
      username: updatedUserOrganization.user.username,
    });

    return {
      user: updatedUserOrganization.user,
      userOrganization: updatedUserOrganization,
    };
  }

  async removeOrganizationAdmin(
    userId: string,
    organizationId: string,
  ): Promise<void> {
    const userOrganization = await this.userOrganizationRepository.findOne({
      where: { userId, organizationId },
    });

    if (!userOrganization) {
      throw new NotFoundException('Organization admin not found');
    }

    await this.userOrganizationRepository.remove(userOrganization);
  }

  /**
   * Get organization logos with SAS URLs
   * Generates fresh SAS URLs valid for 1 year
   */
  async getOrganizationLogosWithSasUrls(
    organizationId: string,
  ): Promise<{ logo?: string; logoWithName?: string }> {
    const logos = await this.organizationLogoRepository.find({
      where: {
        organizationId,
        isActive: true,
      },
    });

    this.logger.debug(
      `Found ${logos.length} logo(s) for organization ${organizationId}`,
    );

    const result: { logo?: string; logoWithName?: string } = {};

    for (const logo of logos) {
      try {
        // Generate SAS URL valid for 1 year (31536000 seconds)
        const sasUrl = await this.spacesService.getDownloadUrl(
          this.logosContainerName,
          logo.fileKey,
          31536000,
        );

        if (logo.logoType === LogoType.LOGO) {
          result.logo = sasUrl;
          this.logger.debug(
            `Generated SAS URL for logo (64x64) of organization ${organizationId}`,
          );
        } else if (logo.logoType === LogoType.LOGO_WITH_NAME) {
          result.logoWithName = sasUrl;
          this.logger.debug(
            `Generated SAS URL for logoWithName (256x60) of organization ${organizationId}`,
          );
        }
      } catch (error) {
        this.logger.error(
          `Failed to generate SAS URL for logo ${logo.logoId}:`,
          error,
        );
        // Continue with other logos even if one fails
      }
    }

    return result;
  }
}
