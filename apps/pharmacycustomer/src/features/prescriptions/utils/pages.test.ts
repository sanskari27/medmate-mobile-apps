import { fileNameForPatient, isPdf, pdfBase64 } from './pages';

const photo = { uri: 'file://a.jpg', name: 'a.jpg', type: 'image/jpeg', size: 4 };
const pdf = { uri: 'file://rx.pdf', name: 'rx.pdf', type: 'application/pdf', size: 4 };

describe('prescription pages', () => {
  it('names the patient and marks a PDF', () => {
    expect(isPdf(pdf)).toBe(true);
    expect(isPdf({ ...pdf, type: 'application/octet-stream' })).toBe(true);
    expect(isPdf(photo)).toBe(false);
    expect(fileNameForPatient('rx.jpg', 'You')).toBe('You - rx.jpg');
    expect(fileNameForPatient('x'.repeat(130), 'Amma').startsWith('Amma - ')).toBe(true);
    expect(fileNameForPatient('x'.repeat(130), 'Amma')).toHaveLength(120);
    expect(pdfBase64(new Uint8Array([65])).length).toBeGreaterThan(0);
  });
});
