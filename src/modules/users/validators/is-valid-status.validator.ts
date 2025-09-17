import { ValidatorConstraint, ValidatorConstraintInterface, ValidationArguments } from 'class-validator';

@ValidatorConstraint({ name: 'isValidStatus', async: false })
export class IsValidStatus implements ValidatorConstraintInterface {
  validate(value: any, args: ValidationArguments) {
    if (value === undefined || value === null) {
      return true; // Allow undefined/null for optional fields
    }
    
    // Accept both string and number values
    if (value === 'active' || value === 'inactive' || value === 1 || value === 0) {
      return true;
    }
    
    return false;
  }

  defaultMessage(args: ValidationArguments) {
    return 'Status must be one of: active, inactive, 1, or 0';
  }
}












