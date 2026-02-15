const MONTH_NAMES = [
  'Januar', 'Februar', 'März', 'April', 'Mai', 'Juni',
  'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'
];
const MAX_SIGNUPS = 10;

let currentYear;
let currentMonth;

const elMonth = document.getElementById('current-month');
const elEntries = document.getElementById('entries');
const elSlotsInfo = document.getElementById('slots-info');
const elForm = document.getElementById('form');
const elSubmitBtn = document.getElementById('submit-btn');
const elMessage = document.getElementById('message');
const elSignupForm = document.getElementById('signup-form');

function init() {
  const now = new Date();
  currentYear = now.getFullYear();
  currentMonth = now.getMonth() + 1;

  document.getElementById('prev-month').addEventListener('click', () => {
    changeMonth(-1);
  });
  document.getElementById('next-month').addEventListener('click', () => {
    changeMonth(1);
  });
  elForm.addEventListener('submit', handleSubmit);

  loadMonth();
}

function changeMonth(delta) {
  currentMonth += delta;
  if (currentMonth < 1) {
    currentMonth = 12;
    currentYear--;
  } else if (currentMonth > 12) {
    currentMonth = 1;
    currentYear++;
  }
  hideMessage();
  loadMonth();
}

async function loadMonth() {
  elMonth.textContent = `${MONTH_NAMES[currentMonth - 1]} ${currentYear}`;
  elEntries.innerHTML = '<div class="empty-row"><span></span><span>Laden...</span></div>';

  try {
    const res = await fetch(`/api/duties/${currentYear}/${currentMonth}`);
    const data = await res.json();
    renderEntries(data.signups || []);
  } catch {
    elEntries.innerHTML = '<div class="empty-row"><span></span><span>Fehler beim Laden.</span></div>';
    elSlotsInfo.textContent = '';
  }
}

function renderEntries(signups) {
  elEntries.innerHTML = '';

  if (signups.length === 0) {
    elEntries.innerHTML =
      '<div class="empty-row"><span></span><span>Noch keine Eintragungen vorhanden.</span></div>';
  } else {
    signups.forEach((entry, i) => {
      const row = document.createElement('div');
      row.className = 'entry-row';
      row.innerHTML = `
        <span class="col-nr">${i + 1}</span>
        <span class="col-name">${esc(entry.name)}</span>
        <span class="col-role">${esc(entry.role || '—')}</span>
        <span class="col-phone">${esc(entry.phone || '—')}</span>
        <span class="col-email">${esc(entry.email || '—')}</span>
        <button class="btn-delete" title="Eintrag löschen" data-id="${esc(entry.id)}">&times;</button>
      `;
      row.querySelector('.btn-delete').addEventListener('click', () => {
        deleteEntry(entry.id);
      });
      elEntries.appendChild(row);
    });
  }

  const remaining = MAX_SIGNUPS - signups.length;
  if (remaining <= 0) {
    elSlotsInfo.textContent = 'Alle 10 Plätze belegt.';
    elSlotsInfo.classList.add('full');
    elSignupForm.style.display = 'none';
  } else {
    elSlotsInfo.textContent = `${signups.length} von ${MAX_SIGNUPS} Plätzen belegt – noch ${remaining} frei.`;
    elSlotsInfo.classList.remove('full');
    elSignupForm.style.display = '';
  }
}

async function handleSubmit(e) {
  e.preventDefault();
  hideMessage();

  const name = document.getElementById('input-name').value.trim();
  const role = document.getElementById('input-role').value.trim();
  const phone = document.getElementById('input-phone').value.trim();
  const email = document.getElementById('input-email').value.trim();

  if (!name) return;

  elSubmitBtn.disabled = true;

  try {
    const res = await fetch(`/api/duties/${currentYear}/${currentMonth}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, role, phone, email })
    });

    if (!res.ok) {
      const err = await res.json();
      showMessage(err.error || 'Fehler beim Eintragen.', 'error');
      return;
    }

    elForm.reset();
    showMessage(`${name} wurde erfolgreich eingetragen.`, 'success');
    loadMonth();
  } catch {
    showMessage('Netzwerkfehler – bitte erneut versuchen.', 'error');
  } finally {
    elSubmitBtn.disabled = false;
  }
}

async function deleteEntry(id) {
  if (!confirm('Eintrag wirklich löschen?')) return;

  try {
    const res = await fetch(`/api/duties/${currentYear}/${currentMonth}/${id}`, {
      method: 'DELETE'
    });

    if (!res.ok) {
      const err = await res.json();
      showMessage(err.error || 'Fehler beim Löschen.', 'error');
      return;
    }

    showMessage('Eintrag gelöscht.', 'success');
    loadMonth();
  } catch {
    showMessage('Netzwerkfehler – bitte erneut versuchen.', 'error');
  }
}

function showMessage(text, type) {
  elMessage.textContent = text;
  elMessage.className = `message ${type}`;
  elMessage.hidden = false;
  setTimeout(() => {
    elMessage.hidden = true;
  }, 4000);
}

function hideMessage() {
  elMessage.hidden = true;
}

function esc(str) {
  const el = document.createElement('span');
  el.textContent = str;
  return el.innerHTML;
}

document.addEventListener('DOMContentLoaded', init);
