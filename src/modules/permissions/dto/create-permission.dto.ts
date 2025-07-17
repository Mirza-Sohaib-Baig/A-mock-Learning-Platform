import { IsNotEmpty, IsString } from 'class-validator';

export class CreatePermissionDto {
    @IsNotEmpty({ message: 'Permission name is required' })
    @IsString({ message: 'Permission name must be a string' })
    name: string;
}
