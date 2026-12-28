import { CV } from "../CVs/cv.entity";
import { User } from "../users/user.entity";
import { CandidateStatus } from "./enums/candidate-status.enum";
import { Entity, PrimaryGeneratedColumn, ManyToOne, Column, OneToOne, JoinColumn } from "typeorm";

@Entity('candidates')
export class Candidate {

    @PrimaryGeneratedColumn({name: 'id'})
    id: number;

    @Column({name: 'user_id'})
    user_id: number;

    @OneToOne(() => User, {nullable: false})
    @JoinColumn({ 
        name: 'user_id' 
    })
    user: User;

    @Column({name: 'cv_id', type: 'int', nullable: true})
    cv_id: number | null;

    @OneToOne(() => CV, {nullable: true})
    @JoinColumn({ 
        name: 'cv_id' 
    })
    cv: CV | null;

    @Column({ type: 'enum', enum: CandidateStatus })
    status: CandidateStatus;
}