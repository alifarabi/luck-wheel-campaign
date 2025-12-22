export interface IReferralRepository {
  create(inviterId: string, inviteeId: string): Promise<void>;
  exists(inviterId: string, inviteeId: string): Promise<boolean>;
}

export const REFERRAL_REPOSITORY = Symbol('IReferralRepository');
