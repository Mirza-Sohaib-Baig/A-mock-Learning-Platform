import { ApiProperty } from '@nestjs/swagger';
import { IsArray, IsString, IsOptional, ValidateIf } from 'class-validator';

export class ExportUsersCsvDto {
    @ApiProperty({
        description: 'Array of user IDs to export, or omit to export all users',
        example: ['user-id-1', 'user-id-2'],
        required: false,
        type: [String]
    })
    @IsOptional()
    @IsArray()
    @IsString({ each: true })
    @ValidateIf((o) => o.userIds !== undefined)
    userIds?: string[];

    @ApiProperty({
        description: 'Use "all" to export all users (alternative to userIds array)',
        example: 'all',
        required: false,
        type: String
    })
    @IsOptional()
    @IsString()
    @ValidateIf((o) => o.userIds === undefined)
    all?: string;
} 