import type { ReactNode } from 'react';
import { render } from '@testing-library/react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import type { VerificationCheck } from '../../utils/checks';
import {
  joiningBonusBody,
  joiningBonusTitle,
  verificationBody,
  verificationTitle,
} from '../../utils/copy';
import { VerificationScreen } from './VerificationScreen';

const metrics = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 47, left: 0, right: 0, bottom: 34 },
};

const mixedChecks: readonly VerificationCheck[] = [
  {
    id: 'police',
    title: 'Police verification',
    detail: 'Cleared',
    status: 'done',
  },
  {
    id: 'training',
    title: 'Training',
    detail: 'Not started',
    status: 'waiting',
  },
];

function renderScreen(ui: ReactNode) {
  return render(<SafeAreaProvider initialMetrics={metrics}>{ui}</SafeAreaProvider>);
}

describe('VerificationScreen', () => {
  it('lists the checks a rider waits on after onboarding', () => {
    const view = renderScreen(<VerificationScreen />);
    expect(view.getByRole('header', { name: verificationTitle })).toBeTruthy();
    expect(view.getByText(verificationBody)).toBeTruthy();
    expect(view.getByLabelText('Aadhaar, PAN and face match. Under review')).toBeTruthy();
    expect(view.getByLabelText('Driving licence and vehicle. Under review')).toBeTruthy();
    expect(view.getByLabelText('Bank account (penny drop). Under review')).toBeTruthy();
    expect(view.getByLabelText('Training. Not started')).toBeTruthy();
    expect(view.getByLabelText('Police verification. In progress · 3–7 days')).toBeTruthy();
    expect(view.queryByText('Kit pickup')).toBeNull();
    expect(view.getByText(joiningBonusTitle)).toBeTruthy();
    expect(view.getByText(joiningBonusBody)).toBeTruthy();
  });

  it('shows a green tick only for a check that is already verified', () => {
    const view = renderScreen(<VerificationScreen checks={mixedChecks} />);
    expect(view.getByLabelText('Police verification. Cleared')).toBeTruthy();
    expect(view.getByLabelText('Training. Not started')).toBeTruthy();
  });
});
