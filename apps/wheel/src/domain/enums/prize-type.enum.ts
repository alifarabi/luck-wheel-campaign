export enum PrizeType {
  HABL_20_DISCOUNT = 'HABL_20_DISCOUNT',
  HABL_50_DISCOUNT = 'HABL_50_DISCOUNT',
  LOTTERY_1X = 'LOTTERY_1X',
  LOTTERY_3X = 'LOTTERY_3X',
  CASH_2M = 'CASH_2M',
  DIGIKALA_30_DISCOUNT = 'DIGIKALA_30_DISCOUNT',
  TALASI_30_DISCOUNT = 'TALASI_30_DISCOUNT',
}

export const PRIZE_METADATA = {
  [PrizeType.HABL_20_DISCOUNT]: {
    name: '20% Hablol Matin Discount',
    weight: 1,
    isLottery: false,
  },
  [PrizeType.HABL_50_DISCOUNT]: {
    name: '50% Hablol Matin Discount',
    weight: 0.8,
    isLottery: false,
  },
  [PrizeType.LOTTERY_1X]: {
    name: '1x End-of-Month Lottery Chance',
    weight: 2.5,
    isLottery: true,
  },
  [PrizeType.LOTTERY_3X]: {
    name: '3x End-of-Month Lottery Chances',
    weight: 1.5,
    isLottery: true,
  },
  [PrizeType.CASH_2M]: {
    name: '2M Toman Cash Prize',
    weight: 0.2,
    isLottery: false,
  },
  [PrizeType.DIGIKALA_30_DISCOUNT]: {
    name: '30% Digikala Discount',
    weight: 1.5,
    isLottery: false,
  },
  [PrizeType.TALASI_30_DISCOUNT]: {
    name: '30% Talasi Discount',
    weight: 1.5,
    isLottery: false,
  },
};
