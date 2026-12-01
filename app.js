if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('./sw.js');
}

let db = JSON.parse(localStorage.getItem('salon_db_v2')) || {
  services: [
    { id: 1, name: 'Женская стрижка', price: 45, cost: 3 },
    { id: 2, name: 'Сложное окрашивание', price: 160, cost: 40 },
    { id: 3, name: 'Укладка', price: 35, cost: 2 }
  ],
  bookings: []
};

const monthNames = ['Январь', 'Февраль', 'Март', 'Апрель', 'Май', 'Июнь', 'Июль', 'Август', 'Сентябрь', 'Октябрь', 'Ноябрь', 'Декабрь'];
const now = new Date();
const todayStr = formatDate(now);
let viewYear = now.getFullYear();
let viewMonth = now.getMonth();
let selectedDate = todayStr;

function formatDate(d) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function formatReadableDate(dateStr) {
  const [y, m, d] = dateStr.split('-');
  return `${Number(d)} ${monthNames[Number(m) - 1].toLowerCase()}`;
}

function saveDB() {
  localStorage.setItem('salon_db_v2', JSON.stringify(db));
  renderAll();
}

function switchTab(tab, btn) {
  document.querySelectorAll('.tab-content').forEach(el => el.style.display = 'none');
  document.getElementById('tab-' + tab).style.display = 'block';
  document.querySelectorAll('.nav-btn').forEach(b => b.classList.remove('active'));
  btn.classList.add('active');
}

function changeMonth(delta) {
  viewMonth += delta;
  if (viewMonth > 11) { viewMonth = 0; viewYear++; }
  if (viewMonth < 0) { viewMonth = 11; viewYear--; }
  renderAll();
}

