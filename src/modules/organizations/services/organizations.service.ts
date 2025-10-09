import { Injectable, NotFoundException, ConflictException, BadRequestException, InternalServerErrorException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Organization } from '../entities/organization.entity';
import { UserOrganization } from '../entities/user-organization.entity';
import { User } from '../../users/entities/user.entity';
import { CreateOrganizationDto } from '../dto/create-organization.dto';
import { UpdateOrganizationDto } from '../dto/update-organization.dto';
import { CreateOrganizationAdminDto } from '../dto/create-organization-admin.dto';
import { OrganizationAdminResponseDto, OrganizationAdminsListResponseDto } from '../dto/organization-admin-response.dto';
import * as bcrypt from 'bcrypt';

@Injectable()
export class OrganizationsService {
  constructor(
    @InjectRepository(Organization)
    private organizationRepository: Repository<Organization>,
    @InjectRepository(UserOrganization)
    private userOrganizationRepository: Repository<UserOrganization>,
    @InjectRepository(User)
    private userRepository: Repository<User>,
  ) {}

  async create(createOrganizationDto: CreateOrganizationDto): Promise<Organization> {
    try {
      const organization = this.organizationRepository.create({
        ...createOrganizationDto,
        status: 'active',
      });
      return await this.organizationRepository.save(organization);
    } catch (error) {
      if (error.code === '23505') { // Unique constraint violation
        throw new ConflictException('Organization with this name already exists');
      }
      throw error;
    }
  }

  async findAll(page: number = 1, limit: number = 10, search?: string): Promise<{
    organizations: Organization[];
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  }> {
    const queryBuilder = this.organizationRepository.createQueryBuilder('organization');

    if (search) {
      queryBuilder.where(
        'organization.name ILIKE :search OR organization.email ILIKE :search',
        { search: `%${search}%` }
      );
    }

    const [organizations, total] = await queryBuilder
      .orderBy('organization.createdAt', 'DESC')
      .skip((page - 1) * limit)
      .take(limit)
      .getManyAndCount();

    return {
      organizations,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  async findOne(id: string): Promise<Organization> {
    const organization = await this.organizationRepository.findOne({
      where: { organizationId: id },
      relations: ['userOrganizations', 'userOrganizations.user'],
    });

    if (!organization) {
      throw new NotFoundException('Organization not found');
    }

    return organization;
  }

  async update(id: string, updateOrganizationDto: UpdateOrganizationDto): Promise<Organization> {
    const organization = await this.findOne(id);
    
    Object.assign(organization, updateOrganizationDto);
    return await this.organizationRepository.save(organization);
  }

  async remove(id: string): Promise<void> {
    const organization = await this.findOne(id);
    await this.organizationRepository.remove(organization);
  }

  async createOrganizationAdmin(createAdminDto: CreateOrganizationAdminDto): Promise<{
    user: User;
    userOrganization: UserOrganization;
    password: string;
  }> {
    // Check if organization exists
    const organization = await this.findOne(createAdminDto.organizationId);

    // Check if user already exists
    const existingUser = await this.userRepository.findOne({
      where: [
        { email: createAdminDto.email },
        { username: createAdminDto.username }
      ]
    });

    if (existingUser) {
      throw new ConflictException('User with this email or username already exists');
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

    // Create user-organization relationship
    const userOrganization = this.userOrganizationRepository.create({
      userId: savedUser.userId,
      organizationId: createAdminDto.organizationId,
      isAdmin: createAdminDto.isAdmin ?? true,
      role: createAdminDto.role ?? 'admin',
      status: 'active',
    });

    const savedUserOrganization = await this.userOrganizationRepository.save(userOrganization);

    return {
      user: savedUser,
      userOrganization: savedUserOrganization,
      password: createAdminDto.password,
    };
  }

  async getOrganizationAdmins(
    page: number = 1,
    limit: number = 10,
    search?: string,
    organizationId?: string
  ): Promise<OrganizationAdminsListResponseDto> {
    try {
      const queryBuilder = this.userOrganizationRepository
        .createQueryBuilder('userOrg')
        .leftJoinAndSelect('userOrg.user', 'user')
        .leftJoinAndSelect('userOrg.organization', 'organization')
        .where('userOrg.isAdmin = :isAdmin', { isAdmin: true });

    if (organizationId) {
      queryBuilder.andWhere('userOrg.organizationId = :organizationId', { organizationId });
    }

    if (search) {
      queryBuilder.andWhere(
        '(user.firstName ILIKE :search OR user.lastName ILIKE :search OR user.email ILIKE :search OR organization.name ILIKE :search)',
        { search: `%${search}%` }
      );
    }

    const [userOrganizations, total] = await queryBuilder
      .orderBy('userOrg.userOrgId', 'DESC')
      .skip((page - 1) * limit)
      .take(limit)
      .getManyAndCount();

    const admins: OrganizationAdminResponseDto[] = userOrganizations.map(userOrg => ({
      userId: userOrg.user?.userId || '',
      firstName: userOrg.user?.firstName || '',
      lastName: userOrg.user?.lastName || '',
      email: userOrg.user?.email || '',
      username: userOrg.user?.username || '',
      organizationId: userOrg.organization?.organizationId || '',
      organizationName: userOrg.organization?.name || '',
      role: userOrg.role,
      isAdmin: userOrg.isAdmin,
      status: userOrg.status,
      createdAt: userOrg.createdAt,
      updatedAt: userOrg.updatedAt,
    }));

      return {
        admins,
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      };
    } catch (error) {
      console.error('Error in getOrganizationAdmins:', error);
      throw new InternalServerErrorException('Failed to retrieve organization admins');
    }
  }

  async getOrganizationById(id: string): Promise<Organization> {
    return this.findOne(id);
  }

  async updateOrganizationAdmin(
    userId: string,
    organizationId: string,
    updateData: Partial<UserOrganization>
  ): Promise<UserOrganization> {
    const userOrganization = await this.userOrganizationRepository.findOne({
      where: { userId, organizationId },
      relations: ['user', 'organization'],
    });

    if (!userOrganization) {
      throw new NotFoundException('Organization admin not found');
    }

    Object.assign(userOrganization, updateData);
    return await this.userOrganizationRepository.save(userOrganization);
  }

  async removeOrganizationAdmin(userId: string, organizationId: string): Promise<void> {
    const userOrganization = await this.userOrganizationRepository.findOne({
      where: { userId, organizationId },
    });

    if (!userOrganization) {
      throw new NotFoundException('Organization admin not found');
    }

    await this.userOrganizationRepository.remove(userOrganization);
  }
}

