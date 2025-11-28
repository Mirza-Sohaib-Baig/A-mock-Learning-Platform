import { IsEnum, IsOptional } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class ToggleThemeDto {
  @ApiProperty({
    description: 'Theme preference',
    enum: ['dark', 'light'],
    example: 'dark',
    required: false,
  })
  @IsOptional()
  @IsEnum(['dark', 'light'], {
    message: 'Theme must be either "dark" or "light"',
  })
  theme?: 'dark' | 'light';
}

export class ThemeResponseDto {
  @ApiProperty({
    description: 'Current theme setting',
    enum: ['dark', 'light'],
    example: 'dark',
  })
  theme: 'dark' | 'light';

  @ApiProperty({
    description: 'Success message',
    example: 'Theme updated successfully',
  })
  message: string;
}
