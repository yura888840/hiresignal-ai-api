
import { ValidationArguments, ValidatorConstraint, ValidatorConstraintInterface } from "class-validator";
import { Employer } from "../../employers/employer.entity";

@ValidatorConstraint({
    name: 'isEmployerValid'
})
export class EmployerValidator implements ValidatorConstraintInterface {
    validate(employerId: number, args: ValidationArguments): boolean {
        const employer = args.object as Employer;

        // get profile from session. Check role - if is ADMIN, 
        // or if specified employer is current user - allow

        //TODO: Implement actual validation logic based on session and role
        return true;
    }

}