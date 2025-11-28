import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
  Logger,
} from '@nestjs/common';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { Reflector } from '@nestjs/core';
import { TimezoneService } from '../services/timezone.service';
import { UserProfile } from '../../modules/users/entities/user-profile.entity';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

// Decorator to opt-out of timezone conversion for specific endpoints
export const NO_TIMEZONE_CONVERSION = 'noTimezoneConversion';

/**
 * Global interceptor that automatically converts UTC dates to user's timezone
 * in all API responses.
 */
@Injectable()
export class TimezoneInterceptor implements NestInterceptor {
  private readonly logger = new Logger(TimezoneInterceptor.name);
  // Cache for user timezones (per request)
  private static timezoneCache = new Map<string, string>();

  constructor(
    private readonly timezoneService: TimezoneService,
    @InjectRepository(UserProfile)
    private readonly userProfileRepository: Repository<UserProfile>,
    private readonly reflector: Reflector,
  ) {}

  /**
   * Clear timezone cache for a specific user (call this when timezone is updated)
   */
  static clearTimezoneCache(userId: string): void {
    TimezoneInterceptor.timezoneCache.delete(userId);
  }

  /**
   * Clear all timezone cache
   */
  static clearAllTimezoneCache(): void {
    TimezoneInterceptor.timezoneCache.clear();
  }

  async intercept(
    context: ExecutionContext,
    next: CallHandler,
  ): Promise<Observable<any>> {
    // Check if this endpoint should skip timezone conversion
    const skipConversion = this.reflector.getAllAndOverride<boolean>(
      NO_TIMEZONE_CONVERSION,
      [context.getHandler(), context.getClass()],
    );

    if (skipConversion) {
      return next.handle();
    }

    // Get user from request
    const request = context.switchToHttp().getRequest();
    const userId = request?.user?.userId;
    const url = request?.url;

    // Get user's timezone (with caching)
    let userTimezone = 'UTC';
    if (userId) {
      userTimezone = await this.getUserTimezone(userId);
      this.logger.debug(
        `Timezone interceptor: userId=${userId}, timezone=${userTimezone}, url=${url}`,
      );
    } else {
      this.logger.debug(
        `Timezone interceptor: No userId found, using UTC, url=${url}`,
      );
    }

    return next.handle().pipe(
      map((response) => {
        // Handle ResponseInterceptor wrapper structure: { code, status, message, data }
        if (response && typeof response === 'object' && 'data' in response) {
          // Response is wrapped by ResponseInterceptor
          const convertedData = this.convertDatesInObject(
            response.data,
            userTimezone,
          );
          this.logger.debug(
            `Timezone interceptor: Converted response data, timezone=${userTimezone}`,
          );
          return {
            ...response,
            data: convertedData,
            _timezone: userTimezone, // Metadata about timezone used
          };
        }

        // Handle direct responses (if ResponseInterceptor is disabled for this route)
        const converted = this.convertDatesInObject(response, userTimezone);

        // If response is an object, add timezone info
        if (
          converted &&
          typeof converted === 'object' &&
          !Array.isArray(converted)
        ) {
          return {
            ...converted,
            _timezone: userTimezone, // Metadata about timezone used
          };
        }

        return converted;
      }),
    );
  }

  /**
   * Get user's timezone with caching
   */
  private async getUserTimezone(userId: string): Promise<string> {
    // Check cache first
    if (TimezoneInterceptor.timezoneCache.has(userId)) {
      const cached = TimezoneInterceptor.timezoneCache.get(userId)!;
      this.logger.debug(
        `Timezone cache hit for userId=${userId}, timezone=${cached}`,
      );
      return cached;
    }

    try {
      const userProfile = await this.userProfileRepository.findOne({
        where: { user: { userId } },
      });

      if (!userProfile) {
        this.logger.warn(
          `UserProfile not found for userId=${userId}, defaulting to UTC`,
        );
        return 'UTC';
      }

      const timezone = this.timezoneService.getUserTimezone(userProfile);
      this.logger.debug(
        `Retrieved timezone for userId=${userId}: ${timezone} (profile timezone: ${userProfile.timezone})`,
      );

      // Cache it
      TimezoneInterceptor.timezoneCache.set(userId, timezone);

      // Clear cache after 1 minute (reduced from 5 minutes for faster updates)
      setTimeout(() => {
        TimezoneInterceptor.timezoneCache.delete(userId);
      }, 60 * 1000);

      return timezone;
    } catch (error) {
      // If lookup fails, default to UTC
      this.logger.error(
        `Error getting timezone for userId=${userId}: ${error.message}`,
        error.stack,
      );
      return 'UTC';
    }
  }

  /**
   * Recursively convert dates in an object/array to user's timezone
   */
  private convertDatesInObject(obj: any, userTimezone: string): any {
    if (obj === null || obj === undefined) {
      return obj;
    }

    // Handle Date objects
    if (obj instanceof Date) {
      return this.timezoneService.convertToUserTimezone(
        obj,
        userTimezone,
        'iso',
      );
    }

    // Handle ISO date strings
    if (typeof obj === 'string' && this.isISODateString(obj)) {
      const converted = this.timezoneService.convertToUserTimezone(
        obj,
        userTimezone,
        'iso',
      );
      this.logger.debug(
        `Converted ISO string: ${obj} -> ${converted} (timezone: ${userTimezone})`,
      );
      return converted;
    }

    // Handle arrays
    if (Array.isArray(obj)) {
      return obj.map((item) => this.convertDatesInObject(item, userTimezone));
    }

    // Handle objects
    if (typeof obj === 'object') {
      const converted: any = {};
      for (const key in obj) {
        if (Object.prototype.hasOwnProperty.call(obj, key)) {
          // Skip internal metadata fields
          if (key.startsWith('_')) {
            converted[key] = obj[key];
            continue;
          }

          converted[key] = this.convertDatesInObject(obj[key], userTimezone);
        }
      }
      return converted;
    }

    // Return primitive values as-is
    return obj;
  }

  /**
   * Check if a string is an ISO date string
   */
  private isISODateString(str: string): boolean {
    // ISO 8601 patterns - matches dates like:
    // 2025-01-15T10:30:00Z
    // 2025-01-15T10:30:00.123Z
    // 2025-01-15T10:30:00+05:00
    // 2025-01-15 (date only)
    // More permissive pattern that matches common ISO formats
    const isoPattern =
      /^\d{4}-\d{2}-\d{2}(T\d{2}:\d{2}:\d{2}(\.\d{1,3})?(Z|[+-]\d{2}:?\d{2})?)?$/;
    if (isoPattern.test(str)) {
      return true;
    }
    // Also check if it's a valid date when parsed
    const date = new Date(str);
    return (
      !isNaN(date.getTime()) &&
      str.includes('T') &&
      (str.includes('Z') || str.includes('+') || str.includes('-'))
    );
  }
}
