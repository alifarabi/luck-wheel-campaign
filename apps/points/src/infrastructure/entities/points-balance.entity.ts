import { Entity, PrimaryColumn, Column, UpdateDateColumn } from 'typeorm';

@Entity('user_points')
export class PointsBalance {
  @PrimaryColumn('uuid')
  userId: string;

  @Column({ type: 'integer', default: 0 })
  balance: number;

  @UpdateDateColumn()
  updatedAt: Date;
}
