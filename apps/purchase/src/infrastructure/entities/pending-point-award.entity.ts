import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  Index,
} from 'typeorm';

export enum PendingPointAwardStatus {
  PENDING = 'PENDING',
  COMPLETED = 'COMPLETED',
  FAILED = 'FAILED',
}

/**
 * Pending Point Awards Table
 * 
 * This table stores orders where payment was successful but points
 * could not be awarded due to Points service being unavailable.
 * 
 * A background job periodically retries awarding points for these records.
 * Once successful, the record is marked as COMPLETED and removed.
 */
@Entity('pending_point_awards')
export class PendingPointAward {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Index()
  @Column({ type: 'uuid' })
  userId: string;

  @Index({ unique: true })
  @Column({ type: 'uuid' })
  orderId: string;

  @Column({ type: 'integer' })
  pointsAmount: number;

  @Column({ type: 'integer' })
  purchaseAmount: number;

  @Column({ type: 'integer', default: 0 })
  retriesCount: number;

  @Column({ type: 'integer', default: 10 })
  maxRetries: number;

  @Column({ type: 'text', nullable: true })
  lastError: string;

  @Index()
  @Column({
    type: 'enum',
    enum: PendingPointAwardStatus,
    default: PendingPointAwardStatus.PENDING,
  })
  status: PendingPointAwardStatus;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;

  @Column({ type: 'timestamp', nullable: true })
  completedAt: Date;
}