function renderCalendar() {
  document.getElementById('cal-month-title').innerText = `${monthNames[viewMonth]} ${viewYear}`;
  const grid = document.getElementById('calendar-grid');
  grid.innerHTML = '';

  const firstDay = new Date(viewYear, viewMonth, 1).getDay();
  const startOffset = firstDay === 0 ? 6 : firstDay - 1;
  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();

  for (let i = 0; i < startOffset; i++) {
    grid.innerHTML += `<div class="day empty"></div>`;
  }

  for (let d = 1; d <= daysInMonth; d++) {
    const dateStr = `${viewYear}-${String(viewMonth + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    const hasEvents = db.bookings.some(b => b.date === dateStr);
    const isToday = dateStr === todayStr;
    const isActive = dateStr === selectedDate;

    const cell = document.createElement('div');
    cell.className = `day ${isToday ? 'today' : ''} ${isActive ? 'active' : ''}`;
    cell.innerHTML = `<span>${d}</span>${hasEvents ? '<span class="day-dot"></span>' : ''}`;
    cell.onclick = () => { selectedDate = dateStr; closeBookingForm(); renderAll(); };
    grid.appendChild(cell);
  }
}

function openBookingForm(booking = null) {
  const form = document.getElementById('booking-form');
  form.style.display = 'block';
  if (booking) {
    document.getElementById('form-title').innerText = 'Редактировать запись';
    document.getElementById('edit-booking-id').value = booking.id;
    document.getElementById('book-time').value = booking.time;
    document.getElementById('book-client').value = booking.client;
    document.getElementById('book-service').value = booking.serviceId;
    document.getElementById('book-note').value = booking.note || '';
  } else {
    document.getElementById('form-title').innerText = 'Новая запись';
    document.getElementById('edit-booking-id').value = '';
    document.getElementById('book-time').value = '10:00';
    document.getElementById('book-client').value = '';
    document.getElementById('book-note').value = '';
  }
}

function closeBookingForm() {
  document.getElementById('booking-form').style.display = 'none';
}

function saveBooking() {
  const id = document.getElementById('edit-booking-id').value;
  const time = document.getElementById('book-time').value;
  const client = document.getElementById('book-client').value.trim();
  const serviceId = Number(document.getElementById('book-service').value);
  const note = document.getElementById('book-note').value.trim();

  if (!client || !serviceId) return alert('Введите имя клиента и выберите услугу');

  if (id) {
    const idx = db.bookings.findIndex(b => b.id === Number(id));
    if (idx !== -1) db.bookings[idx] = { ...db.bookings[idx], time, client, serviceId, note };
  } else {
    db.bookings.push({ id: Date.now(), date: selectedDate, time, client, serviceId, note });
  }

  closeBookingForm();
  saveDB();
}

function editBooking(id) {
  const booking = db.bookings.find(b => b.id === id);
  if (booking) openBookingForm(booking);
}

function askDeleteBooking(id) {
  if (confirmDeleteId === id) {
    db.bookings = db.bookings.filter(b => b.id !== id);
    confirmDeleteId = null;
    saveDB();
  } else {
    confirmDeleteId = id;
    renderAll();
    setTimeout(() => { if (confirmDeleteId === id) { confirmDeleteId = null; renderAll(); } }, 3000);
  }
}

function addService() {
  const name = document.getElementById('srv-name').value.trim();
  const price = Number(document.getElementById('srv-price').value);
  const cost = Number(document.getElementById('srv-cost').value) || 0;
  if (!name || !price) return alert('Укажите название и цену');

  db.services.push({ id: Date.now(), name, price, cost });
  document.getElementById('srv-name').value = '';
  document.getElementById('srv-price').value = '';
  document.getElementById('srv-cost').value = '';
  saveDB();
}

function askDeleteService(id) {
  if (confirmDeleteId === id) {
    db.services = db.services.filter(s => s.id !== id);
    confirmDeleteId = null;
    saveDB();
  } else {
    confirmDeleteId = id;
    renderAll();
    setTimeout(() => { if (confirmDeleteId === id) { confirmDeleteId = null; renderAll(); } }, 3000);
  }
}

function exportBackup() {
  const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(db));
  const a = document.createElement('a');
  a.href = dataStr;
  a.download = `salon_backup_${todayStr}.json`;
  a.click();
}

function renderAll() {
  renderCalendar();

  const todayBookings = db.bookings.filter(b => b.date === todayStr).sort((a,b) => a.time.localeCompare(b.time));
  document.getElementById('morning-summary').innerHTML = todayBookings.length
    ? `Сегодня записано клиентов: <b>${todayBookings.length}</b>.<br>Первый визит в <b>${todayBookings[0].time}</b> (${todayBookings[0].client}).`
    : 'На сегодня записей пока нет — можно спокойно выпить кофе.';

  document.getElementById('selected-date-title').innerText = `Записи на ${formatReadableDate(selectedDate)}`;
  const dayBookings = db.bookings.filter(b => b.date === selectedDate).sort((a,b) => a.time.localeCompare(b.time));
  
  document.getElementById('bookings-list').innerHTML = dayBookings.map(b => {
     const isConfirming = confirmDeleteId === b.id;
    return `
      <div class="booking-item">
        <div class="booking-info">
          <div><span class="booking-time">${b.time}</span><span class="booking-client">${b.client}</span></div>
          <div class="booking-sub">${srv.name} • ${srv.price} р.</div>
          ${b.note ? `<div class="booking-note">${b.note}</div>` : ''}
        </div>
        <div class="actions">
          <button class="act-btn" onclick="editBooking(${b.id})">✏️</button>
          <button class="act-btn" style="${isConfirming ? 'background:#fee2e2;color:#dc2626;font-weight:600;' : ''}" onclick="askDeleteBooking(${b.id})">
            ${isConfirming ? 'Точно?' : '🗑️'}
          </button>
        </div>
      </div>
    `;
  }).join('') || '<p class="hint">На этот день записей нет.</p>';

  document.getElementById('book-service').innerHTML = db.services.map(s => `<option value="${s.id}">${s.name} (${s.price} р.)</option>`).join('');
  document.getElementById('services-list').innerHTML = db.services.map(s => `
    <div class="booking-item">
      <div class="booking-info">
        <div class="booking-client" style="margin:0;">${s.name}</div>
        <div class="booking-sub">Цена: <b>${s.price} р.</b> | Расходники: ${s.cost} р.</div>
      </div>
      <button class="act-btn" onclick="deleteService(${s.id})">🗑️</button>
    </div>
  `).join('');

  const monthPrefix = `${viewYear}-${String(viewMonth + 1).padStart(2, '0')}`;
    document.getElementById('finance-month-title').innerText = `${monthNames[viewMonth]} ${viewYear}`;
    
    let mIncome = 0, mExpense = 0, mCount = 0;
    db.bookings.filter(b => b.date.startsWith(monthPrefix)).forEach(b => {
      const srv = db.services.find(s => s.id === b.serviceId);
      if (srv) { mIncome += srv.price; mExpense += srv.cost; mCount++; }
    });

    document.getElementById('finance-stats').innerHTML = `
      <div class="stat-row"><span>Клиентов за месяц:</span><b>${mCount}</b></div>
      <div class="stat-row"><span>Выручка:</span><b>${mIncome} р.</b></div>
      <div class="stat-row"><span>Себестоимость расходников:</span><b style="color:var(--danger)">−${mExpense} р.</b></div>
      <div class="stat-row"><span>Чистая прибыль:</span><b style="color:var(--success); font-size:18px;">${mIncome - mExpense} р.</b></div>
    `;
  
  const yearPrefix = `${viewYear}-`;
    document.getElementById('finance-year-title').innerText = `Итоги за ${viewYear} год`;

    let yIncome = 0, yExpense = 0, yCount = 0;
    db.bookings.filter(b => b.date.startsWith(yearPrefix)).forEach(b => {
      const srv = db.services.find(s => s.id === b.serviceId);
      if (srv) { yIncome += srv.price; yExpense += srv.cost; yCount++; }
    });

    document.getElementById('finance-year-stats').innerHTML = `
      <div class="stat-row"><span>Клиентов за год:</span><b>${yCount}</b></div>
      <div class="stat-row"><span>Годовая выручка:</span><b>${yIncome} р.</b></div>
      <div class="stat-row"><span>Расходники за год:</span><b style="color:var(--danger)">−${yExpense} р.</b></div>
      <div class="stat-row"><span>Чистая прибыль за год:</span><b style="color:var(--success); font-size:18px;">${yIncome - yExpense} р.</b></div>
    `;

renderAll();
