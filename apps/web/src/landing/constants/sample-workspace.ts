export interface SampleFile {
  name: string;
  kind: 'folder' | 'note';
  modified: string;
  size: string | null;
}

export const SAMPLE_RECENT: SampleFile[] = [
  { name: 'Product Launch', kind: 'folder', modified: '11/9/2026', size: null },
  { name: 'Interview Notes', kind: 'folder', modified: '11/8/2026', size: null },
  { name: 'Q3 Roadmap', kind: 'note', modified: '11/8/2026', size: '4 KB' },
  { name: 'Pricing Draft', kind: 'note', modified: '11/6/2026', size: '2 KB' },
  { name: 'Research', kind: 'folder', modified: '11/5/2026', size: null },
];

export const SAMPLE_FILES: SampleFile[] = [
  { name: 'Product Launch', kind: 'folder', modified: '11/9/2026', size: null },
  { name: 'Interview Notes', kind: 'folder', modified: '11/8/2026', size: null },
  { name: 'Q3 Roadmap', kind: 'note', modified: '11/8/2026', size: '4 KB' },
  { name: 'Research', kind: 'folder', modified: '11/5/2026', size: null },
  { name: 'Pricing Draft', kind: 'note', modified: '11/6/2026', size: '2 KB' },
  { name: 'Onboarding Script', kind: 'note', modified: '11/2/2026', size: '3 KB' },
];
