import { IsString, IsOptional, IsEnum, IsDateString, IsUrl, IsInt, Min } from 'class-validator';
import { CertificateStatus } from '../entities/certificate.entity';

export class CreateCertificateDto {
  @IsString()
  title: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsString()
  issuer?: string;

  @IsOptional()
  @IsUrl()
  issuerLogoUrl?: string;

  @IsOptional()
  @IsEnum(CertificateStatus)
  status?: CertificateStatus;

  @IsOptional()
  @IsDateString()
  issueDate?: string;

  @IsOptional()
  @IsDateString()
  expiryDate?: string;

  @IsOptional()
  @IsUrl()
  certificateUrl?: string;

  @IsOptional()
  @IsString()
  verificationCode?: string;

  @IsOptional()
  @IsString()
  metadata?: string; // JSON string for additional data

  @IsOptional()
  @IsInt()
  @Min(1)
  sortOrder?: number;
}

export class UpdateCertificateDto {
  @IsOptional()
  @IsString()
  title?: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsString()
  issuer?: string;

  @IsOptional()
  @IsUrl()
  issuerLogoUrl?: string;

  @IsOptional()
  @IsEnum(CertificateStatus)
  status?: CertificateStatus;

  @IsOptional()
  @IsDateString()
  issueDate?: string;

  @IsOptional()
  @IsDateString()
  expiryDate?: string;

  @IsOptional()
  @IsUrl()
  certificateUrl?: string;

  @IsOptional()
  @IsString()
  verificationCode?: string;

  @IsOptional()
  @IsString()
  metadata?: string;

  @IsOptional()
  @IsInt()
  @Min(1)
  sortOrder?: number;
}

export class CertificateResponseDto {
  id: string;
  title: string;
  description?: string;
  issuer?: string;
  issuerLogoUrl?: string;
  status: CertificateStatus;
  issueDate?: Date;
  expiryDate?: Date;
  certificateUrl?: string;
  verificationCode?: string;
  metadata?: string;
  sortOrder: number;
  createdAt: Date;
  updatedAt: Date;
} 