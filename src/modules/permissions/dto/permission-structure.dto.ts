import { ApiProperty } from '@nestjs/swagger';

export class PermissionStructureDto {
    @ApiProperty({ example: 'User' })
    module: string;

    @ApiProperty({ example: ['Account', 'Roles', 'Profile', 'Courses'] })
    functions: string[];

    @ApiProperty({ example: ['Create', 'View', 'Edit'] })
    actions: string[];
}

export class AvailablePermissionsResponseDto {
    @ApiProperty({
        example: [
            {
                module: 'User',
                functions: ['Account', 'Roles', 'Profile', 'Courses'],
                actions: ['Create', 'View', 'Edit']
            },
            {
                module: 'Course',
                functions: ['Content', 'Enrollment', 'Assessment'],
                actions: ['Create', 'View', 'Edit']
            }
        ]
    })
    modules: PermissionStructureDto[];
} 