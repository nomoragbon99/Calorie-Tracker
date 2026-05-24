/**
 * CalorieFlow — Smart Calorie Tracker
 * Pure Vanilla JS with localStorage persistence
 */

;(function () {
  'use strict';

  // ===== Constants =====
  const STORAGE_KEYS = {
    ENTRIES: 'calorieflow_entries',
    SETTINGS: 'calorieflow_settings',
  };

  const DEFAULT_SETTINGS = {
    dailyGoal: 2000,
    proteinGoal: 150,
    carbsGoal: 250,
    fatGoal: 65,
  };

  const CATEGORIES = ['breakfast', 'lunch', 'dinner', 'snacks', 'exercise'];
  const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const MONTH_NAMES = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December',
  ];

  // ===== State =====
  let currentDate = new Date();
  let settings = { ...DEFAULT_SETTINGS };
  let editingEntryId = null;

  // ===== Utility Helpers =====
  function formatDateKey(date) {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }

  function formatDateDisplay(date) {
    return `${MONTH_NAMES[date.getMonth()]} ${date.getDate()}, ${date.getFullYear()}`;
  }

  function isSameDay(a, b) {
    return a.getFullYear() === b.getFullYear()
      && a.getMonth() === b.getMonth()
      && a.getDate() === b.getDate();
  }

  function isToday(date) {
    return isSameDay(date, new Date());
  }

  function generateId() {
    return Date.now().toString(36) + Math.random().toString(36).substr(2, 6);
  }

  // ===== localStorage Helpers =====
  function loadEntries() {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.ENTRIES);
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  }

  function saveEntries(entries) {
    localStorage.setItem(STORAGE_KEYS.ENTRIES, JSON.stringify(entries));
  }

  function loadSettings() {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.SETTINGS);
      if (raw) {
        settings = { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
      }
    } catch {
      settings = { ...DEFAULT_SETTINGS };
    }
  }

  function saveSettings() {
    localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(settings));
  }

  // ===== Entry CRUD =====
  function getEntriesForDate(dateKey) {
    const all = loadEntries();
    return all[dateKey] || [];
  }

  function addEntry(dateKey, entry) {
    const all = loadEntries();
    if (!all[dateKey]) all[dateKey] = [];
    all[dateKey].push(entry);
    saveEntries(all);
  }

  function updateEntry(dateKey, entryId, updatedData) {
    const all = loadEntries();
    if (!all[dateKey]) return;
    const idx = all[dateKey].findIndex((e) => e.id === entryId);
    if (idx !== -1) {
      all[dateKey][idx] = { ...all[dateKey][idx], ...updatedData };
      saveEntries(all);
    }
  }

  function deleteEntry(dateKey, entryId) {
    const all = loadEntries();
    if (!all[dateKey]) return;
    all[dateKey] = all[dateKey].filter((e) => e.id !== entryId);
    if (all[dateKey].length === 0) delete all[dateKey];
    saveEntries(all);
  }

  // ===== DOM References =====
  const $ = (id) => document.getElementById(id);

  const dom = {
    dateLabel: $('date-label'),
    dateFull: $('date-full'),
    btnPrevDay: $('btn-prev-day'),
    btnNextDay: $('btn-next-day'),
    ringProgress: $('ring-progress'),
    ringConsumed: $('ring-consumed'),
    ringGoal: $('ring-goal'),
    statRemainingVal: $('stat-remaining-val'),
    statBurnedVal: $('stat-burned-val'),
    statNetVal: $('stat-net-val'),
    valProtein: $('val-protein'),
    valCarbs: $('val-carbs'),
    valFat: $('val-fat'),
    barProtein: $('bar-protein'),
    barCarbs: $('bar-carbs'),
    barFat: $('bar-fat'),
    weeklyChart: $('weekly-chart'),
    btnAddMeal: $('btn-add-meal'),
    modalOverlay: $('modal-overlay'),
    btnCloseModal: $('btn-close-modal'),
    formAddMeal: $('form-add-meal'),
    inputName: $('input-name'),
    inputCalories: $('input-calories'),
    inputCategory: $('input-category'),
    inputProtein: $('input-protein'),
    inputCarbs: $('input-carbs'),
    inputFat: $('input-fat'),
    btnSettings: $('btn-settings'),
    settingsOverlay: $('settings-overlay'),
    btnCloseSettings: $('btn-close-settings'),
    formSettings: $('form-settings'),
    inputGoal: $('input-goal'),
    inputGoalProtein: $('input-goal-protein'),
    inputGoalCarbs: $('input-goal-carbs'),
    inputGoalFat: $('input-goal-fat'),
    btnClearData: $('btn-clear-data'),
    toastContainer: $('toast-container'),
    modalTitle: $('modal-title'),
    btnSubmitText: $('btn-submit-text'),
  };

  // ===== Toast Notifications =====
  function showToast(message, type = 'success') {
    const icons = { success: '✅', error: '❌', info: 'ℹ️' };
    const toast = document.createElement('div');
    toast.className = `toast toast--${type}`;
    toast.innerHTML = `
      <span class="toast-icon">${icons[type]}</span>
      <span class="toast-text">${message}</span>
    `;
    dom.toastContainer.appendChild(toast);
    setTimeout(() => {
      toast.classList.add('removing');
      toast.addEventListener('animationend', () => toast.remove());
    }, 2800);
  }

  // ===== Date Navigation =====
  function navigateDate(offset) {
    currentDate.setDate(currentDate.getDate() + offset);
    renderAll();
  }

  function updateDateDisplay() {
    const today = new Date();
    const yesterday = new Date();
    yesterday.setDate(today.getDate() - 1);
    const tomorrow = new Date();
    tomorrow.setDate(today.getDate() + 1);

    if (isToday(currentDate)) {
      dom.dateLabel.textContent = 'Today';
    } else if (isSameDay(currentDate, yesterday)) {
      dom.dateLabel.textContent = 'Yesterday';
    } else if (isSameDay(currentDate, tomorrow)) {
      dom.dateLabel.textContent = 'Tomorrow';
    } else {
      dom.dateLabel.textContent = DAY_NAMES[currentDate.getDay()];
    }
    dom.dateFull.textContent = formatDateDisplay(currentDate);

    // Disable next day button if it's in the future beyond tomorrow
    const maxDate = new Date();
    maxDate.setDate(maxDate.getDate() + 1);
    dom.btnNextDay.style.opacity = currentDate >= maxDate ? '0.3' : '1';
    dom.btnNextDay.style.pointerEvents = currentDate >= maxDate ? 'none' : 'auto';
  }

  // ===== Render Calorie Ring =====
  function renderRing(consumed, goal) {
    const circumference = 2 * Math.PI * 85; // r=85
    const pct = Math.min(consumed / goal, 1);
    const offset = circumference - (pct * circumference);
    dom.ringProgress.style.strokeDasharray = circumference;
    dom.ringProgress.style.strokeDashoffset = offset;

    // Animate consumed count
    animateValue(dom.ringConsumed, consumed);
    dom.ringGoal.textContent = goal;
  }

  function animateValue(el, target) {
    const current = parseInt(el.textContent) || 0;
    if (current === target) return;
    const diff = target - current;
    const steps = Math.min(Math.abs(diff), 30);
    const stepVal = diff / steps;
    let frame = 0;
    function tick() {
      frame++;
      if (frame >= steps) {
        el.textContent = target;
        return;
      }
      el.textContent = Math.round(current + stepVal * frame);
      requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  }

  // ===== Render Stats =====
  function renderStats(entries) {
    const consumed = entries
      .filter((e) => e.category !== 'exercise')
      .reduce((sum, e) => sum + (e.calories || 0), 0);
    const burned = entries
      .filter((e) => e.category === 'exercise')
      .reduce((sum, e) => sum + (e.calories || 0), 0);
    const net = consumed - burned;
    const remaining = Math.max(settings.dailyGoal - net, 0);

    renderRing(consumed, settings.dailyGoal);

    dom.statRemainingVal.textContent = remaining;
    dom.statBurnedVal.textContent = burned;
    dom.statNetVal.textContent = net;

    // Color the remaining stat
    if (net > settings.dailyGoal) {
      dom.statRemainingVal.style.color = 'var(--accent-red)';
      dom.statRemainingVal.textContent = 'Over!';
    } else {
      dom.statRemainingVal.style.color = '';
    }
  }

  // ===== Render Macros =====
  function renderMacros(entries) {
    const foodEntries = entries.filter((e) => e.category !== 'exercise');
    const totalProtein = foodEntries.reduce((s, e) => s + (e.protein || 0), 0);
    const totalCarbs = foodEntries.reduce((s, e) => s + (e.carbs || 0), 0);
    const totalFat = foodEntries.reduce((s, e) => s + (e.fat || 0), 0);

    dom.valProtein.textContent = `${Math.round(totalProtein)}g`;
    dom.valCarbs.textContent = `${Math.round(totalCarbs)}g`;
    dom.valFat.textContent = `${Math.round(totalFat)}g`;

    const proteinPct = settings.proteinGoal ? Math.min((totalProtein / settings.proteinGoal) * 100, 100) : 0;
    const carbsPct = settings.carbsGoal ? Math.min((totalCarbs / settings.carbsGoal) * 100, 100) : 0;
    const fatPct = settings.fatGoal ? Math.min((totalFat / settings.fatGoal) * 100, 100) : 0;

    dom.barProtein.style.width = proteinPct + '%';
    dom.barCarbs.style.width = carbsPct + '%';
    dom.barFat.style.width = fatPct + '%';
  }

  // ===== Render Meal Entries =====
  function renderEntries(entries) {
    CATEGORIES.forEach((cat) => {
      const container = $(`entries-${cat}`);
      const calLabel = $(`cal-${cat}`);
      const catEntries = entries.filter((e) => e.category === cat);

      if (catEntries.length === 0) {
        container.innerHTML = '';
        calLabel.textContent = '0 kcal';
        return;
      }

      const totalCal = catEntries.reduce((s, e) => s + (e.calories || 0), 0);
      calLabel.textContent = `${totalCal} kcal`;

      container.innerHTML = catEntries
        .map((entry) => {
          const macrosArr = [];
          if (entry.protein) macrosArr.push(`P: ${entry.protein}g`);
          if (entry.carbs) macrosArr.push(`C: ${entry.carbs}g`);
          if (entry.fat) macrosArr.push(`F: ${entry.fat}g`);
          const macrosStr = macrosArr.length ? macrosArr.join(' · ') : '';
          const isExercise = entry.category === 'exercise';
          return `
            <div class="meal-entry" data-id="${entry.id}">
              <div class="entry-info">
                <span class="entry-name">${escapeHtml(entry.name)}</span>
                ${macrosStr ? `<span class="entry-macros">${macrosStr}</span>` : ''}
              </div>
              <div class="entry-actions">
                <span class="entry-calories ${isExercise ? 'entry-calories--burned' : ''}">${isExercise ? '-' : ''}${entry.calories} kcal</span>
                <button class="btn-edit-entry" data-id="${entry.id}" title="Edit entry" aria-label="Edit entry">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
                </button>
                <button class="btn-delete-entry" data-id="${entry.id}" title="Delete entry" aria-label="Delete entry">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>
                </button>
              </div>
            </div>
          `;
        })
        .join('');
    });
  }

  function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  }

  // ===== Render Weekly Chart =====
  function renderWeeklyChart() {
    const allEntries = loadEntries();
    const today = new Date();
    const bars = [];

    for (let i = 6; i >= 0; i--) {
      const d = new Date(today);
      d.setDate(d.getDate() - i);
      const key = formatDateKey(d);
      const dayEntries = allEntries[key] || [];
      const consumed = dayEntries
        .filter((e) => e.category !== 'exercise')
        .reduce((s, e) => s + (e.calories || 0), 0);
      const burned = dayEntries
        .filter((e) => e.category === 'exercise')
        .reduce((s, e) => s + (e.calories || 0), 0);
      const net = consumed - burned;
      bars.push({
        label: DAY_NAMES[d.getDay()],
        value: net,
        isToday: isSameDay(d, today),
        isOver: net > settings.dailyGoal,
      });
    }

    const maxVal = Math.max(settings.dailyGoal, ...bars.map((b) => b.value), 1);

    dom.weeklyChart.innerHTML = bars
      .map((bar) => {
        const heightPct = (bar.value / maxVal) * 100;
        return `
        <div class="weekly-bar-wrapper">
          <div class="weekly-bar-value">${bar.value > 0 ? bar.value : ''}</div>
          <div class="weekly-bar-track">
            <div class="weekly-bar ${bar.isOver ? 'weekly-bar--over' : ''}" style="height: ${heightPct}%"></div>
          </div>
          <span class="weekly-bar-label ${bar.isToday ? 'weekly-bar-label--today' : ''}">${bar.label}</span>
        </div>
      `;
      })
      .join('');
  }

  // ===== Master Render =====
  function renderAll() {
    updateDateDisplay();
    const dateKey = formatDateKey(currentDate);
    const entries = getEntriesForDate(dateKey);
    renderStats(entries);
    renderMacros(entries);
    renderEntries(entries);
    renderWeeklyChart();
  }

  // ===== Modal Management =====
  function openAddModal() {
    editingEntryId = null;
    dom.modalTitle.textContent = 'Add Food Entry';
    dom.btnSubmitText.textContent = 'Add Entry';
    dom.formAddMeal.reset();
    dom.modalOverlay.classList.add('active');
    setTimeout(() => dom.inputName.focus(), 200);
  }

  function openEditModal(entryId) {
    const dateKey = formatDateKey(currentDate);
    const entries = getEntriesForDate(dateKey);
    const entry = entries.find((e) => e.id === entryId);
    if (!entry) return;

    editingEntryId = entryId;
    dom.modalTitle.textContent = 'Edit Entry';
    dom.btnSubmitText.textContent = 'Save Changes';
    dom.inputName.value = entry.name;
    dom.inputCalories.value = entry.calories;
    dom.inputCategory.value = entry.category;
    dom.inputProtein.value = entry.protein || '';
    dom.inputCarbs.value = entry.carbs || '';
    dom.inputFat.value = entry.fat || '';
    dom.modalOverlay.classList.add('active');
    setTimeout(() => dom.inputName.focus(), 200);
  }

  function closeAddModal() {
    dom.modalOverlay.classList.remove('active');
    editingEntryId = null;
  }

  function openSettingsModal() {
    dom.inputGoal.value = settings.dailyGoal;
    dom.inputGoalProtein.value = settings.proteinGoal;
    dom.inputGoalCarbs.value = settings.carbsGoal;
    dom.inputGoalFat.value = settings.fatGoal;
    dom.settingsOverlay.classList.add('active');
    setTimeout(() => dom.inputGoal.focus(), 200);
  }

  function closeSettingsModal() {
    dom.settingsOverlay.classList.remove('active');
  }

  // ===== Event Handlers =====
  function handleAddMealSubmit(e) {
    e.preventDefault();
    const name = dom.inputName.value.trim();
    const calories = parseInt(dom.inputCalories.value) || 0;
    const category = dom.inputCategory.value;
    const protein = parseFloat(dom.inputProtein.value) || 0;
    const carbs = parseFloat(dom.inputCarbs.value) || 0;
    const fat = parseFloat(dom.inputFat.value) || 0;

    if (!name || calories <= 0) {
      showToast('Please enter a valid name and calories', 'error');
      return;
    }

    const dateKey = formatDateKey(currentDate);

    if (editingEntryId) {
      updateEntry(dateKey, editingEntryId, {
        name,
        calories,
        category,
        protein,
        carbs,
        fat,
      });
      showToast('Entry updated successfully!', 'success');
    } else {
      const entry = {
        id: generateId(),
        name,
        calories,
        category,
        protein,
        carbs,
        fat,
        timestamp: Date.now(),
      };
      addEntry(dateKey, entry);
      showToast(`Added "${name}" — ${calories} kcal`, 'success');
    }

    closeAddModal();
    renderAll();
  }

  function handleSettingsSubmit(e) {
    e.preventDefault();
    settings.dailyGoal = parseInt(dom.inputGoal.value) || DEFAULT_SETTINGS.dailyGoal;
    settings.proteinGoal = parseInt(dom.inputGoalProtein.value) || DEFAULT_SETTINGS.proteinGoal;
    settings.carbsGoal = parseInt(dom.inputGoalCarbs.value) || DEFAULT_SETTINGS.carbsGoal;
    settings.fatGoal = parseInt(dom.inputGoalFat.value) || DEFAULT_SETTINGS.fatGoal;
    saveSettings();
    closeSettingsModal();
    renderAll();
    showToast('Settings saved!', 'success');
  }

  function handleDeleteEntry(entryId) {
    const dateKey = formatDateKey(currentDate);
    deleteEntry(dateKey, entryId);
    renderAll();
    showToast('Entry removed', 'info');
  }

  function handleClearData() {
    if (confirm('Are you sure you want to clear ALL data? This cannot be undone.')) {
      localStorage.removeItem(STORAGE_KEYS.ENTRIES);
      localStorage.removeItem(STORAGE_KEYS.SETTINGS);
      settings = { ...DEFAULT_SETTINGS };
      closeSettingsModal();
      renderAll();
      showToast('All data cleared', 'info');
    }
  }

  // ===== Event Delegation for Entries =====
  function handleEntryClick(e) {
    const deleteBtn = e.target.closest('.btn-delete-entry');
    if (deleteBtn) {
      const id = deleteBtn.dataset.id;
      handleDeleteEntry(id);
      return;
    }
    const editBtn = e.target.closest('.btn-edit-entry');
    if (editBtn) {
      const id = editBtn.dataset.id;
      openEditModal(id);
    }
  }

  // ===== Keyboard Shortcuts =====
  function handleKeydown(e) {
    if (e.key === 'Escape') {
      closeAddModal();
      closeSettingsModal();
    }
    // Ctrl/Cmd + N to add new entry
    if ((e.ctrlKey || e.metaKey) && e.key === 'n') {
      e.preventDefault();
      openAddModal();
    }
  }

  // ===== Bind Events =====
  function bindEvents() {
    dom.btnPrevDay.addEventListener('click', () => navigateDate(-1));
    dom.btnNextDay.addEventListener('click', () => navigateDate(1));
    dom.btnAddMeal.addEventListener('click', openAddModal);
    dom.btnCloseModal.addEventListener('click', closeAddModal);
    dom.formAddMeal.addEventListener('submit', handleAddMealSubmit);
    dom.btnSettings.addEventListener('click', openSettingsModal);
    dom.btnCloseSettings.addEventListener('click', closeSettingsModal);
    dom.formSettings.addEventListener('submit', handleSettingsSubmit);
    dom.btnClearData.addEventListener('click', handleClearData);

    // Close modals on overlay click
    dom.modalOverlay.addEventListener('click', (e) => {
      if (e.target === dom.modalOverlay) closeAddModal();
    });
    dom.settingsOverlay.addEventListener('click', (e) => {
      if (e.target === dom.settingsOverlay) closeSettingsModal();
    });

    // Entry delegation
    $('meal-categories').addEventListener('click', handleEntryClick);

    // Keyboard
    document.addEventListener('keydown', handleKeydown);

    // Swipe gestures for date nav on mobile
    let touchStartX = 0;
    let touchEndX = 0;
    document.addEventListener('touchstart', (e) => {
      touchStartX = e.changedTouches[0].screenX;
    }, { passive: true });
    document.addEventListener('touchend', (e) => {
      touchEndX = e.changedTouches[0].screenX;
      const diff = touchStartX - touchEndX;
      if (Math.abs(diff) > 80) {
        navigateDate(diff > 0 ? 1 : -1);
      }
    }, { passive: true });
  }

  // ===== Init =====
  function init() {
    loadSettings();
    bindEvents();
    renderAll();
  }

  // Start the app
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
