import {
  Entity,
  PrimaryColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  Unique,
  Index,
} from 'typeorm';

@Entity('user_profiles')
@Unique(['referralCode'])
export class UserProfile {
  @PrimaryColumn('uuid')
  id: string;

  @Index()
  @Column()
  phoneNumber: string;

  @Column()
  referralCode: string;

  @Index()
  @Column({ type: 'uuid', nullable: true })
  inviterId: string | null;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
