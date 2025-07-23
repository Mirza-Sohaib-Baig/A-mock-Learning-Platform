import { ApiProperty } from '@nestjs/swagger';
import { FunctionPermissionDto, ModulePermissionDto } from './create-role.dto';

export class RoleResponseDto {
    @ApiProperty({ example: 'uuid-string' })
    id: string;

    @ApiProperty({ example: 'Admin' })
    name: string;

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
                Enrollment: { Create: true, View: true, Edit: false }
            }
        },
        description: 'Module-based permissions structure'
    })
    permissions: {
        User?: ModulePermissionDto;
        Course?: ModulePermissionDto;
        [key: string]: ModulePermissionDto | undefined;
    };

    @ApiProperty({ example: '2024-01-01T00:00:00.000Z' })
    createdAt: Date;

    @ApiProperty({ example: '2024-01-01T00:00:00.000Z' })
    updatedAt: Date;
} 