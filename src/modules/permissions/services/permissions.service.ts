import { Injectable, BadRequestException, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Permission } from '../entities/permission.entity';
import { CreatePermissionDto } from '../dto/create-permission.dto';
import { UpdatePermissionDto } from '../dto/update-permission.dto';
import { AvailablePermissionsResponseDto, PermissionStructureDto } from '../dto/permission-structure.dto';

@Injectable()
export class PermissionsService {
    constructor(
        @InjectRepository(Permission)
        private permissionRepo: Repository<Permission>,
    ) { }

    async create(dto: CreatePermissionDto) {
        // Basic validation
        if (!dto.name || dto.name.trim() === '') {
            throw new BadRequestException('Permission name is required');
        }

        const permission = this.permissionRepo.create(dto);
        return this.permissionRepo.save(permission);
    }

    async findAll() {
        const permissions = await this.permissionRepo.find({
            order: { module: 'ASC', function: 'ASC', action: 'ASC' }
        });
        
        return permissions;
    }

    async findOne(id: string) {
        const permission = await this.permissionRepo.findOne({ where: { id } });
        if (!permission) {
            throw new NotFoundException(`Permission with ID ${id} not found`);
        }
        return permission;
    }

    async update(id: string, dto: UpdatePermissionDto) {
        const permission = await this.findOne(id);

        if (!permission) {
            throw new NotFoundException(`Permission with ID ${id} not found`);
        }

        Object.assign(permission, dto);
        return this.permissionRepo.save(permission);
    }

    async remove(id: string) {
        return this.permissionRepo.delete(id);
    }

    async getPermissionStructure(): Promise<AvailablePermissionsResponseDto> {
        // Get all permissions from database
        const permissions = await this.permissionRepo.find({
            where: { isActive: true },
            order: { module: 'ASC', function: 'ASC', action: 'ASC' }
        });

        // Group permissions by module and function
        const moduleMap = new Map<string, Set<string>>();
        const actionSet = new Set<string>();

        permissions.forEach(permission => {
            // Add module and function
            if (!moduleMap.has(permission.module)) {
                moduleMap.set(permission.module, new Set());
            }
            moduleMap.get(permission.module)!.add(permission.function);
            
            // Add action
            actionSet.add(permission.action);
        });

        // Convert to the required format
        const modules: PermissionStructureDto[] = [];
        moduleMap.forEach((functions, module) => {
            modules.push({
                module,
                functions: Array.from(functions).sort(),
                actions: Array.from(actionSet).sort()
            });
        });

        return { modules };
    }
}
