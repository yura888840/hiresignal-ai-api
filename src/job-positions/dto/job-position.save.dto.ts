import { ApiProperty } from '@nestjs/swagger';
import { IsInt, IsPositive, IsString, Length, MaxLength, Validate } from 'class-validator';
import { SalaryValidator } from '../validation/salary.validator';
import { EmployerValidator } from '../validation/employer.validator';

export class JobPositionSaveDto {
  @ApiProperty({ required: true, type: Number })
  @IsInt()
  @IsPositive()
  @Validate(EmployerValidator, {
    message: "The user should be specified Employer, or user must be an ADMIN"
  })
  employer_id: number;

  @ApiProperty({ required: true })
  @IsString()
  @Length(2, 255)
  title: string;

  @ApiProperty({ required: true })
  @IsString()
  @Length(100, 5000)
  desc: string;

  @ApiProperty({ required: true })
  @IsString()
  @Length(5, 255)
  location: string;

  @ApiProperty({ required: true })
  @IsString()
  @MaxLength(255)
  @Validate(SalaryValidator, {
    message: "Salary must be greater than zero"
  })
  salary: string;

  @ApiProperty({ required: true })
  @IsString()
  @Length(2, 5000)
  requirements: string;
}
