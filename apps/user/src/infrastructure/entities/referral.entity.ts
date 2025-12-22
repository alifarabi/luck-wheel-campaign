import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, Index } from 'typeorm';

@Entity('referrals')
export class Referral {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Index()
  @Column({ type: 'uuid' })
  inviterId: string;

  @Index()
  @Column({ type: 'uuid' })
  inviteeId: string;

  @CreateDateColumn()
  createdAt: Date;
}
