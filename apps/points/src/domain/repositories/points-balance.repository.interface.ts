export interface IPointsBalanceRepository {
  getBalance(userId: string): Promise<number>;
  incrementBalance(userId: string, amount: number): Promise<number>;
}

export const POINTS_BALANCE_REPOSITORY = Symbol('IPointsBalanceRepository');
