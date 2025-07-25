import { IsString, IsNotEmpty, IsOptional, IsObject, IsArray, IsUUID, IsBoolean, MinLength, MaxLength } from 'class-validator';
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
    @ApiProperty({
        description: 'Role name',
        example: 'Manager',
    })
    @IsString()
    @IsNotEmpty()
    @MinLength(2)
    @MaxLength(100)
    name: string;

    @ApiProperty({
        description: 'Role description',
        example: 'Manager role with full access to user management',
        required: false,
    })
    @IsString()
    @IsOptional()
    @MaxLength(500)
    description?: string;

    @ApiProperty({
        description: 'Role status (true = active, false = inactive)',
        example: true,
        required: false,
    })
    @IsBoolean()
    @IsOptional()
    status?: boolean;

    @ApiProperty({
        description: 'Array of permission IDs',
        example: ['uuid1', 'uuid2'],
        required: false,
    })
    @IsArray()
    @IsOptional()
    @IsUUID('4', { each: true })
    permissionIds?: string[];

    @ApiProperty({
        description: 'Module-based permissions object',
        example: {
            User: {
                Account: { Create: true, View: true, Edit: false },
                Roles: { Create: false, View: true, Edit: false },
            },
        },
        required: false,
    })
    @IsObject()
    @IsOptional()
    permissions?: {
        User?: {
            Account?: { Create?: boolean; View?: boolean; Edit?: boolean };
            Roles?: { Create?: boolean; View?: boolean; Edit?: boolean };
            Profile?: { Create?: boolean; View?: boolean; Edit?: boolean };
            Courses?: { Create?: boolean; View?: boolean; Edit?: boolean };
        };
        Course?: {
            Content?: { Create?: boolean; View?: boolean; Edit?: boolean };
            Resources?: { Create?: boolean; View?: boolean; Edit?: boolean };
            Assessment?: { Create?: boolean; View?: boolean; Edit?: boolean };
            Grading?: { Create?: boolean; View?: boolean; Edit?: boolean };
            Pricing?: { Create?: boolean; View?: boolean; Edit?: boolean };
        };
        Assessment?: {
            Quizzes?: { Create?: boolean; View?: boolean; Edit?: boolean };
            Assignments?: { Create?: boolean; View?: boolean; Edit?: boolean };
            Practicum?: { Create?: boolean; View?: boolean; Edit?: boolean };
        };
    };
}
