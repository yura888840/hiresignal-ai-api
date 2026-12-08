import { ValidatorConstraint, ValidatorConstraintInterface } from 'class-validator';

@ValidatorConstraint({ name: 'candidateValidator'})
export class CandidateValidator implements ValidatorConstraintInterface {
    validate(candidate_id: number) {
        // TODO if current user is given candidate, or current user is ADMIN
        return typeof candidate_id === 'number' && candidate_id > 0;
    }
}