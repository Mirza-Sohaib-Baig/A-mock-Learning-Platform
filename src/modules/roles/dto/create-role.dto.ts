import { IsString, IsNotEmpty, IsOptional, IsObject, IsArray, IsUUID } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class FunctionPermissionDto {
    @ApiProperty({ example: true })
    Create: boolean;

    @ApiProperty({ example: true })
    View: boolean;

    @ApiProperty({ example: false })
    Edit: boolean;
}

export class ModulePermissionDto {
    @ApiProperty({ example: { Create: true, View: true, Edit: false } })
    Account?: FunctionPermissionDto;

    @ApiProperty({ example: { Create: true, View: true, Edit: true } })
    Roles?: FunctionPermissionDto;

    @ApiProperty({ example: { Create: false, View: true, Edit: true } })
    Profile?: FunctionPermissionDto;

    @ApiProperty({ example: { Create: false, View: true, Edit: false } })
    Courses?: FunctionPermissionDto;

    @ApiProperty({ example: { Create: true, View: true, Edit: true } })
    Content?: FunctionPermissionDto;

    @ApiProperty({ example: { Create: true, View: true, Edit: false } })
    Resources?: FunctionPermissionDto;

    @ApiProperty({ example: { Create: true, View: true, Edit: true } })
    Assessment?: FunctionPermissionDto;

    @ApiProperty({ example: { Create: false, View: true, Edit: false } })
    Grading?: FunctionPermissionDto;

    @ApiProperty({ example: { Create: false, View: true, Edit: false } })
    Pricing?: FunctionPermissionDto;

    @ApiProperty({ example: { Create: true, View: true, Edit: true } })
    Quizzes?: FunctionPermissionDto;

    @ApiProperty({ example: { Create: true, View: true, Edit: false } })
    Assignments?: FunctionPermissionDto;

    @ApiProperty({ example: { Create: false, View: true, Edit: false } })
    Practicum?: FunctionPermissionDto;
}

export class CreateRoleDto {
    @ApiProperty({ example: 'Admin', description: 'Name of the role' })
    @IsString()
    @IsNotEmpty()
    name: string;

    @ApiProperty({
        example: ['uuid-1', 'uuid-2', 'uuid-3'],
        description: 'Array of permission IDs to assign to the role'
    })
    @IsArray()
    @IsUUID('4', { each: true })
    @IsOptional()
    permissionIds?: string[];

    @ApiProperty({
        example: {
            User: {
                Account: { Create: true, View: true, Edit: true },
                Roles: { Create: true, View: true, Edit: true },
                Profile: { Create: false, View: true, Edit: true },
                Courses: { Create: false, View: true, Edit: false }
            },
            Course: {
                Content: { Create: true, View: true, Edit: true },
                Resources: { Create: true, View: true, Edit: false }
            }
        },
        description: 'Module-based permissions structure'
    })
    @IsObject()
    @IsOptional()
    permissions?: {
        User?: ModulePermissionDto;
        Course?: ModulePermissionDto;
        Assessment?: ModulePermissionDto;
        [key: string]: ModulePermissionDto | undefined;
    };
}
