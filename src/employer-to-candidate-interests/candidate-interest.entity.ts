import { Column, Entity, JoinColumn, OneToOne, PrimaryGeneratedColumn } from "typeorm";
import { CV } from "../CVs/cv.entity";
import { Employer } from "../employers/employer.entity";

@Entity("candidate_interests")
export class CandidateInterest {
    @PrimaryGeneratedColumn({name: "id"})
    id: number;

    @OneToOne(() => Employer)
    @JoinColumn({name: "employer_id"})
    employer: Employer;

    @OneToOne(() => CV)
    @JoinColumn({name: "cv_id"})
    cv: CV;

    @Column({name: "is_active", type: "boolean", nullable: false})
    isActive: boolean;
}