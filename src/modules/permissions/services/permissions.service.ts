import { Injectable, BadRequestException, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Permission } from '../entities/permission.entity';
import { CreatePermissionDto } from '../dto/create-permission.dto';
import { UpdatePermissionDto } from '../dto/update-permission.dto';

 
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

    findAll() {
        return this.permissionRepo.find();
    }

    findOne(id: number) {
        return this.permissionRepo.findOne({ where: { id } });
    }

    async update(id: number, dto: UpdatePermissionDto) {
        const permission = await this.findOne(id);

        if (!permission) {
            throw new NotFoundException(`Permission with ID ${id} not found`);
        }

        Object.assign(permission, dto);
        return this.permissionRepo.save(permission);
    }

    remove(id: number) {
        return this.permissionRepo.delete(id);
    }
}
