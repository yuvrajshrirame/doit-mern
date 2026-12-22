/**
 * Import / Export utilities for habits data
 * Supports JSON and CSV
 */

// ── EXPORT ─────────────────────────────────────────────────────────────────

export const exportJSON = (habits) => {
  const payload = {
    exportedAt: new Date().toISOString(),
    version: 1,
    habits: habits.map(h => ({
      title:    h.title,
      category: h.category,
      duration: h.duration,
      streak:   h.streak,
      history:  h.history || {},
      createdAt: h.createdAt,
    })),
  };
  downloadFile(
    JSON.stringify(payload, null, 2),
    `doit-export-${todaySlug()}.json`,
    'application/json'
  );
};

export const exportCSV = (habits) => {
  const rows = [['title', 'category', 'duration', 'streak', 'totalCompletions', 'createdAt']];
  habits.forEach(h => {
    rows.push([
      csvEscape(h.title),
      csvEscape(h.category),
      h.duration ?? '',
      h.streak ?? 0,
      Object.keys(h.history || {}).length,
      h.createdAt ? new Date(h.createdAt).toISOString() : '',
    ]);
  });
  const csv = rows.map(r => r.join(',')).join('\n');
  downloadFile(csv, `doit-export-${todaySlug()}.csv`, 'text/csv');
};

// ── IMPORT ─────────────────────────────────────────────────────────────────

/**
 * Parse an imported file (JSON or CSV) and return an array of partial habit objects
 * ready to be passed to `addHabit`.
 * Returns { habits: [], error: string|null }
 */
export const parseImportFile = async (file) => {
  const text = await file.text();
  const ext = file.name.split('.').pop().toLowerCase();

  try {
    if (ext === 'json') {
      return parseJSON(text);
    } else if (ext === 'csv') {
      return parseCSV(text);
    } else {
      return { habits: [], error: 'Unsupported file type. Please use .json or .csv' };
    }
  } catch (err) {
    return { habits: [], error: `Parse error: ${err.message}` };
  }
};

const parseJSON = (text) => {
  const data = JSON.parse(text);
  // Support our own export format or a plain array
  const raw = Array.isArray(data) ? data : (data.habits || []);
  const habits = raw.map(h => ({
    title:    String(h.title || 'Untitled'),
    category: String(h.category || 'Other'),
    duration: parseInt(h.duration) || 15,
    history:  h.history || {},
    streak:   parseInt(h.streak) || 0,
  }));
  return { habits, error: null };
};

const parseCSV = (text) => {
  const lines = text.trim().split('\n').filter(Boolean);
  if (lines.length < 2) return { habits: [], error: 'CSV has no data rows.' };
  const headers = lines[0].split(',').map(h => h.trim().toLowerCase());
  const habits = lines.slice(1).map(line => {
    const cols = line.split(',');
    const row = Object.fromEntries(headers.map((h, i) => [h, (cols[i] || '').trim()]));
    return {
      title:    row.title    || 'Untitled',
      category: row.category || 'Other',
      duration: parseInt(row.duration) || 15,
      streak:   0,
      history:  {},
    };
  });
  return { habits, error: null };
};

// ── Helpers ────────────────────────────────────────────────────────────────

const csvEscape = (val) => {
  const str = String(val ?? '');
  return str.includes(',') || str.includes('"') || str.includes('\n')
    ? `"${str.replace(/"/g, '""')}"`
    : str;
};

const todaySlug = () => new Date().toISOString().split('T')[0];

const downloadFile = (content, filename, mimeType) => {
  const blob = new Blob([content], { type: mimeType });
  const url  = URL.createObjectURL(blob);
  const a    = document.createElement('a');
  a.href     = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
};
