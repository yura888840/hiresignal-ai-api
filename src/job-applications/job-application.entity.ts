import { Entity, JoinColumn, OneToOne, PrimaryGeneratedColumn, Column } from "typeorm";
import { CV } from "../CVs/cv.entity";
import { JobPosition } from "../job-positions/job-position.entity";
import { JobApplicationStatus } from "./enums/job-application-status.enum";

@Entity({name: "job_applications"})
export class JobApplication {
    @PrimaryGeneratedColumn({name: "id"})
    id: number;

    @Column({ name: "cv_id", type: "int", nullable: false })
    cv_id: number;

    @OneToOne(() => CV)
    @JoinColumn({name: "cv_id"})
    cv: CV | null;

    @Column({ name: "position_id", type: "int", nullable: false })
    position_id: number;

    @OneToOne(() => JobPosition)
    @JoinColumn({name: "position_id"})
    position: JobPosition | null;

    @Column({
        name: "status", 
        type: "enum", 
        enum: JobApplicationStatus, 
        nullable: false
    })
    status: JobApplicationStatus;
}