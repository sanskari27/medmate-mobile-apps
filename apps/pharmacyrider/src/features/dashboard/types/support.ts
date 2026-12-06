export type SupportStatus = 'waiting' | 'open' | 'resolved';

export type SupportPhoto = {
  uri: string;
  name: string;
  type: string;
};

export type SupportMessage = {
  id: string;
  authorId: string;
  authorName: string;
  body: string;
  imageUrl: string | null;
  createdAt: string;
};

export type SupportCase = {
  id: string;
  ticketNumber: string;
  subject: string;
  category: string;
  status: SupportStatus;
  assigneeName: string | null;
  createdAt: string;
  resolvedAt: string | null;
  messages?: SupportMessage[];
};

export type SupportPage = {
  cases: SupportCase[];
  page: number;
  size: number;
  total: number;
};

export type NewSupportCase =
  | { kind: 'chat'; subject: string }
  | { kind: 'ticket'; subject: string; category: string; details: string };
