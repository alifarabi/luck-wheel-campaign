export const NATS_EVENTS = {
  // User events
  USER_REGISTERED: 'user.registered',
  USER_LOGGED_IN: 'user.logged_in',

  // Score events
  POINTS_ADDED: 'points.added',
  POINTS_DEDUCTED: 'points.deducted',

  // Purchase events
  PURCHASE_COMPLETED: 'purchase.completed',
  PURCHASE_FAILED: 'purchase.failed',

  // Referral events
  REFERRAL_USED: 'referral.used',

  // Spin events
  SPIN_COMPLETED: 'spin.completed',

  // Reward events
  REWARD_GRANTED: 'reward.granted',
};

export interface UserRegisteredEvent {
  userId: string;
  phoneNumber: string;
  referralCode?: string | null;
  referrerCode?: string | null; // optional alias for clarity
  timestamp?: Date;
}

export interface PurchaseCompletedEvent {
  purchaseId: string;
  userId: string;
  amount: number;
  pointsEarned: number;
  timestamp: Date;
}

export interface ReferralUsedEvent {
  referrerId: string;
  refereeId: string;
  timestamp: Date;
}

export interface SpinCompletedEvent {
  spinId: string;
  userId: string;
  rewardType: string;
  pointsUsed: number;
  timestamp: Date;
}

export interface PointsAddedEvent {
  userId: string;
  points: number;
  type: string;
  description: string;
  timestamp: Date;
}
