export type RequestTiming = 'asap' | 'scheduled';
export type RequestPrescription = 'required' | 'not_required' | 'unsure';
export type RequestStatus = 'pending' | 'completed' | 'rejected' | 'cancelled';

export type MedicineRequestSummary = {
  id: string;
  customerPhone: string;
  name: string;
  qty: number;
  prescription: RequestPrescription;
  timing: RequestTiming;
  neededAt: string | null;
  status: RequestStatus;
  createdAt: string;
  reviewedAt: string | null;
};

export type MedicineRequestDetail = MedicineRequestSummary & {
  accountId: string;
  details: string | null;
  prescriptionUploadId: string | null;
  addressId: string | null;
  addressLine: string;
  phone: string;
  note: string | null;
  rejectionReason: string | null;
};

export type MedicineRequestDraft = {
  name: string;
  details: string;
  qty: number;
  prescription: RequestPrescription;
  prescriptionUploadId: string | null;
  timing: RequestTiming;
  neededAt: string | null;
  addressId: string;
  phone: string;
  note: string;
};
