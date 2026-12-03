import { useRef } from 'react';

import { useAppSelector } from '../../../hooks/use-store';
import {
  selectChallenge,
  selectError,
  selectStatus,
} from '../../../store/selectors/auth.selectors';
import { decideAuthScreen, type AuthScreen } from '../utils/auth-screen';

export function useAuthScreen(): AuthScreen {
  const status = useAppSelector(selectStatus);
  const challenge = useAppSelector(selectChallenge);
  const error = useAppSelector(selectError);
  const held = useRef(false);
  const decision = decideAuthScreen({
    status,
    challenge,
    error,
    otpHeld: held.current,
  });
  held.current = decision.otpHeld;
  return decision.screen;
}
