export type CheckStatus = 'done' | 'waiting';

export type VerificationCheck = {
  id: string;
  title: string;
  detail: string;
  status: CheckStatus;
};

export const defaultChecks: readonly VerificationCheck[] = [
  {
    id: 'identity',
    title: 'Aadhaar, PAN and face match',
    detail: 'Under review',
    status: 'waiting',
  },
  {
    id: 'vehicle',
    title: 'Driving licence and vehicle',
    detail: 'Under review',
    status: 'waiting',
  },
  {
    id: 'bank',
    title: 'Bank account (penny drop)',
    detail: 'Under review',
    status: 'waiting',
  },
  {
    id: 'training',
    title: 'Training',
    detail: 'Not started',
    status: 'waiting',
  },
  {
    id: 'police',
    title: 'Police verification',
    detail: 'In progress · 3–7 days',
    status: 'waiting',
  },
];
