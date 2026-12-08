import { ValidationArguments, ValidatorConstraint, ValidatorConstraintInterface } from "class-validator";
import { JobPosition } from "../job-position.entity";

@ValidatorConstraint({
     name: 'isSalaryValid'
})
export class SalaryValidator implements ValidatorConstraintInterface {
    validate(salary: number, args: ValidationArguments) {
        const jobPosition = args.object as JobPosition; 
        // TODO depending on position different salary rules might apply
        
        return salary > 0;
    }

    defaultMessage() {
        return 'Salary must be a positive number';
    }
}