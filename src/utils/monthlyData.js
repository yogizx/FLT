export const MONTHLY_REPORT_VERSION = 1;

export const createEmptyMonthlyFormData = () => ({
  drainers: Array(20).fill(''),
  nurturers: Array(20).fill(''),
  limitingBeliefs: Array(9).fill(''),
  gratitudes: Array(10).fill(''),
  achievements: Array(3).fill(''),
  kindness: '',
  monthlyTheme: '',
  thoughtTransformation: Array.from({ length: 3 }, () => ({ old: '', new: '' })),
  helpContacts: Array.from({ length: 3 }, () => ({ name: '', reason: '', deadline: '' })),
  isSubmitted: false
});

const withFixedLengthStrings = (value, length) => {
  if (!Array.isArray(value)) return Array(length).fill('');
  return Array.from({ length }, (_, index) => String(value[index] || ''));
};

const withFixedLengthObjects = (value, length, template) => {
  if (!Array.isArray(value)) {
    return Array.from({ length }, () => ({ ...template }));
  }

  return Array.from({ length }, (_, index) => {
    const raw = value[index] && typeof value[index] === 'object' ? value[index] : {};
    return Object.keys(template).reduce((acc, key) => {
      acc[key] = String(raw[key] || '');
      return acc;
    }, {});
  });
};

export const normalizeMonthlyFormData = (raw = {}) => {
  const defaults = createEmptyMonthlyFormData();
  return {
    ...defaults,
    drainers: withFixedLengthStrings(raw.drainers, defaults.drainers.length),
    nurturers: withFixedLengthStrings(raw.nurturers, defaults.nurturers.length),
    limitingBeliefs: withFixedLengthStrings(raw.limitingBeliefs, defaults.limitingBeliefs.length),
    gratitudes: withFixedLengthStrings(raw.gratitudes, defaults.gratitudes.length),
    achievements: withFixedLengthStrings(raw.achievements, defaults.achievements.length),
    kindness: String(raw.kindness || ''),
    monthlyTheme: String(raw.monthlyTheme || ''),
    thoughtTransformation: withFixedLengthObjects(raw.thoughtTransformation, defaults.thoughtTransformation.length, { old: '', new: '' }),
    helpContacts: withFixedLengthObjects(raw.helpContacts, defaults.helpContacts.length, { name: '', reason: '', deadline: '' }),
    isSubmitted: Boolean(raw.isSubmitted)
  };
};

export const getMonthKey = (date = new Date()) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  return `${year}-${month}`;
};

export const getMonthLabelFromKey = (monthKey) => {
  if (!monthKey || typeof monthKey !== 'string') return 'Unknown Month';
  const [year, month] = monthKey.split('-').map(Number);
  if (!year || !month) return 'Unknown Month';
  const parsedDate = new Date(year, month - 1, 1);
  return parsedDate.toLocaleString('en-US', { month: 'long', year: 'numeric' });
};

export const getMonthKeyFromDateString = (value) => {
  if (!value) return null;
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return null;
  return getMonthKey(parsed);
};

const hasAnyContent = (value) => {
  if (!value) return false;
  if (typeof value === 'string') return value.trim().length > 0;
  if (Array.isArray(value)) return value.some((item) => hasAnyContent(item));
  if (typeof value === 'object') return Object.values(value).some((item) => hasAnyContent(item));
  return false;
};

export const hasMonthlyContent = (formData) => hasAnyContent(formData);

export const createMonthlyArchiveRecord = (sourceData, monthKey) => {
  const normalized = normalizeMonthlyFormData(sourceData);
  return {
    monthKey,
    monthLabel: getMonthLabelFromKey(monthKey),
    reportVersion: MONTHLY_REPORT_VERSION,
    ...normalized
  };
};

export const sortMonthlyReports = (reports = []) => {
  return [...reports].sort((a, b) => {
    const aKey = a?.monthKey || '';
    const bKey = b?.monthKey || '';
    return bKey.localeCompare(aKey);
  });
};
