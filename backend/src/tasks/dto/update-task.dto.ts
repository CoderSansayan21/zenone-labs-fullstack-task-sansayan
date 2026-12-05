import { Transform } from 'class-transformer';
import { IsEnum, IsNotEmpty, IsOptional, IsString, Length, ValidateIf, ValidationArguments, ValidatorConstraint, ValidatorConstraintInterface, registerDecorator } from 'class-validator';
import { TaskStatus } from '@prisma/client';
import { IsRealDateString } from './date.validator.js';

const trim = ({ value }: { value: unknown }) => typeof value === 'string' ? value.trim() : value;
const emptyToNull = ({ value }: { value: unknown }) => typeof value === 'string' && value.trim() === '' ? null : value;

@ValidatorConstraint({ name: 'hasTaskUpdateField', async: false })
class HasTaskUpdateFieldConstraint implements ValidatorConstraintInterface {
  validate(_: unknown, args: ValidationArguments): boolean {
    return ['title', 'description', 'status', 'dueDate'].some((field) => (args.object as Record<string, unknown>)[field] !== undefined);
  }
  defaultMessage(): string { return 'At least one task field is required'; }
}

function HasTaskUpdateField(): ClassDecorator {
  return (target) => registerDecorator({
    name: 'hasTaskUpdateField', target, propertyName: '__class', validator: HasTaskUpdateFieldConstraint,
  });
}

@HasTaskUpdateField()
export class UpdateTaskDto {
  @Transform(trim)
  @ValidateIf((_, value) => value !== undefined)
  @IsString()
  @IsNotEmpty()
  @Length(1, 120)
  title?: string;

  @Transform(emptyToNull)
  @IsOptional()
  @IsString()
  @Length(0, 1000)
  description?: string | null;

  @ValidateIf((_, value) => value !== undefined)
  @IsEnum(TaskStatus)
  status?: TaskStatus;

  @IsOptional()
  @IsRealDateString()
  dueDate?: string | null;
}
