export interface UserRegisteredEvent {
  userId: string;
  phoneNumber: string;
  referralCode: string | null;
  referrerCode?: string | null;
  timestamp?: Date;
}
