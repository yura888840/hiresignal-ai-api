import { User } from "../users/user.entity";
import { EmploerVerificiationStatus } from "./enums/emploer-verification-status.enum";
import { Entity, OneToOne, PrimaryGeneratedColumn, Column, JoinColumn } from "typeorm";

@Entity({ name: "employers" })
export class Employer {
    @PrimaryGeneratedColumn({name: "id"})
    id: number;

    @OneToOne(() => User)
    @JoinColumn({ name: "user_id" })
    user: User;
    
    @Column({ 
        name: "verification_status", 
        type: "enum", 
        enum: EmploerVerificiationStatus 
    })
    verificationStatus: EmploerVerificiationStatus;
}