import {
  registerDecorator,
  ValidationOptions,
  ValidatorConstraint,
  ValidatorConstraintInterface,
  ValidationArguments,
} from 'class-validator';

@ValidatorConstraint({ name: 'isUuidArray', async: false })
export class IsUuidArrayConstraint implements ValidatorConstraintInterface {
  validate(value: any, args: ValidationArguments) {
    if (!Array.isArray(value)) {
      return false;
    }

    // UUID regex that accepts any UUID version (v1-v5)
    const uuidRegex =
      /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

    return value.every((item) => {
      if (typeof item !== 'string') {
        return false;
      }
      return uuidRegex.test(item);
    });
  }

  defaultMessage(args: ValidationArguments) {
    return `${args.property} must be an array of valid UUIDs`;
  }
}

export function IsUuidArray(validationOptions?: ValidationOptions) {
  return function (object: Object, propertyName: string) {
    registerDecorator({
      target: object.constructor,
      propertyName: propertyName,
      options: validationOptions,
      constraints: [],
      validator: IsUuidArrayConstraint,
    });
  };
}
