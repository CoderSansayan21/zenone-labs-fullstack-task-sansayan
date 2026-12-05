import { Transform, Type } from 'class-transformer';
import { IsEnum, IsInt, IsOptional, IsString, IsIn, Length, Min, Max } from 'class-validator';
import { TaskStatus } from '@prisma/client';

const trim = ({ value }: { value: unknown }) => typeof value === 'string' ? value.trim() : value;
const toInt = ({ value }: { value: unknown }) => typeof value === 'string' ? Number(value) : value;

export class ListTasksQueryDto {
  @IsOptional() @IsEnum(TaskStatus) status?: TaskStatus;
  @Transform(trim) @IsOptional() @IsString() @Length(0, 100) search?: string;
  @Transform(toInt) @Type(() => Number) @IsInt() @Min(1) page = 1;
  @Transform(toInt) @Type(() => Number) @IsInt() @Min(1) @Max(50) limit = 10;
  @IsOptional() @IsIn(['createdAt', 'dueDate', 'title']) sortBy: 'createdAt' | 'dueDate' | 'title' = 'createdAt';
  @IsOptional() @IsIn(['asc', 'desc']) order: 'asc' | 'desc' = 'desc';
  @IsOptional() @IsIn(['mine', 'all']) scope: 'mine' | 'all' = 'mine';
}
