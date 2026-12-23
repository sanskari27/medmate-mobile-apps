export type UploadStatus = 'pending' | 'approved' | 'rejected';

export type UploadPage = {
  index: number;
  fileName: string;
  contentType: string;
};

export type UploadSummary = {
  id: string;
  customerPhone: string;
  fileName: string;
  contentType: string;
  status: UploadStatus;
  createdAt: string;
  reviewedAt: string | null;
  pages: UploadPage[];
};

export type UploadLine = {
  productId: string;
  name: string;
  qty: number;
};

export type UploadDetail = UploadSummary & {
  accountId: string;
  rejectionReason: string | null;
  lines: UploadLine[];
};

export type PickedFile = {
  uri: string;
  name: string;
  type: string;
  size: number;
};
