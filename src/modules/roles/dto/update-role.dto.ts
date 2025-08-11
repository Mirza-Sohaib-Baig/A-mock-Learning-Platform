import { IsString, IsOptional, IsArray, IsUUID, MinLength, MaxLength, IsObject, IsBoolean } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class FunctionPermissionDto {
    @ApiProperty({ example: true })
    Create: boolean;

    @ApiProperty({ example: true })
    View: boolean;

    @ApiProperty({ example: false })
    Edit: boolean;
}

export class UpdateRoleDto {
    @ApiProperty({
        description: 'Role name',
        example: 'Manager',
        required: false,
    })
    @IsString()
    @IsOptional()
    @MinLength(2)
    @MaxLength(100)
    name?: string;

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
