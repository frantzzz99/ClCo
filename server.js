const express = require('express');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;
const DATA_DIR = path.join(__dirname, 'data');
const MAX_SIGNUPS_PER_MONTH = 10;

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// Ensure data directory exists
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

function getDataFilePath(year, month) {
  const m = String(month).padStart(2, '0');
  return path.join(DATA_DIR, `${year}-${m}.json`);
}

function loadMonth(year, month) {
  const filePath = getDataFilePath(year, month);
  if (fs.existsSync(filePath)) {
    return JSON.parse(fs.readFileSync(filePath, 'utf-8'));
  }
  return { year: Number(year), month: Number(month), signups: [] };
}

function saveMonth(year, month, data) {
  const filePath = getDataFilePath(year, month);
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf-8');
}

// GET /api/duties/:year/:month — Einträge für einen Monat abrufen
app.get('/api/duties/:year/:month', (req, res) => {
  const { year, month } = req.params;
  const data = loadMonth(year, month);
  res.json(data);
});

// POST /api/duties/:year/:month — Neuen Eintrag hinzufügen
app.post('/api/duties/:year/:month', (req, res) => {
  const { year, month } = req.params;
  const { name, role, phone, email } = req.body;

  if (!name || !name.trim()) {
    return res.status(400).json({ error: 'Name ist erforderlich.' });
  }

  const data = loadMonth(year, month);

  if (data.signups.length >= MAX_SIGNUPS_PER_MONTH) {
    return res.status(409).json({
      error: `Maximale Anzahl von ${MAX_SIGNUPS_PER_MONTH} Eintragungen für diesen Monat erreicht.`
    });
  }

  const duplicate = data.signups.find(
    (s) => s.name.toLowerCase() === name.trim().toLowerCase()
  );
  if (duplicate) {
    return res.status(409).json({
      error: `${name.trim()} ist bereits für diesen Monat eingetragen.`
    });
  }

  const entry = {
    id: Date.now().toString(36) + Math.random().toString(36).slice(2, 7),
    name: name.trim(),
    role: (role || '').trim(),
    phone: (phone || '').trim(),
    email: (email || '').trim(),
    createdAt: new Date().toISOString()
  };

  data.signups.push(entry);
  saveMonth(year, month, data);

  res.status(201).json(entry);
});

// DELETE /api/duties/:year/:month/:id — Eintrag entfernen
app.delete('/api/duties/:year/:month/:id', (req, res) => {
  const { year, month, id } = req.params;
  const data = loadMonth(year, month);

  const index = data.signups.findIndex((s) => s.id === id);
  if (index === -1) {
    return res.status(404).json({ error: 'Eintrag nicht gefunden.' });
  }

  const removed = data.signups.splice(index, 1)[0];
  saveMonth(year, month, data);

  res.json({ message: 'Eintrag gelöscht.', removed });
});

app.listen(PORT, () => {
  console.log(`Theater-Direktionsdienst-Tool läuft auf http://localhost:${PORT}`);
});
