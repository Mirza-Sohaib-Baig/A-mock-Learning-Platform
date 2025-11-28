import { SetMetadata } from '@nestjs/common';
import { NO_TIMEZONE_CONVERSION } from '../interceptors/timezone.interceptor';

/**
 * Decorator to opt-out of automatic timezone conversion for a specific endpoint
 * Use this when you need to return UTC dates or handle timezone conversion manually
 */
export const NoTimezoneConversion = () =>
  SetMetadata(NO_TIMEZONE_CONVERSION, true);
