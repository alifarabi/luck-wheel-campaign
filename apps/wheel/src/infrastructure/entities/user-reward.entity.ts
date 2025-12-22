import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  Index,
  Unique,
} from 'typeorm';
import { PrizeType } from '../../domain/enums/prize-type.enum';

// UserReward tracks which prizes have been won by each user.
// For non-lottery prizes, we enforce uniqueness per (userId, prizeType).
// For lottery prizes, multiple entries can exist (one per instance won).
@Entity('user_rewards')
@Index(['userId'])
@Unique('UQ_user_non_lottery_prize', ['userId', 'prizeType'], {
  // This will be applied only for non-lottery prize types via application logic
})
export class UserReward {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'uuid' })
  userId: string;

  @Column({ type: 'enum', enum: PrizeType })
  prizeType: PrizeType;

  @Column({ type: 'integer', default: 1 })
  count: number; // For lottery prizes, counts multiple instances

  @CreateDateColumn()
  createdAt: Date;
}
