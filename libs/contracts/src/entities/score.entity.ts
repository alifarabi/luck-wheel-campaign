import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
} from 'typeorm';

@Entity('scores')
export class Score {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  userId: string;

  @Column({ default: 0 })
  balance: number;

  @Column({ type: 'jsonb', default: '[]' })
  transactionHistory: {
    type: 'registration' | 'referral' | 'purchase' | 'spin';
    amount: number;
    description: string;
    timestamp: Date;
  }[];

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
