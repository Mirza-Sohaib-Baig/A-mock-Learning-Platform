import { Column, Entity, PrimaryGeneratedColumn, ManyToOne, JoinColumn } from "typeorm";
import { User } from "./user.entity";

export enum CertificateStatus {
  PENDING = 'pending',
  VERIFIED = 'verified',
  REVOKED = 'revoked',
}

@Entity('certificates')
export class Certificate {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => User, (user) => user.certificates)
  @JoinColumn({ name: 'user_id' })
  user: User;

  @Column({ type: 'varchar', name: 'title' })
  title: string;

  @Column({ type: 'text', nullable: true, name: 'description' })
  description: string;

  @Column({ type: 'varchar', nullable: true, name: 'issuer' })
  issuer: string;

  @Column({ type: 'varchar', nullable: true, name: 'issuer_logo_url' })
  issuerLogoUrl: string;

  @Column({ type: 'enum', enum: CertificateStatus, default: CertificateStatus.PENDING, name: 'status' })
  status: CertificateStatus;

  @Column({ type: 'date', nullable: true, name: 'issue_date' })
  issueDate: Date;

  @Column({ type: 'date', nullable: true, name: 'expiry_date' })
  expiryDate: Date;

  @Column({ type: 'varchar', nullable: true, name: 'certificate_url' })
  certificateUrl: string;

  @Column({ type: 'varchar', nullable: true, name: 'verification_code' })
  verificationCode: string;

  @Column({ type: 'text', nullable: true, name: 'metadata' })
  metadata: string; // JSON string for additional data like "Powered by Nebula"

  @Column({ type: 'int', default: 1, name: 'sort_order' })
  sortOrder: number;

  @Column({ type: 'timestamp', default: () => 'CURRENT_TIMESTAMP', name: 'created_at' })
  createdAt: Date;

  @Column({ type: 'timestamp', default: () => 'CURRENT_TIMESTAMP', onUpdate: 'CURRENT_TIMESTAMP', name: 'updated_at' })
  updatedAt: Date;
} 