import {
  Injectable,
  ConflictException,
  NotFoundException,
  InternalServerErrorException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, In } from 'typeorm';
import { User } from '../entities/user.entity';
import { CreateUserDto } from '../dto/create-user.dto';
import { UpdateUserDto } from '../dto/update-user.dto';
import { Role } from '../../roles/entities/role.entity';
import { ILike } from 'typeorm';

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    @InjectRepository(Role)
    private readonly roleRepo: Repository<Role>,
  ) { }

  async create(createUserDto: CreateUserDto): Promise<User> {
    try {
      await this.checkUniqueConstraints(createUserDto);

      const { roleIds, ...userData } = createUserDto;
      const user = this.userRepository.create(userData);

      if (roleIds?.length) {
        user.roles = await this.roleRepo.findBy({ id: In(roleIds) });
      }

      return await this.userRepository.save(user);
    } catch (error) {
      if (error instanceof ConflictException) {
        throw error;
      }
      throw new InternalServerErrorException('Failed to create user');
    }
  }

  async findAll(params: {
    page: number;
    limit: number;
    search?: string;
    role?: string;
    domain?: string;
  }): Promise<{
    items: User[];
    total: number;
  }> {
    const { page, limit, search, role, domain } = params;

    const queryBuilder = this.userRepository
      .createQueryBuilder('user')
      .leftJoinAndSelect('user.roles', 'roles');

    if (search) {
      queryBuilder.andWhere(
        '(user.firstName ILIKE :search OR user.lastName ILIKE :search OR user.email ILIKE :search)',
        { search: `%${search}%` },
      );
    }

    if (role && role !== 'all') {
      queryBuilder.andWhere('roles.name = :role', { role });
    }

    if (domain && domain !== 'all') {
      queryBuilder.andWhere("user.customFields ->> 'domain' = :domain", { domain });
    }

    queryBuilder.skip((page - 1) * limit).take(limit);

    const [items, total] = await queryBuilder.getManyAndCount();

    return { items, total };
  }

  async findOne(userId: string): Promise<User> {
    const user = await this.userRepository.findOne({
      where: { userId },
      relations: ['roles'],
    });
    if (!user) throw new NotFoundException('User not found');
    return user;
  }

  async findByEmail(email: string): Promise<User | null> {
    return this.userRepository.findOne({ where: { email }, relations: ['roles', 'roles.permissions'] });
  }

  async findByUsername(username: string): Promise<User | null> {
    return this.userRepository.findOne({ where: { username } });
  }

  async findByAuth0Id(auth0UserId: string): Promise<User | null> {
    return this.userRepository.findOne({ where: { auth0UserId } });
  }

  async update(userId: string, updateUserDto: UpdateUserDto): Promise<User> {
    try {
      const user = await this.findOne(userId);

      if (updateUserDto.email || updateUserDto.username) {
        await this.checkUniqueConstraints(updateUserDto, userId);
      }

      const { roleIds, ...updateData } = updateUserDto;
      Object.assign(user, updateData);

      if (roleIds?.length) {
        user.roles = await this.roleRepo.findBy({ id: In(roleIds) });
      }

      return await this.userRepository.save(user);
    } catch (error) {
      if (error instanceof ConflictException || error instanceof NotFoundException) {
        throw error;
      }
      throw new InternalServerErrorException('Failed to update user');
    }
  }

  async delete(userId: string): Promise<void> {
    const result = await this.userRepository.delete(userId);
    if (result.affected === 0) {
      throw new NotFoundException('User not found');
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
}
