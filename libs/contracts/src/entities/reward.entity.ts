import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
} from 'typeorm';

export enum RewardType {
  HABL_20_DISCOUNT = 'habl_20_discount',
  HABL_50_DISCOUNT = 'habl_50_discount',
  RAFFLE_1_CHANCE = 'raffle_1_chance',
  RAFFLE_3_CHANCES = 'raffle_3_chances',
  CASH_PRIZE_2M = 'cash_prize_2m',
  DIGIKALA_30_DISCOUNT = 'digikala_30_discount',
  TALASEA_30_DISCOUNT = 'talasea_30_discount',
}

@Entity('rewards')
export class Reward {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  userId: string;

  @Column({
    type: 'enum',
    enum: RewardType,
  })
  rewardType: RewardType;

  @Column()
  code: string;

  @Column({ default: false })
  isUsed: boolean;

  @CreateDateColumn()
  wonAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
