import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Referral } from '../entities/referral.entity';
import { IReferralRepository } from '../../domain/repositories/referral.repository.interface';

@Injectable()
export class ReferralRepository implements IReferralRepository {
  constructor(
    @InjectRepository(Referral)
    private readonly repo: Repository<Referral>,
  ) {}

  async create(inviterId: string, inviteeId: string): Promise<void> {
    await this.repo.save({ inviterId, inviteeId });
  }

  async exists(inviterId: string, inviteeId: string): Promise<boolean> {
    const count = await this.repo.count({ where: { inviterId, inviteeId } });
    return count > 0;
  }
}
