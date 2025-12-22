import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AuthCredential } from '../entities/auth-credential.entity';
import { AuthCredentialAggregate } from '../../domain/aggregates/auth-credential.aggregate';
import { ICredentialRepository } from '../../domain/repositories/credential.repository.interface';

@Injectable()
export class CredentialRepository implements ICredentialRepository {
  constructor(
    @InjectRepository(AuthCredential)
    private readonly repo: Repository<AuthCredential>,
  ) {}

  async save(credential: AuthCredentialAggregate): Promise<void> {
    const entity: Partial<AuthCredential> = {
      id: credential.getId(),
      phoneNumber: credential.getPhoneNumber(),
      passwordHash: credential.getPasswordHash(),
    };
    await this.repo.save(entity);
  }

  async findById(id: string): Promise<AuthCredentialAggregate | null> {
    const entity = await this.repo.findOne({ where: { id } });
    if (!entity) return null;
    return AuthCredentialAggregate.fromPersistence(
      entity.id,
      entity.phoneNumber,
      entity.passwordHash,
      entity.createdAt,
    );
  }

  async findByPhoneNumber(
    phoneNumber: string,
  ): Promise<AuthCredentialAggregate | null> {
    const entity = await this.repo.findOne({ where: { phoneNumber } });
    if (!entity) return null;
    return AuthCredentialAggregate.fromPersistence(
      entity.id,
      entity.phoneNumber,
      entity.passwordHash,
      entity.createdAt,
    );
  }

  async existsByPhoneNumber(phoneNumber: string): Promise<boolean> {
    const count = await this.repo.countBy({ phoneNumber });
    return count > 0;
  }
}
