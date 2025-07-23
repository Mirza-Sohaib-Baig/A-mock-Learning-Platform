import { Injectable, BadRequestException, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, In } from 'typeorm';
import { Role } from '../entities/role.entity';
import { CreateRoleDto } from '../dto/create-role.dto';
import { UpdateRoleDto } from '../dto/update-role.dto';
import { RoleResponseDto } from '../dto/role-response.dto';
import { Permission } from 'src/modules/permissions/entities/permission.entity';

@Injectable()
export class RolesService {
    constructor(
        @InjectRepository(Role)
        private roleRepo: Repository<Role>,

        @InjectRepository(Permission)
        private permissionRepo: Repository<Permission>
    ) { }

    async create(dto: CreateRoleDto): Promise<any> {
        // Check for empty or missing role name
        if (!dto.name || !dto.name.trim()) {
            throw new BadRequestException('Role name is required');
        }

        // Check for duplicate role name
        const existing = await this.roleRepo.findOne({ where: { name: dto.name } });
        if (existing) {
            throw new BadRequestException(`Role with name "${dto.name}" already exists`);
        }

        const role = this.roleRepo.create({ name: dto.name });

        // Handle permissions - support both permissionIds and module-based permissions
        if (dto.permissionIds && dto.permissionIds.length > 0) {
            // Handle permissionIds format (array of UUIDs)
            const permissions = await this.permissionRepo.findBy({ id: In(dto.permissionIds) });
            
            if (permissions.length !== dto.permissionIds.length) {
                throw new BadRequestException('One or more permission IDs are invalid');
            }
            
            role.permissions = permissions;
        } else if (dto.permissions) {
            // Handle module-based permissions format
            const permissions = await this.processModulePermissions(dto.permissions);
            role.permissions = permissions;
        }

        const savedRole = await this.roleRepo.save(role);
        return this.formatRoleResponse(savedRole);
    }

    async findAll(): Promise<any> {
        const roles = await this.roleRepo.find({ 
            relations: ['permissions'],
            order: { name: 'ASC' }
        });
        return roles.map(role => this.formatRoleResponse(role));
    }

    async findOne(id: string): Promise<any> {
        const role = await this.roleRepo.findOne({ 
            where: { id },
            relations: ['permissions']
        });
        if (!role) {
            throw new NotFoundException(`Role with ID ${id} not found`);
        }
        return this.formatRoleResponse(role);
    }

    async update(id: string, dto: UpdateRoleDto): Promise<any> {
        const role = await this.roleRepo.findOne({ 
            where: { id },
            relations: ['permissions']
        });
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

        // Handle permissions - support both permissionIds and module-based permissions
        if (dto.permissionIds && dto.permissionIds.length > 0) {
            // Handle permissionIds format (array of UUIDs)
            const permissions = await this.permissionRepo.findBy({ id: In(dto.permissionIds) });
            
            if (permissions.length !== dto.permissionIds.length) {
                throw new BadRequestException('One or more permission IDs are invalid');
            }
            
            role.permissions = permissions;
        } else if (dto.permissions) {
            // Handle module-based permissions format
            const permissions = await this.processModulePermissions(dto.permissions);
            role.permissions = permissions;
        }

        const savedRole = await this.roleRepo.save(role);
        return this.formatRoleResponse(savedRole);
    }

    async remove(id: string): Promise<void> {
        const role = await this.roleRepo.findOne({ where: { id } });
        if (!role) {
            throw new NotFoundException(`Role with ID ${id} not found`);
        }
        await this.roleRepo.delete(id);
    }

    private async processModulePermissions(modulePermissions: any): Promise<Permission[]> {
        const permissions: Permission[] = [];

        for (const [moduleName, moduleData] of Object.entries(modulePermissions)) {
            for (const [functionName, functionData] of Object.entries(moduleData as any)) {
                for (const [action, isEnabled] of Object.entries(functionData as any)) {
                    if (isEnabled) {
                        // Create or find permission
                        const permissionName = `${moduleName}.${functionName}.${action}`;
                        let permission = await this.permissionRepo.findOne({ 
                            where: { name: permissionName }
                        });

                        if (!permission) {
                            permission = this.permissionRepo.create({
                                name: permissionName,
                                module: moduleName,
                                function: functionName,
                                action: action,
                                isActive: true
                            });
                            await this.permissionRepo.save(permission);
                        }

                        permissions.push(permission);
                    }
                }
            }
        }

        return permissions;
    }

    private formatRoleResponse(role: Role): RoleResponseDto {
        const permissions = this.groupPermissionsByModule(role.permissions || []);
        
        return {
            id: role.id,
            name: role.name,
            permissions,
            createdAt: role.createdAt || new Date(),
            updatedAt: role.updatedAt || new Date()
        };
    }

    private groupPermissionsByModule(permissions: Permission[]): any {
        const grouped: any = {};

        // Initialize all modules with default false values
        const defaultModules = {
            User: ['Account', 'Roles', 'Profile', 'Courses'],
            Course: ['Content', 'Resources', 'Assessment', 'Grading', 'Pricing'],
            Assessment: ['Quizzes', 'Assignments', 'Practicum']
        };

        // Initialize structure with all false values
        Object.entries(defaultModules).forEach(([moduleName, functions]) => {
            grouped[moduleName] = {};
            functions.forEach(funcName => {
                grouped[moduleName][funcName] = {
                    Create: false,
                    View: false,
                    Edit: false
                };
            });
        });

        // Set true values based on actual permissions
        permissions.forEach(permission => {
            if (grouped[permission.module] && grouped[permission.module][permission.function]) {
                grouped[permission.module][permission.function][permission.action] = true;
            }
        });

        return grouped;
    }
}
