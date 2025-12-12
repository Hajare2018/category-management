import { IsString, IsOptional, IsEnum, IsMongoId } from 'class-validator';
import { Types } from 'mongoose';

export class UpdateCategoryDto {
  @IsOptional()
  @IsString()
  name?: string;

  @IsOptional()
  @IsMongoId()
  parent?: Types.ObjectId;

  @IsOptional()
  @IsEnum(['active', 'inactive'])
  status?: string;
}