if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('./sw.js');
}

var db = JSON.parse(localStorage.getItem('salon_db_v2')) || {
  services: [
    { id: 1, name: 'Женская стрижка', price: 45, cost: 3 },
    { id: 2, name: 'Сложное окрашивание', price: 160, cost: 40 },
    { id: 3, name: 'Укладка', price: 35, cost: 2 }
  ],
  bookings: []
};

var monthNames = ['Январь', 'Февраль', 'Март', 'Апрель', 'Май', 'Июнь', 'Июль', 'Август', 'Сентябрь', 'Октябрь', 'Ноябрь', 'Декабрь'];
var now = new Date();
var todayStr = formatDate(now);
var viewYear = now.getFullYear();
var viewMonth = now.getMonth();
var selectedDate = todayStr;
var confirmDeleteId = null;

function formatDate(d) {
  var m = String(d.getMonth() + 1).padStart(2, '0');
  var day = String(d.getDate()).padStart(2, '0');
  return d.getFullYear() + '-' + m + '-' + day;
}

function formatReadableDate(dateStr) {
  var parts = dateStr.split('-');
  return Number(parts[2]) + ' ' + monthNames[Number(parts[1]) - 1].toLowerCase();
}

function saveDB() {
  localStorage.setItem('salon_db_v2', JSON.stringify(db));
  renderAll();
}

function switchTab(tab, btn) {
  document.querySelectorAll('.tab-content').forEach(function(el) { el.style.display = 'none'; });
  document.getElementById('tab-' + tab).style.display = 'block';
  document.querySelectorAll('.nav-btn').forEach(function(b) { b.classList.remove('active'); });
  btn.classList.add('active');
}

function changeMonth(delta) {
  viewMonth += delta;
  if (viewMonth > 11) { viewMonth = 0; viewYear++; }
  if (viewMonth < 0) { viewMonth = 11; viewYear--; }
  renderAll();
}

function renderCalendar() {
  document.getElementById('cal-month-title').innerText = monthNames[viewMonth] + ' ' + viewYear;
  var grid = document.getElementById('calendar-grid');
  grid.innerHTML = '';

  var firstDay = new Date(viewYear, viewMonth, 1).getDay();
  var startOffset = firstDay === 0 ? 6 : firstDay - 1;
  var daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();

  for (var i = 0; i < startOffset; i++) {
    grid.innerHTML += '<div class="day empty"></div>';
  }

  for (var d = 1; d <= daysInMonth; d++) {
    (function(dayNum) {
      var mStr = String(viewMonth + 1).padStart(2, '0');
      var dStr = String(dayNum).padStart(2, '0');
      var dateStr = viewYear + '-' + mStr + '-' + dStr;
      var hasEvents = db.bookings.some(function(b) { return b.date === dateStr; });
      var isToday = dateStr === todayStr;
      var isActive = dateStr === selectedDate;

      var cell = document.createElement('div');
      cell.className = 'day' + (isToday ? ' today' : '') + (isActive ? ' active' : '');
      cell.innerHTML = '<span>' + dayNum + '</span>' + (hasEvents ? '<span class="day-dot"></span>' : '');
      cell.onclick = function() { selectedDate = dateStr; closeBookingForm(); renderAll(); };
      grid.appendChild(cell);
    })(d);
  }
}

function openBookingForm(booking) {
  var form = document.getElementById('booking-form');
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
  var id = document.getElementById('edit-booking-id').value;
  var time = document.getElementById('book-time').value;
  var client = document.getElementById('book-client').value.trim();
  var serviceId = Number(document.getElementById('book-service').value);
  var note = document.getElementById('book-note').value.trim();

  if (!client || !serviceId) return alert('Введите имя клиента и выберите услугу');

  if (id) {
    var idx = db.bookings.findIndex(function(b) { return b.id === Number(id); });
    if (idx !== -1) {
      db.bookings[idx].time = time;
      db.bookings[idx].client = client;
      db.bookings[idx].serviceId = serviceId;
      db.bookings[idx].note = note;
    }
  } else {
    db.bookings.push({ id: Date.now(), date: selectedDate, time: time, client: client, serviceId: serviceId, note: note });
  }

  closeBookingForm();
  saveDB();
}

function editBooking(id) {
  var booking = db.bookings.find(function(b) { return b.id === id; });
  if (booking) openBookingForm(booking);
}

function askDeleteBooking(id) {
  if (confirmDeleteId === id) {
    db.bookings = db.bookings.filter(function(b) { return b.id !== id; });
    confirmDeleteId = null;
    saveDB();
  } else {
    confirmDeleteId = id;
    renderAll();
    setTimeout(function() { if (confirmDeleteId === id) { confirmDeleteId = null; renderAll(); } }, 3000);
  }
}

