import { isImageType, pdfViewerHtml } from './viewer';

describe('prescription viewer', () => {
  it('marks images and builds PDF page HTML', () => {
    expect(isImageType('image/jpeg')).toBe(true);
    expect(isImageType('application/pdf')).toBe(false);
    expect(pdfViewerHtml('QQ==')).toContain('QQ==');
    expect(pdfViewerHtml('QQ==')).toContain('pdf.js');
  });
});
