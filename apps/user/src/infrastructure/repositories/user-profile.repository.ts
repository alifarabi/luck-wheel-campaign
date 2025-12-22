import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { UserProfile } from '../entities/user-profile.entity';
import { UserProfileAggregate } from '../../domain/aggregates/user-profile.aggregate';
import { IUserProfileRepository } from '../../domain/repositories/user-profile.repository.interface';

/**
 * UserProfile Repository Implementation
 * Implements persistence using TypeORM
 */
@Injectable()
export class UserProfileRepository implements IUserProfileRepository {
  constructor(
    @InjectRepository(UserProfile)
    private readonly repo: Repository<UserProfile>,
  ) {}

  async findById(id: string): Promise<UserProfileAggregate | null> {
    const user = await this.repo.findOne({ where: { id } });
    console.log({
      user,
      id,
    });

    if (!user) {
      return null;
    }
    return this.toDomain(user);
  }

  async findByPhoneNumber(
    phoneNumber: string,
  ): Promise<UserProfileAggregate | null> {
    const user = await this.repo.findOne({ where: { phoneNumber } });
    if (!user) {
      return null;
    }
    return this.toDomain(user);
  }

  async findByReferralCode(
    referralCode: string,
  ): Promise<UserProfileAggregate | null> {
    const user = await this.repo.findOne({
      where: { referralCode },
    });
    if (!user) {
      return null;
    }
    return this.toDomain(user);
  }

  async save(userProfile: UserProfileAggregate): Promise<void> {
    const data = userProfile.toPersistence();
    await this.repo.save(data);
  }

  async update(userProfile: UserProfileAggregate): Promise<void> {
    const data = userProfile.toPersistence();
    await this.repo.update(data.id, data);
  }

  private toDomain(user: UserProfile): UserProfileAggregate {
    return UserProfileAggregate.rehydrate({
      id: user.id,
      phoneNumber: user.phoneNumber,
      referralCode: user.referralCode,
      inviterId: user.inviterId,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
    });
  }
}
