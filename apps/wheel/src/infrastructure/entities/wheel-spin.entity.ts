import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  Index,
} from 'typeorm';
import { PrizeType } from '../../domain/enums/prize-type.enum';

@Entity('wheel_spins')
@Index(['userId', 'createdAt'])
export class WheelSpin {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'uuid' })
  userId: string;

  @Column({ type: 'enum', enum: PrizeType })
  prizeType: PrizeType;

  @Column({ type: 'jsonb', nullable: true })
  prizePayload: Record<string, any> | null;

  @CreateDateColumn()
  createdAt: Date;
}
