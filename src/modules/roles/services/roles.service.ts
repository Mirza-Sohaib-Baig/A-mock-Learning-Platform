import { Injectable, BadRequestException, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, In } from 'typeorm';
import { Role } from '../entities/role.entity';
import { CreateRoleDto } from '../dto/create-role.dto';
import { UpdateRoleDto } from '../dto/update-role.dto';
import { Permission } from 'src/modules/permissions/entities/permission.entity';

@Injectable()
export class RolesService {
    constructor(
        @InjectRepository(Role)
        private roleRepo: Repository<Role>,

        @InjectRepository(Permission)
        private permissionRepo: Repository<Permission>
    ) { }

    async create(dto: CreateRoleDto) {
        // Check for empty or missing role name
        if (!dto.name || !dto.name.trim()) {
            throw new BadRequestException('Role name is required');
        }
        if (!dto.permissionIds || !dto.permissionIds.length) {
            throw new BadRequestException('At least one permission is required for the role');
        }

        // Check for duplicate role name
        const existing = await this.roleRepo.findOne({ where: { name: dto.name } });
        if (existing) {
            throw new BadRequestException(`Role with name "${dto.name}" already exists`);
        }

        const role = this.roleRepo.create({ name: dto.name });

        // Validate and attach permissions if provided
        if (dto.permissionIds?.length) {
            const permissions = await this.permissionRepo.findBy({ id: In(dto.permissionIds) });

            if (permissions.length !== dto.permissionIds.length) {
                throw new BadRequestException('One or more permission IDs are invalid');
            }

            role.permissions = permissions;
        }

        return this.roleRepo.save(role);
    }

    findAll() {
        return this.roleRepo.find();
    }

    async findOne(id: string) {
        const role = await this.roleRepo.findOne({ where: { id } });
        if (!role) {
            throw new NotFoundException(`Role with ID ${id} not found`);
        }
        return role;
    }

    async update(id: string, dto: UpdateRoleDto) {
        const role = await this.roleRepo.findOne({ where: { id } });
        if (!role) {
            throw new NotFoundException(`Role with ID ${id} not found`);
        }

        if (dto.name) {
            if (!dto.name.trim()) {
                throw new BadRequestException('Role name cannot be empty');
            }

            const duplicate = await this.roleRepo.findOne({ where: { name: dto.name } });
            if (duplicate && duplicate.id !== id) {
                throw new BadRequestException(`Another role with name "${dto.name}" already exists`);
            }

            role.name = dto.name;
        }

        if (dto.permissionIds?.length) {
            const permissions = await this.permissionRepo.findBy({ id: In(dto.permissionIds) });

            if (permissions.length !== dto.permissionIds.length) {
                throw new BadRequestException('One or more permission IDs are invalid');
            }

            role.permissions = permissions;
        }

        return this.roleRepo.save(role);
    }

    async remove(id: string) {
        const role = await this.roleRepo.findOne({ where: { id } });
        if (!role) {
            throw new NotFoundException(`Role with ID ${id} not found`);
        }
        return this.roleRepo.delete(id);
    }

}
