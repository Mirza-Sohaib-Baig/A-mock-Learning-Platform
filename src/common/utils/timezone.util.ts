/**
 * Timezone utility functions for converting UTC dates to user timezones
 */

/**
 * Convert a UTC date to a user's timezone
 * @param utcDate - Date object or ISO string in UTC
 * @param userTimezone - IANA timezone string (e.g., 'America/New_York', 'Europe/London', 'UTC')
 * @param format - Format type: 'iso' (ISO 8601), 'datetime' (YYYY-MM-DD HH:MM:SS), 'date' (YYYY-MM-DD), 'time' (HH:MM:SS)
 * @returns Formatted date string in user's timezone
 */
export function convertToUserTimezone(
  utcDate: Date | string | null | undefined,
  userTimezone: string = 'UTC',
  format: 'iso' | 'datetime' | 'date' | 'time' = 'iso',
): string | null {
  if (!utcDate) {
    return null;
  }

  try {
    const date = typeof utcDate === 'string' ? new Date(utcDate) : utcDate;

    // Validate date
    if (isNaN(date.getTime())) {
      return null;
    }

    // Validate timezone
    if (!isValidTimezone(userTimezone)) {
      // Fallback to UTC if invalid timezone
      userTimezone = 'UTC';
    }

    // For UTC timezone, just return ISO string
    if (userTimezone === 'UTC') {
      switch (format) {
        case 'date':
          return date.toISOString().split('T')[0];
        case 'time':
          return date.toISOString().split('T')[1].split('.')[0];
        case 'datetime':
          return date.toISOString().replace('T', ' ').split('.')[0];
        case 'iso':
        default:
          return date.toISOString();
      }
    }

    // Convert to user's timezone
    const formatter = new Intl.DateTimeFormat('en-US', {
      timeZone: userTimezone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false,
    });

    const parts = formatter.formatToParts(date);
    const year = parts.find((p) => p.type === 'year')?.value || '';
    const month = parts.find((p) => p.type === 'month')?.value || '';
    const day = parts.find((p) => p.type === 'day')?.value || '';
    const hour = parts.find((p) => p.type === 'hour')?.value || '';
    const minute = parts.find((p) => p.type === 'minute')?.value || '';
    const second = parts.find((p) => p.type === 'second')?.value || '';

    // Calculate timezone offset for the specific date in the user's timezone
    // Use Intl.DateTimeFormat with timeZoneName to get the offset
    const offsetFormatter = new Intl.DateTimeFormat('en-US', {
      timeZone: userTimezone,
      timeZoneName: 'longOffset',
    });

    // Get offset by comparing UTC representation with timezone representation
    // Create a date object representing the local time in the target timezone
    const localDateString = `${year}-${month}-${day}T${hour}:${minute}:${second}`;
    // Parse as if it's in the target timezone by using a workaround
    const tempDate = new Date(
      date.toLocaleString('sv-SE', { timeZone: 'UTC' }),
    );
    const localDate = new Date(
      date.toLocaleString('sv-SE', { timeZone: userTimezone }),
    );
    const offsetMs = tempDate.getTime() - localDate.getTime();
    const offsetHours = Math.floor(Math.abs(offsetMs) / (1000 * 60 * 60));
    const offsetMinutes = Math.floor(
      (Math.abs(offsetMs) % (1000 * 60 * 60)) / (1000 * 60),
    );
    const offsetSign = offsetMs <= 0 ? '+' : '-';
    const offsetString = `${offsetSign}${String(offsetHours).padStart(2, '0')}:${String(offsetMinutes).padStart(2, '0')}`;

    switch (format) {
      case 'date':
        return `${year}-${month}-${day}`;
      case 'time':
        return `${hour}:${minute}:${second}`;
      case 'datetime':
        return `${year}-${month}-${day} ${hour}:${minute}:${second}`;
      case 'iso':
      default:
        // Return ISO format with timezone offset: YYYY-MM-DDTHH:MM:SS+/-HH:MM
        return `${year}-${month}-${day}T${hour}:${minute}:${second}${offsetString}`;
    }
  } catch (error) {
    // If conversion fails, return UTC ISO string as fallback
    const date = typeof utcDate === 'string' ? new Date(utcDate) : utcDate;
    return date.toISOString();
  }
}

/**
 * Validate if a timezone string is valid
 */
export function isValidTimezone(timezone: string): boolean {
  try {
    Intl.DateTimeFormat(undefined, { timeZone: timezone });
    return true;
  } catch {
    return false;
  }
}

/**
 * Get user's timezone from profile, with fallback to UTC
 */
export function getUserTimezone(userProfile?: {
  timezone?: string | null;
}): string {
  if (userProfile?.timezone && isValidTimezone(userProfile.timezone)) {
    return userProfile.timezone;
  }
  return 'UTC';
}

/**
 * Convert multiple dates in an object to user timezone
 * Useful for converting entire DTOs
 */
export function convertDatesToUserTimezone<T extends Record<string, any>>(
  data: T,
  userTimezone: string,
  dateFields: (keyof T)[],
): T {
  const converted = { ...data };

  for (const field of dateFields) {
    if (converted[field] !== null && converted[field] !== undefined) {
      converted[field] = convertToUserTimezone(
        converted[field],
        userTimezone,
        'iso',
      ) as T[keyof T];
    }
  }

  return converted;
}
