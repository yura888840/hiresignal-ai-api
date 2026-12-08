import { HttpException, HttpStatus } from "@nestjs/common";

export class CandidateIsNotValidForCVException extends HttpException {
    constructor(candidate_id: number, cv_id: number) {
        super(`Candidate with ID ${candidate_id} is not valid for CV with ID ${cv_id}`, HttpStatus.BAD_REQUEST);
    }
}