function saveService() {
  var id = document.getElementById('edit-service-id').value;
  var name = document.getElementById('srv-name').value.trim();
  var materials = document.getElementById('srv-materials').value.trim();
  var grams = document.getElementById('srv-grams').value.trim();
  var price = Number(document.getElementById('srv-price').value);
  var cost = Number(document.getElementById('srv-cost').value) || 0;

  if (!name || !price) return alert('Укажите название услуги и цену');

  if (id) {
    var idx = db.services.findIndex(function(s) { return s.id === Number(id); });
    if (idx !== -1) {
      db.services[idx].name = name;
      db.services[idx].materials = materials;
      db.services[idx].grams = grams;
      db.services[idx].price = price;
      db.services[idx].cost = cost;
    }
  } else {
    db.services.push({ id: Date.now(), name: name, materials: materials, grams: grams, price: price, cost: cost });
  }

  resetServiceForm();
  saveDB();
}

function editService(id) {
  var srv = db.services.find(function(s) { return s.id === id; });
  if (!srv) return;

  document.getElementById('srv-form-title').innerText = 'Редактировать услугу';
  document.getElementById('edit-service-id').value = srv.id;
  document.getElementById('srv-name').value = srv.name;
  document.getElementById('srv-materials').value = srv.materials || '';
  document.getElementById('srv-grams').value = srv.grams || '';
  document.getElementById('srv-price').value = srv.price;
  document.getElementById('srv-cost').value = srv.cost;

  document.getElementById('srv-submit-btn').innerText = 'Сохранить';
  document.getElementById('srv-cancel-btn').style.display = 'block';
  document.getElementById('service-form-box').scrollIntoView({ behavior: 'smooth' });
}

function resetServiceForm() {
  document.getElementById('srv-form-title').innerText = 'Добавить услугу';
  document.getElementById('edit-service-id').value = '';
  document.getElementById('srv-name').value = '';
  document.getElementById('srv-materials').value = '';
  document.getElementById('srv-grams').value = '';
  document.getElementById('srv-price').value = '';
  document.getElementById('srv-cost').value = '';

  document.getElementById('srv-submit-btn').innerText = '+ Добавить в прайс';
  document.getElementById('srv-cancel-btn').style.display = 'none';
}

function askDeleteService(id) {
  if (confirmDeleteId === id) {
    db.services = db.services.filter(function(s) { return s.id !== id; });
    confirmDeleteId = null;
    saveDB();
  } else {
    confirmDeleteId = id;
    renderAll();
    setTimeout(function() { if (confirmDeleteId === id) { confirmDeleteId = null; renderAll(); } }, 3000);
  }
}

function saveMonthlyExpenses() {
  if (!db.expenses) db.expenses = {};
  var monthPrefix = viewYear + '-' + String(viewMonth + 1).padStart(2, '0');
  db.expenses[monthPrefix] = {
    rent: Number(document.getElementById('exp-rent').value) || 0,
    utility: Number(document.getElementById('exp-utility').value) || 0,
    tax: Number(document.getElementById('exp-tax').value) || 0
  };
  localStorage.setItem('salon_db_v2', JSON.stringify(db));
  renderFinanceOnly();
}
function importBackup(event) {
  var file = event.target.files[0];
  if (!file) return;

  var reader = new FileReader();
  reader.onload = function(e) {
    try {
      var parsed = JSON.parse(e.target.result);
      if (parsed && Array.isArray(parsed.services) && Array.isArray(parsed.bookings)) {
        db = parsed;
        if (!db.expenses) db.expenses = {};
        saveDB();
        alert('База данных успешно восстановлена!');
      } else {
        alert('Ошибка: выбран неверный файл резервной копии.');
      }
    } catch (err) {
      alert('Не удалось прочитать файл. Убедитесь, что это резервная копия .json');
    }
    event.target.value = '';
  };
  reader.readAsText(file);
}

function exportBackup() {
  var dataStr = 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(db));
  var a = document.createElement('a');
  a.href = dataStr;
  a.download = 'salon_backup_' + todayStr + '.json';
  a.click();
}

