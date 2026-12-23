export const uploadTitle = 'Send us your prescription';
export const uploadSubtitle = 'A registered pharmacist checks it, usually within a few hours.';
export const addPrescription = 'Add your prescription';
export const addHint = 'A clear photo, or a PDF up to 6 MB.';
export const addTypes = 'JPG, PNG, WEBP or PDF';
export const takePhoto = 'Take photo';
export const uploadFile = 'Upload file';
export const addPage = '+ Add page';
export const whoFor = 'Who is this for?';
export const addMemberChip = '+ Add member';
export const cameraDenied =
  'Camera access is off. Allow the camera in Settings to photograph a prescription.';
export const sendPrescription = 'Send prescription';
export const attachToCart = 'Attach to cart';
export const attachFailed = 'Prescription could not be attached to the cart';
export const consultLink = 'Need a consultation? Talk to a registered doctor';
export const validTitle = 'A valid prescription shows';
export const photoTitle = 'For a clear photo';
export const storedNote = 'Stored encrypted and shared only with the pharmacy that dispenses it.';
export const chooseFile = 'Choose a prescription file';
export const prescriptionsTitle = 'Your prescriptions, in one place';
export const prescriptionsEmpty = 'No prescriptions yet';
export const uploadAnother = 'Upload a new prescription';
export const sentLabel = 'Sent';
export const checkedLabel = 'Checked';
export const openFile = 'Open the file you sent';
export const viewFile = 'View file';
export const fileLoading = 'Opening file';
export const fileFailed = 'File could not be opened';
export const closeFile = 'Close';
export const addToCart = 'Add these medicines to cart';
export const underReview = 'Under review';
export const approvedLabel = 'Verified';
export const rejectedLabel = 'Rejected';
export const prescriptionsLoading = 'Loading prescriptions';
export const prescriptionsFailed = 'Prescriptions could not be loaded';
export const tryAgain = 'Try again';
export const backLabel = 'Back';
export const viewStatus = 'View status';
export const medicinesReady = 'The pharmacist has listed the medicines. View status to see them.';
export const medicinesRejected = 'No medicines were listed from this prescription.';

export const prescriptionsNav = 'My prescriptions';
export const uploadedByYou = 'Uploaded by you';
export const sourceLabel = 'Source';
export const yourUpload = 'Your upload';
export const medicinesCovered = 'Medicines covered';
export const medicinesPending =
  'The pharmacist lists the medicines once the prescription is checked.';
export const uploadAnotherHint = 'Photo or PDF · earlier ones stay listed here';
export const howTitle = 'How prescriptions work';
export const shareNote =
  'Each prescription is shared only with the reviewing pharmacist or doctor and the pharmacy that fulfils the order it is used for. Remove any you no longer need.';
export const pendingNotice =
  'A registered pharmacist is checking it, usually within 30 minutes, 8 AM to 11 PM. We will notify you.';
export const approvedNotice = 'A registered pharmacist has checked this prescription.';
export const rejectedFallback = 'A registered pharmacist could not accept this prescription.';

export const howSteps = [
  {
    title: 'Upload, or ask for a doctor call',
    body: 'Add a photo or PDF. No prescription? Place the order and a registered doctor can call you to assess.',
  },
  {
    title: 'A pharmacist checks it',
    body: 'A registered pharmacist reads it before anything prescription-only is packed.',
  },
  {
    title: 'Medicines delivered',
    body: 'Your nearby licensed pharmacy packs and sends the order.',
  },
] as const;

export const validLines = [
  'Doctor’s name, qualification and registration number',
  'Patient’s name and age',
  'Date the prescription was written',
  'Medicine name, strength, dose and duration',
  'Doctor’s signature or clinic stamp',
] as const;

export const photoLines = [
  'Lay it flat in good light, without flash glare',
  'Fit the whole page in, all four corners',
  'Several pages? Add each photo or PDF',
  'Don’t crop out the doctor’s details or the date',
] as const;

export function statusLabel(status: string): string {
  if (status === 'pending') return underReview;
  if (status === 'approved') return approvedLabel;
  if (status === 'rejected') return rejectedLabel;
  return status;
}

export function fileKind(contentType: string): string {
  const type = contentType.split(';')[0].trim().toLowerCase();
  if (type === 'application/pdf') return 'PDF';
  if (type === 'image/jpeg') return 'JPEG';
  if (type === 'image/png') return 'PNG';
  if (type === 'image/webp') return 'WebP';
  return type.length === 0 ? contentType : type;
}

export function sentOn(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Kolkata',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).format(date);
}

export function prescriptionsCount(count: number): string {
  if (count === 1) return '1 prescription on file';
  return `${count} prescriptions on file`;
}

export function detailLead(status: string): string {
  return listLead(1, status);
}

export function listLead(count: number, status: string | null): string {
  const base = prescriptionsCount(count);
  if (status === 'approved') return `${base} · latest verified`;
  if (status === 'rejected') return `${base} · latest rejected`;
  if (status === 'pending') return `${base} · latest under review`;
  return base;
}

export function latestUploadStatus(
  rows: readonly { status: string; createdAt: string }[],
): string | null {
  if (rows.length === 0) return null;
  let latest = rows[0];
  for (const row of rows) {
    if (Date.parse(row.createdAt) > Date.parse(latest.createdAt)) latest = row;
  }
  return latest.status;
}

export function listMedicines(status: string): string {
  if (status === 'approved') return medicinesReady;
  if (status === 'rejected') return medicinesRejected;
  return medicinesPending;
}

export function sentWhen(value: string, now = new Date()): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  const time = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Asia/Kolkata',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  })
    .format(date)
    .replace(/[\u202f\u00a0]/g, ' ')
    .toLowerCase();
  const day = dayKey(date);
  if (day === dayKey(now)) return `Today, ${time}`;
  const yesterday = new Date(now.getTime() - 24 * 60 * 60 * 1000);
  if (day === dayKey(yesterday)) return `Yesterday, ${time}`;
  return sentOn(value);
}

function dayKey(date: Date): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(date);
}

export const prescriptionLead = 'Your prescription';
export const verifiedPhrase = 'is verified';
export const reviewPhrase = 'is under review';
export const rejectedPhrase = 'was rejected';
export const writtenByDoctor = 'As written by the doctor on the prescription';
export const validityNote =
  'How long a prescription stays valid depends on its date and the doctor’s instructions. The pharmacist confirms it for each order and may ask for a fresh one.';
export const dispenseNote =
  'The pharmacy can dispense these medicines against this prescription. Saved to My Prescriptions and shared only with the pharmacy that fulfils your order.';

export function coveredLabel(count: number): string {
  if (count === 1) return '1 medicine covered';
  return `${count} medicines covered`;
}

export function headlineAccent(status: string): string {
  if (status === 'approved') return verifiedPhrase;
  if (status === 'rejected') return rejectedPhrase;
  return reviewPhrase;
}

export function lineTitle(name: string, qty: number): string {
  if (qty === 1) return name;
  return `${name} · ${qty}`;
}

export function uploadReference(id: string): string {
  const raw = id.startsWith('#') ? id.slice(1) : id;
  return `#${raw
    .split('-')
    .map((block) => block.charAt(0))
    .join('')}`;
}

export function reviewNotice(status: string, reason: string | null): string {
  if (status === 'approved') return approvedNotice;
  if (status === 'rejected') {
    if (reason !== null && reason.length > 0) return reason;
    return rejectedFallback;
  }
  return pendingNotice;
}
