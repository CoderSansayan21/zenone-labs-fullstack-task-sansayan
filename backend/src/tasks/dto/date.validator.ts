import { registerDecorator, ValidationArguments, ValidationOptions, ValidatorConstraint, ValidatorConstraintInterface } from 'class-validator';

@ValidatorConstraint({ name: 'isRealDateString', async: false })
class RealDateStringConstraint implements ValidatorConstraintInterface {
  validate(value: unknown): boolean {
    if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
    const [year, month, day] = value.split('-').map(Number);
    const date = new Date(Date.UTC(year, month - 1, day));
    return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
  }

  defaultMessage(args: ValidationArguments): string {
    return `${args.property} must be a real date in YYYY-MM-DD format`;
  }
}

export function IsRealDateString(options?: ValidationOptions): PropertyDecorator {
  return (target, propertyKey) => registerDecorator({
    name: 'isRealDateString',
    target: target.constructor,
    propertyName: propertyKey.toString(),
    options,
    validator: RealDateStringConstraint,
  });
}
