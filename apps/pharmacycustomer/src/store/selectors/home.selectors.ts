import { createSelector } from '@reduxjs/toolkit';

import type { RootState } from '../root.reducer';

export function selectHomeStatus(state: RootState) {
  return state.home.status;
}

export function selectHomeSections(state: RootState) {
  return state.home.sections;
}

export function selectHomePharmacies(state: RootState) {
  return state.home.pharmacies;
}

export function selectHomeCoupons(state: RootState) {
  return state.home.coupons;
}

export function selectHomeStoreCoupons(state: RootState) {
  return state.home.storeCoupons;
}

export function selectHomeBalance(state: RootState) {
  return state.home.balance;
}

export function selectHomeError(state: RootState) {
  return state.home.error;
}

export function selectCart(state: RootState) {
  return state.home.cart;
}

/** How many of each product are in the cart, for the add buttons. */
export const selectBasket = createSelector(selectCart, (cart): Record<string, number> =>
  Object.fromEntries(cart.lines.map((line) => [line.productId, line.qty])),
);
