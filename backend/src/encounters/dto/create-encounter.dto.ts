import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsIn,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
} from 'class-validator';

export class CreateEncounterDto {
  @ApiProperty({ example: 'Persistent dry cough and mild fever' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(200)
  chief_complaint: string;

  @ApiProperty({ example: 'Dry cough for 4 days, worse at night, mild fatigue.' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(4000)
  symptoms_text: string;

  @ApiPropertyOptional({ example: '4 days' })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  symptom_duration?: string;

  @ApiPropertyOptional({ example: 6, minimum: 1, maximum: 10 })
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(10)
  severity?: number;

  @ApiPropertyOptional({ example: 'en-IN', enum: ['en-IN', 'hi-IN'] })
  @IsOptional()
  @IsString()
  @IsIn(['en-IN', 'hi-IN', 'en', 'hi'])
  input_language?: string;

  @ApiPropertyOptional({ example: 'voice', enum: ['text', 'voice', 'mixed'] })
  @IsOptional()
  @IsString()
  @IsIn(['text', 'voice', 'mixed'])
  input_method?: 'text' | 'voice' | 'mixed';
}
