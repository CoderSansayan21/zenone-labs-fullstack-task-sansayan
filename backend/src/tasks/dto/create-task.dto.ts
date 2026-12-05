import { Transform } from 'class-transformer';
import { IsEnum, IsNotEmpty, IsOptional, IsString, Length } from 'class-validator';
import { TaskStatus } from '@prisma/client';
import { IsRealDateString } from './date.validator.js';

const trim = ({ value }: { value: unknown }) => typeof value === 'string' ? value.trim() : value;
const emptyToNull = ({ value }: { value: unknown }) => typeof value === 'string' && value.trim() === '' ? null : value;

export class CreateTaskDto {
  @Transform(trim)
  @IsString()
  @IsNotEmpty()
  @Length(1, 120)
  title!: string;

  @Transform(emptyToNull)
  @IsOptional()
  @IsString()
  @Length(0, 1000)
  description?: string | null;

  @IsOptional()
  @IsEnum(TaskStatus)
  status?: TaskStatus;

  @IsOptional()
  @IsRealDateString()
  dueDate?: string;
}
