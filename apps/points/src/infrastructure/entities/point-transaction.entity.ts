import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  Index,
} from 'typeorm';

export enum PointReason {
  SIGNUP = 'SIGNUP',
  REFERRAL_INVITER = 'REFERRAL_INVITER',
  REFERRAL_INVITEE = 'REFERRAL_INVITEE',
  PURCHASE = 'PURCHASE',
  SPIN = 'SPIN',
  MANUAL_ADJUSTMENT = 'MANUAL_ADJUSTMENT',
}

@Entity('point_transactions')
export class PointTransaction {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Index()
  @Column({ type: 'uuid' })
  userId: string;

  @Column({ type: 'integer' })
  amount: number;

  @Column({ type: 'enum', enum: PointReason })
  reason: PointReason;

  @Column({ type: 'jsonb', nullable: true })
  metadata: Record<string, any> | null;

  @Index({ unique: true })
  @Column({ type: 'varchar', length: 200, nullable: true })
  correlationId: string | null;

  @CreateDateColumn()
  createdAt: Date;
}
