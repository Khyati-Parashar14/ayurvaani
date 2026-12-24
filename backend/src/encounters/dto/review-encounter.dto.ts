import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString, MaxLength } from 'class-validator';

export class ReviewEncounterDto {
  @ApiProperty({
    example: 'Reviewed AI summary and CBC report. Advised in-person auscultation and hydration.',
  })
  @IsString()
  @IsNotEmpty()
  @MaxLength(4000)
  doctor_notes: string;
}
