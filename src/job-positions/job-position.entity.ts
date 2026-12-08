import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, JoinColumn } from "typeorm";
import { Employer } from "../employers/employer.entity";

@Entity('job_positions')
export class JobPosition {
    @PrimaryGeneratedColumn({name: 'id'})
    id: number;

    @Column({name: 'employerId'})
    employer_id: number;

    @ManyToOne(() => Employer, {nullable: false}) // ?? какие еще опции есть у ManyToOne
    @JoinColumn({name: 'employerId'})
    employer: Employer;

    @Column({name: 'title', type: 'varchar', length: 255})
    title: string;

    @Column({name: 'desc', type: 'text'})
    desc: string;

    @Column({name: 'location', type: 'varchar', length: 255})
    location: string;

    @Column({name: 'salary', type: 'varchar', length: 255})
    salary: string;

    @Column({name: 'requirements', type: 'text'})
    requirements: string;

    @Column({name: 'approved', type: 'boolean', default: false})
    approved: boolean;
}