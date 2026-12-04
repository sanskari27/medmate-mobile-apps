export type WorkRates = {
  perOrderRupees: number | null;
  perKmRupees: number | null;
  dailyBonusRupees: number | null;
};

export const emptyWorkRates: WorkRates = {
  perOrderRupees: null,
  perKmRupees: null,
  dailyBonusRupees: null,
};