function renderAll() {
  renderCalendar();

var currentNow = new Date();
  var hour = currentNow.getHours();
  var greeting = 'Доброй ночи!';
  if (hour >= 5 && hour < 12) greeting = 'Доброе утро!';
  else if (hour >= 12 && hour < 18) greeting = 'Добрый день!';
  else if (hour >= 18 && hour < 23) greeting = 'Добрый вечер!';

  var titleEl = document.getElementById('morning-title');
  if (titleEl) titleEl.innerText = greeting;

  var currentTimeStr = String(hour).padStart(2, '0') + ':' + String(currentNow.getMinutes()).padStart(2, '0');
  var todayBookings = db.bookings.filter(function(b) { return b.date === todayStr; }).sort(function(a, b) { return a.time.localeCompare(b.time); });
  var summaryEl = document.getElementById('morning-summary');

  if (todayBookings.length > 0) {
    var nextBooking = todayBookings.find(function(b) { return b.time > currentTimeStr; });
    var visitText = '';

    if (nextBooking) {
      var isFirst = (nextBooking.id === todayBookings[0].id);
      var label = isFirst ? 'Первый визит в ' : 'Следующий клиент в ';
      visitText = label + '<b>' + nextBooking.time + '</b> (' + nextBooking.client + ').';
    } else {
      visitText = 'На сегодня все клиенты уже приняты!';
    }

    summaryEl.innerHTML = 'Сегодня записано клиентов: <b>' + todayBookings.length + '</b>.<br>' + visitText;
  } else {
    summaryEl.innerHTML = 'На сегодня записей пока нет — можно спокойно отдохнуть.';
  }

  document.getElementById('selected-date-title').innerText = 'Записи на ' + formatReadableDate(selectedDate);
  var dayBookings = db.bookings.filter(function(b) { return b.date === selectedDate; }).sort(function(a, b) { return a.time.localeCompare(b.time); });

  var bookingsHtml = dayBookings.map(function(b) {
    var srv = db.services.find(function(s) { return s.id === b.serviceId; }) || { name: 'Удаленная услуга', price: 0, cost: 0 };
    var totalPrice = Number(srv.price || 0) + Number(srv.cost || 0);
    var isConfirming = confirmDeleteId === b.id;
    var delStyle = isConfirming ? 'background:#fee2e2;color:#dc2626;font-weight:600;' : '';
    var delText = isConfirming ? 'Точно?' : '🗑️';
    var noteHtml = b.note ? '<div class="booking-note">' + b.note + '</div>' : '';

    return '<div class="booking-item">' +
      '<div class="booking-info">' +
        '<div><span class="booking-time">' + b.time + '</span><span class="booking-client">' + b.client + '</span></div>' +
        '<div class="booking-sub">' + srv.name + ' • ' + totalPrice + ' р.</div>' +
        noteHtml +
      '</div>' +
      '<div class="actions">' +
        '<button class="act-btn" onclick="editBooking(' + b.id + ')">✏️</button>' +
        '<button class="act-btn" style="' + delStyle + '" onclick="askDeleteBooking(' + b.id + ')">' + delText + '</button>' +
      '</div>' +
    '</div>';
  }).join('');

  document.getElementById('bookings-list').innerHTML = bookingsHtml || '<p class="hint">На этот день записей нет.</p>';

  document.getElementById('book-service').innerHTML = db.services.map(function(s) {
    var total = Number(s.price || 0) + Number(s.cost || 0);
    return '<option value="' + s.id + '">' + s.name + ' (' + total + ' р.)</option>';
  }).join('');

   document.getElementById('services-list').innerHTML = db.services.map(function(s) {
    var isConfirming = confirmDeleteId === s.id;
    var delStyle = isConfirming ? 'background:#fee2e2;color:#dc2626;font-weight:600;' : '';
    var delText = isConfirming ? 'Точно?' : '🗑️';
    var total = Number(s.price || 0) + Number(s.cost || 0);
    var matInfo = '';
    if (s.materials || s.grams) {
      var gramsText = s.grams ? ' (' + s.grams + ' г)' : '';
      matInfo = '<div class="booking-note">Расходник: ' + (s.materials || 'материал') + gramsText + '</div>';
    }

    return '<div class="booking-item">' +
      '<div class="booking-info">' +
        '<div class="booking-client" style="margin:0;">' + s.name + ' — <b>' + total + ' р.</b></div>' +
        '<div class="booking-sub">Работа: ' + s.price + ' р. + Расходники: ' + s.cost + ' р.</div>' +
        matInfo +
      '</div>' +
      '<div class="actions">' +
        '<button class="act-btn" onclick="editService(' + s.id + ')">✏️</button>' +
        '<button class="act-btn" style="' + delStyle + '" onclick="askDeleteService(' + s.id + ')">' + delText + '</button>' +
      '</div>' +
    '</div>';
  }).join('');

   renderFinanceOnly();
}

