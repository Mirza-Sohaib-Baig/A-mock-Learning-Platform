import { IsString, IsOptional, IsArray, IsUUID, MinLength, MaxLength } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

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
        description: 'Array of permission IDs',
        example: ['uuid1', 'uuid2'],
        required: false,
    })
    @IsArray()
    @IsOptional()
    @IsUUID('4', { each: true })
    permissionIds?: string[];
}
