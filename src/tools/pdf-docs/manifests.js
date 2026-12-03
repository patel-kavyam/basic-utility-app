export const ALL_DOC_EXTENSIONS = [
  '.pdf',
  '.txt',
  '.md',
  '.html',
  '.htm',
  '.csv',
  '.json',
  '.docx',
  '.xlsx',
  '.pptx'
];

export const ALL_DOC_MANIFEST = {
  id: 'doc-all',
  name: 'All PDF & Documents',
  category: 'PDF & Documents',
  description: 'Convert PDF, TXT, Markdown, HTML, CSV, JSON, and Office documents.',
  icon: 'pdf',
  acceptedExtensions: ALL_DOC_EXTENSIONS
};

export const DOC_TOOL_MANIFESTS = [
  {
    id: 'doc-pdf',
    name: 'PDF',
    category: 'PDF & Documents',
    description: 'Optimize, split, or convert PDFs and documents.',
    icon: 'pdf',
    acceptedExtensions: ['.pdf']
  },
  {
    id: 'doc-text',
    name: 'TXT / Markdown',
    category: 'PDF & Documents',
    description: 'Convert TXT and Markdown files to PDF or HTML.',
    icon: 'pdf',
    acceptedExtensions: ['.txt', '.md']
  },
  {
    id: 'doc-html',
    name: 'HTML',
    category: 'PDF & Documents',
    description: 'Convert HTML files to TXT or PDF.',
    icon: 'pdf',
    acceptedExtensions: ['.html', '.htm']
  },
  {
    id: 'doc-csv-json',
    name: 'CSV / JSON',
    category: 'PDF & Documents',
    description: 'Convert between CSV spreadsheets and JSON data, or export to PDF.',
    icon: 'pdf',
    acceptedExtensions: ['.csv', '.json']
  },
  {
    id: 'doc-office',
    name: 'Office (DOCX / XLSX / PPTX)',
    category: 'PDF & Documents',
    description: 'Convert Word, Excel, and PowerPoint files (requires LibreOffice on PATH for Office formats).',
    icon: 'pdf',
    acceptedExtensions: ['.docx', '.xlsx', '.pptx']
  }
];
