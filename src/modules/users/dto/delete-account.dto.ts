import { IsOptional, IsString, IsNotEmpty } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class DeleteAccountDto {
    @ApiProperty({
        description: 'Confirmation string to verify user intent to delete account',
        example: 'DELETE',
        required: false
    })
    @IsOptional()
    @IsString()
    @IsNotEmpty()
    confirmation?: string;
} 