function renderFinanceOnly() {
  if (!db.expenses) db.expenses = {};
  var monthPrefix = viewYear + '-' + String(viewMonth + 1).padStart(2, '0');

  var finMonthTitle = document.getElementById('finance-month-title');
  if (finMonthTitle) finMonthTitle.innerText = monthNames[viewMonth] + ' ' + viewYear;

  var expTitle = document.getElementById('fixed-expenses-title');
  if (expTitle) expTitle.innerText = 'Расходы: ' + monthNames[viewMonth].toLowerCase() + ' ' + viewYear;

  // Заполняем поля расходов для выбранного месяца (если не в фокусе)
  var curExp = db.expenses[monthPrefix] || { rent: 0, utility: 0, tax: 0 };
  var rentEl = document.getElementById('exp-rent');
  var utilEl = document.getElementById('exp-utility');
  var taxEl = document.getElementById('exp-tax');

  if (rentEl && document.activeElement !== rentEl) rentEl.value = curExp.rent || '';
  if (utilEl && document.activeElement !== utilEl) utilEl.value = curExp.utility || '';
  if (taxEl && document.activeElement !== taxEl) taxEl.value = curExp.tax || '';

  var mFixed = Number(curExp.rent || 0) + Number(curExp.utility || 0) + Number(curExp.tax || 0);

  var mIncome = 0, mMatExpense = 0, mCount = 0;
  db.bookings.filter(function(b) { return b.date.startsWith(monthPrefix); }).forEach(function(b) {
    var srv = db.services.find(function(s) { return s.id === b.serviceId; });
    if (srv) {
      var work = Number(srv.price || 0);
      var mat = Number(srv.cost || 0);
      mIncome += (work + mat);
      mMatExpense += mat;
      mCount++;
    }
  });

  var mNetProfit = mIncome - mMatExpense - mFixed;

  var finStats = document.getElementById('finance-stats');
  if (finStats) {
    finStats.innerHTML =
      '<div class="stat-row"><span>Клиентов за месяц:</span><b>' + mCount + '</b></div>' +
      '<div class="stat-row"><span>Выручка:</span><b>' + mIncome + ' р.</b></div>' +
      '<div class="stat-row"><span>Расходники:</span><b style="color:var(--danger)">−' + mMatExpense + ' р.</b></div>' +
      '<div class="stat-row"><span>Аренда, коммуналка, налог:</span><b style="color:var(--danger)">−' + mFixed + ' р.</b></div>' +
      '<div class="stat-row"><span>Итоговый доход за месяц:</span><b style="color:var(--success); font-size:18px;">' + mNetProfit + ' р.</b></div>';
  }

  // Годовые итоги
  var yearPrefix = viewYear + '-';
  var finYearTitle = document.getElementById('finance-year-title');
  if (finYearTitle) finYearTitle.innerText = 'Итоги за ' + viewYear + ' год';

  var yIncome = 0, yMatExpense = 0, yCount = 0;
  db.bookings.filter(function(b) { return b.date.startsWith(yearPrefix); }).forEach(function(b) {
    var srv = db.services.find(function(s) { return s.id === b.serviceId; });
    if (srv) {
      var work = Number(srv.price || 0);
      var mat = Number(srv.cost || 0);
      yIncome += (work + mat);
      yMatExpense += mat;
      yCount++;
    }
  });

  var yFixed = 0;
  Object.keys(db.expenses).forEach(function(mKey) {
    if (mKey.startsWith(yearPrefix)) {
      var item = db.expenses[mKey];
      yFixed += (Number(item.rent || 0) + Number(item.utility || 0) + Number(item.tax || 0));
    }
  });

  var yNetProfit = yIncome - yMatExpense - yFixed;

  var finYearStats = document.getElementById('finance-year-stats');
  if (finYearStats) {
    finYearStats.innerHTML =
      '<div class="stat-row"><span>Клиентов за год:</span><b>' + yCount + '</b></div>' +
      '<div class="stat-row"><span>Годовая выручка:</span><b>' + yIncome + ' р.</b></div>' +
      '<div class="stat-row"><span>Расходники за год:</span><b style="color:var(--danger)">−' + yMatExpense + ' р.</b></div>' +
      '<div class="stat-row"><span>Аренда, коммуналка, налог:</span><b style="color:var(--danger)">−' + yFixed + ' р.</b></div>' +
      '<div class="stat-row"><span>Чистая прибыль за год:</span><b style="color:var(--success); font-size:18px;">' + yNetProfit + ' р.</b></div>';
  }
}

renderAll();
