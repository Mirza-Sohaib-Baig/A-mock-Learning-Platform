import { SetMetadata } from '@nestjs/common';

export const SUPERADMIN_KEY = 'superadmin';
export const Superadmin = () => SetMetadata(SUPERADMIN_KEY, true);
