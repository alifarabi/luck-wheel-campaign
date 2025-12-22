import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
} from 'typeorm';

@Entity('referrals')
export class Referral {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  referrerId: string;

  @Column()
  refereeId: string;

  @Column({ default: false })
  pointsAwarded: boolean;

  @CreateDateColumn()
  createdAt: Date;
}
