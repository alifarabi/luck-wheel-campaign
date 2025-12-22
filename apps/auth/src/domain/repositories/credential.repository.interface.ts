import { AuthCredentialAggregate } from '../aggregates/auth-credential.aggregate';

export interface ICredentialRepository {
  save(credential: AuthCredentialAggregate): Promise<void>;
  findById(id: string): Promise<AuthCredentialAggregate | null>;
  findByPhoneNumber(phoneNumber: string): Promise<AuthCredentialAggregate | null>;
  existsByPhoneNumber(phoneNumber: string): Promise<boolean>;
}

export const CREDENTIAL_REPOSITORY = Symbol('ICredentialRepository');
