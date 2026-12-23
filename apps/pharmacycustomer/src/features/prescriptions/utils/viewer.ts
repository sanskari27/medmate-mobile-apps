/** Android WebView cannot paint a PDF. pdf.js draws each page. shortcut: pdf.js loads from cdnjs, bundle it when offline viewing is required. */
export function pdfViewerHtml(base64: string): string {
  return `<!DOCTYPE html><html><head><meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=4, user-scalable=yes"/><script src="https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js"></script><style>html,body{margin:0;background:#111}canvas{width:100%;display:block;margin:0 0 8px;background:#fff}</style></head><body><script>
pdfjsLib.GlobalWorkerOptions.workerSrc='https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
const raw=atob('${base64}');
const data=new Uint8Array(raw.length);
for(let i=0;i<raw.length;i++) data[i]=raw.charCodeAt(i);
pdfjsLib.getDocument({data}).promise.then(async function(pdf){
  for(let n=1;n<=pdf.numPages;n++){
    const page=await pdf.getPage(n);
    const viewport=page.getViewport({scale:1.4});
    const canvas=document.createElement('canvas');
    canvas.width=viewport.width; canvas.height=viewport.height;
    document.body.appendChild(canvas);
    await page.render({canvasContext:canvas.getContext('2d'), viewport}).promise;
  }
}).catch(function(){ document.body.textContent='File could not be opened'; });
</script></body></html>`;
}

export function isImageType(contentType: string): boolean {
  return contentType.toLowerCase().split(';')[0].trim().startsWith('image/');
}
