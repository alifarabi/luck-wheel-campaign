import { Injectable } from '@nestjs/common';
import { Repository } from 'typeorm';
import { InjectRepository } from '@nestjs/typeorm';
import { User } from '@app/contracts';
import { UserAggregate } from '../../domain/aggregates/user.aggregate';
import { IUserRepository } from '../../domain/repositories/user.repository.interface';

/**
 * User Repository implementation
 * Adapts TypeORM to domain repository interface
 */
@Injectable()
export class UserRepository implements IUserRepository {
  constructor(
    @InjectRepository(User)
    private typeOrmRepository: Repository<User>,
  ) {}

  async save(user: UserAggregate): Promise<void> {
    const userEntity = {
      id: user.getId(),
      phoneNumber: user.getPhoneNumber(),
      passwordHash: user.getPasswordHash(),
      referralCode: user.getReferralCode(),
      usedReferralCode: user.getUsedReferralCode() ?? undefined,
    };

    await this.typeOrmRepository.save(userEntity);
  }

  async findById(id: string): Promise<UserAggregate | null> {
    const entity = await this.typeOrmRepository.findOne({ where: { id } });

    if (!entity) {
      return null;
    }

    return UserAggregate.fromPersistence(
      entity.id,
      entity.phoneNumber,
      entity.passwordHash,
      entity.referralCode,
      entity.usedReferralCode,
      entity.createdAt,
    );
  }

  async findByPhoneNumber(phoneNumber: string): Promise<UserAggregate | null> {
    const entity = await this.typeOrmRepository.findOne({
      where: { phoneNumber },
    });

    if (!entity) {
      return null;
    }

    return UserAggregate.fromPersistence(
      entity.id,
      entity.phoneNumber,
      entity.passwordHash,
      entity.referralCode,
      entity.usedReferralCode,
      entity.createdAt,
    );
  }

  async existsByPhoneNumber(phoneNumber: string): Promise<boolean> {
    const count = await this.typeOrmRepository.countBy({ phoneNumber });
    return count > 0;
  }
}
