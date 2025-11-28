import { ApiProperty } from '@nestjs/swagger';

// Custom validator for profile image file types
export const ProfileImageFileFilter = (
  req: any,
  file: Express.Multer.File,
  callback: any,
) => {
  // Allowed file types for profile images
  const allowedMimeTypes = [
    'image/jpeg',
    'image/jpg',
    'image/png',
    'image/webp',
    'image/gif',
  ];

  const allowedExtensions = ['.jpg', '.jpeg', '.png', '.webp', '.gif'];

  // Check MIME type
  if (allowedMimeTypes.includes(file.mimetype)) {
    callback(null, true);
    return;
  }

  // Check file extension as fallback
  const fileExtension = file.originalname
    .toLowerCase()
    .substring(file.originalname.lastIndexOf('.'));
  if (allowedExtensions.includes(fileExtension)) {
    callback(null, true);
    return;
  }

  callback(
    new Error(
      'Invalid file type. Only JPG, JPEG, PNG, WebP, and GIF images are allowed.',
    ),
    false,
  );
};

// Custom validator for banner image file types (same as profile for now)
export const BannerImageFileFilter = ProfileImageFileFilter;

export class ProfileImageResponseDto {
  @ApiProperty({ description: 'Profile image file path' })
  imageUrl: string;

  @ApiProperty({ description: 'File name' })
  fileName: string;

  @ApiProperty({ description: 'Original file name' })
  originalName: string;

  @ApiProperty({ description: 'File size in bytes' })
  fileSize: number;

  @ApiProperty({ description: 'File MIME type' })
  mimeType: string;

  @ApiProperty({
    description: 'Image dimensions',
    example: { width: 400, height: 400 },
  })
  dimensions: {
    width: number;
    height: number;
  };

  @ApiProperty({ description: 'Upload timestamp' })
  uploadedAt: Date;

  @ApiProperty({ description: 'Display URL for the image' })
  displayUrl: string;
}

export class BannerImageResponseDto {
  @ApiProperty({ description: 'Banner image file path' })
  bannerUrl: string;

  @ApiProperty({ description: 'File name' })
  fileName: string;

  @ApiProperty({ description: 'Original file name' })
  originalName: string;

  @ApiProperty({ description: 'File size in bytes' })
  fileSize: number;

  @ApiProperty({ description: 'File MIME type' })
  mimeType: string;

  @ApiProperty({
    description: 'Image dimensions',
    example: { width: 1200, height: 300 },
  })
  dimensions: {
    width: number;
    height: number;
  };

  @ApiProperty({ description: 'Upload timestamp' })
  uploadedAt: Date;

  @ApiProperty({ description: 'Display URL for the image' })
  displayUrl: string;
}

export class UserImagesResponseDto {
  @ApiProperty({ description: 'Profile image information', required: false })
  profileImage?: ProfileImageResponseDto;

  @ApiProperty({ description: 'Banner image information', required: false })
  bannerImage?: BannerImageResponseDto;
}
