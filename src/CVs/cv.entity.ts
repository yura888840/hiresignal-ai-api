import { Column, Entity, JoinColumn, OneToOne, PrimaryGeneratedColumn } from "typeorm";
import { Candidate } from "../candidates/candidate.entity";
import { CVApprovalStatus } from "./enum/cv-approval-status.enum";

@Entity('cvs')
export class CV {
    @PrimaryGeneratedColumn({name: 'id'})
    id: number;

    @Column({name: 'candidate_id'})
    candidate_id: number;

    @OneToOne(() => Candidate, {nullable: false, eager: true}) // ??
    @JoinColumn({name: 'candidate_id'})
    belongsTo: Candidate;


    @Column({name: 'desired_position'})
    desiredPosition: string;

    @Column({name: 'skills'})
    skills: string;

    @Column({name: 'experience'})
    experience: string;

    @Column({name: 'approval_status', type: 'enum', enum: CVApprovalStatus})
    approvalStatus: CVApprovalStatus;
}