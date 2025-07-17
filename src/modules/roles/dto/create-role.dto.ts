import { IsNotEmpty, IsString, IsOptional, IsArray, ArrayNotEmpty, IsNumber } from 'class-validator';

export class CreateRoleDto {
    @IsNotEmpty({ message: 'Role name is required' })
    @IsString({ message: 'Role name must be a string' })
    name: string;

    @IsOptional()
    @IsArray({ message: 'Permissions must be an array of IDs' })
    @ArrayNotEmpty({ message: 'Permission IDs cannot be an empty array' })
    permissionIds?: number[];
}
