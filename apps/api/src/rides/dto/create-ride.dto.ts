import { Transform } from 'class-transformer';
import {
  IsInt,
  IsISO8601,
  IsNumber,
  IsOptional,
  IsString,
  Matches,
  Max,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';

export class CreateRideDto {
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsString()
  @MinLength(1)
  @MaxLength(200)
  title!: string;

  @IsISO8601({ strict: true })
  @Matches(
    /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?(?:Z|[+-]\d{2}:\d{2})$/,
    {
      message: 'startedAt must include a time and explicit timezone',
    },
  )
  startedAt!: string;

  @IsNumber({
    allowNaN: false,
    allowInfinity: false,
    maxDecimalPlaces: 3,
  })
  @Min(0)
  @Max(999999999.999)
  distanceMeters!: number;

  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(2147483647)
  elapsedSeconds?: number | null;

  @IsOptional()
  @IsNumber({
    allowNaN: false,
    allowInfinity: false,
    maxDecimalPlaces: 3,
  })
  @Min(0)
  @Max(9999999.999)
  elevationGainMeters?: number | null;

  @IsOptional()
  @IsString()
  @MaxLength(5000)
  notes?: string | null;
}