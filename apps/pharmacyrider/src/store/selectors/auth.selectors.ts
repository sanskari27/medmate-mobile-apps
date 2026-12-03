import type { RootState } from '../root.reducer';

export function selectStatus(state: RootState) {
  return state.auth.status;
}

export function selectPhone(state: RootState) {
  return state.auth.phone;
}

export function selectChallenge(state: RootState) {
  return state.auth.challenge;
}

export function selectError(state: RootState) {
  return state.auth.error;
}
