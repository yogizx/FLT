const MONTHLY_REPORTS_API_BASE = 'http://localhost:3001';

const safeJson = async (response) => {
  try {
    return await response.json();
  } catch (_error) {
    return {};
  }
};

export const syncMonthlyReportsFromServer = async (uid) => {
  const response = await fetch(`${MONTHLY_REPORTS_API_BASE}/api/monthly-reports/sync`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ uid })
  });

  const payload = await safeJson(response);
  if (!response.ok) {
    throw new Error(payload?.message || 'Failed to synchronize monthly reports.');
  }
  return payload;
};

export const fetchMonthlyReportsFromServer = async (uid) => {
  const response = await fetch(`${MONTHLY_REPORTS_API_BASE}/api/monthly-reports/${uid}`);
  const payload = await safeJson(response);
  if (!response.ok) {
    throw new Error(payload?.message || 'Failed to fetch monthly reports.');
  }
  return payload;
};
