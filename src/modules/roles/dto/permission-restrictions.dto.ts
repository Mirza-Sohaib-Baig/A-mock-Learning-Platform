import { ApiProperty } from '@nestjs/swagger';

/**
 * Nested permission structure matching the whoami API format
 * Module -> Function -> Action -> boolean
 */
type NestedPermissions = {
  [moduleName: string]: {
    [functionName: string]: {
      [action: string]: boolean;
    };
  };
};

export class PermissionRestrictionsDto {
  @ApiProperty({
    description: 'Persona name (admin, instructor, coach, learner)',
    example: 'learner',
  })
  persona: string | null;

  @ApiProperty({
    description:
      'Allowed permissions in nested module/function/action structure',
    example: {
      User: {
        Profile: { View: true, Edit: true },
      },
      RRI: {
        RRI: { Take: true },
      },
      Dashboard: {
        Learner: { View: true },
      },
    },
  })
  allowedPermissions: NestedPermissions;
}
