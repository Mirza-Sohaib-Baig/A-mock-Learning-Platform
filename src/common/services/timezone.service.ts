import { Injectable } from '@nestjs/common';
import {
  convertToUserTimezone,
  getUserTimezone,
  isValidTimezone,
  convertDatesToUserTimezone,
} from '../utils/timezone.util';
import { UserProfile } from '../../modules/users/entities/user-profile.entity';

@Injectable()
export class TimezoneService {
  /**
   * Convert a UTC date to user's timezone
   */
  convertToUserTimezone(
    utcDate: Date | string | null | undefined,
    userTimezone: string = 'UTC',
    format: 'iso' | 'datetime' | 'date' | 'time' = 'iso',
  ): string | null {
    return convertToUserTimezone(utcDate, userTimezone, format);
  }

  /**
   * Get user's timezone from profile with fallback to UTC
   */
  getUserTimezone(
    userProfile?: UserProfile | { timezone?: string | null } | null,
  ): string {
    return getUserTimezone(userProfile ?? undefined);
  }

  /**
   * Validate if a timezone string is valid
   */
  isValidTimezone(timezone: string): boolean {
    return isValidTimezone(timezone);
  }

  /**
   * Convert multiple date fields in an object to user timezone
   */
  convertDatesToUserTimezone<T extends Record<string, any>>(
    data: T,
    userTimezone: string,
    dateFields: (keyof T)[],
  ): T {
    return convertDatesToUserTimezone(data, userTimezone, dateFields);
  }
}
