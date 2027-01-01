export const SOURCES = [
  { id: 'manual', label: 'Manual Entry', showBadge: false },
  { id: 'ai', label: 'Added by Fynn', showBadge: true },
  { id: 'fynn', label: 'Added by Fynn', showBadge: true },
  { id: 'ocr', label: 'Scanned from receipt', showBadge: true },
  { id: 'receipt', label: 'Scanned from receipt', showBadge: true },
  { id: 'sms', label: 'SMS detected', showBadge: true },
  { id: 'notification', label: 'Notification detected', showBadge: true },
  { id: 'voice', label: 'Voice entry', showBadge: true },
];

export const getSourceById = (id) => {
  return SOURCES.find((s) => s.id === id) || { id: 'manual', label: 'Manual Entry', showBadge: false };
};

export default SOURCES;
