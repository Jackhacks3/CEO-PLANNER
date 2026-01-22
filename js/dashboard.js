// CEO Personal OS - Dashboard Logic

document.addEventListener('DOMContentLoaded', function() {
  initDashboard();
});

function initDashboard() {
  loadTodaysFocus();
  calculateStreak();
  countWeeklyReviews();
  checkFrameworkProgress();
  checkGoalsProgress();
  generateCalendar();
  loadRecentActivity();
}

// Load today's priority from daily check-in
function loadTodaysFocus() {
  const priority = localStorage.getItem('ceo-os-daily-priority');
  const focusContent = document.getElementById('todayFocusContent');

  if (priority && priority.trim()) {
    focusContent.textContent = priority;
  } else {
    focusContent.innerHTML = '<span class="today-focus-empty">No priority set. <a href="reviews/daily.html">Set one now</a></span>';
  }
}

// Calculate daily check-in streak
function calculateStreak() {
  const streakEl = document.getElementById('dailyStreak');
  const subtitleEl = document.getElementById('streakSubtitle');
  const flamesEl = document.getElementById('streakFlames');

  // Get all stored check-in dates
  const checkIns = getCheckInDates();
  const streak = calculateConsecutiveDays(checkIns);

  streakEl.textContent = streak;

  // Add flames based on streak length
  if (streak >= 30) {
    flamesEl.textContent = ' \u{1F525}\u{1F525}\u{1F525}';
    subtitleEl.textContent = 'Incredible! 30+ day streak!';
  } else if (streak >= 14) {
    flamesEl.textContent = ' \u{1F525}\u{1F525}';
    subtitleEl.textContent = 'Two weeks strong!';
  } else if (streak >= 7) {
    flamesEl.textContent = ' \u{1F525}';
    subtitleEl.textContent = 'One week streak!';
  } else if (streak >= 3) {
    subtitleEl.textContent = 'Building momentum';
  } else if (streak >= 1) {
    subtitleEl.textContent = 'Keep it going!';
  } else {
    subtitleEl.textContent = 'Start your first check-in';
  }
}

// Get all check-in dates from localStorage
function getCheckInDates() {
  const dates = [];
  const streakData = localStorage.getItem('ceo-os-checkin-dates');

  if (streakData) {
    try {
      const parsed = JSON.parse(streakData);
      return parsed.dates || [];
    } catch (e) {
      return [];
    }
  }
  return dates;
}

// Calculate consecutive days from today
function calculateConsecutiveDays(dates) {
  if (!dates.length) return 0;

  const sortedDates = dates.map(d => new Date(d)).sort((a, b) => b - a);
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  let streak = 0;
  let checkDate = new Date(today);

  for (const date of sortedDates) {
    const d = new Date(date);
    d.setHours(0, 0, 0, 0);

    // Check if this date is the expected date in the streak
    const diff = Math.floor((checkDate - d) / (1000 * 60 * 60 * 24));

    if (diff === 0) {
      streak++;
      checkDate.setDate(checkDate.getDate() - 1);
    } else if (diff === 1 && streak === 0) {
      // Yesterday counts for streak start
      streak++;
      checkDate = new Date(d);
      checkDate.setDate(checkDate.getDate() - 1);
    } else {
      break;
    }
  }

  return streak;
}

// Count weekly reviews this month
function countWeeklyReviews() {
  const countEl = document.getElementById('weeklyCount');
  const subtitleEl = document.getElementById('weeklySubtitle');

  const weeklyData = localStorage.getItem('ceo-os-weekly-dates');
  let count = 0;

  if (weeklyData) {
    try {
      const parsed = JSON.parse(weeklyData);
      const now = new Date();
      const thisMonth = now.getMonth();
      const thisYear = now.getFullYear();

      count = (parsed.dates || []).filter(d => {
        const date = new Date(d);
        return date.getMonth() === thisMonth && date.getFullYear() === thisYear;
      }).length;
    } catch (e) {
      count = 0;
    }
  }

  countEl.textContent = count;
  subtitleEl.textContent = count === 1 ? 'Completed this month' : 'Completed this month';
}

// Check framework completion status
function checkFrameworkProgress() {
  const frameworks = [
    { key: 'annual-review', name: 'Annual Review', icon: '\u{1F4CA}', href: 'frameworks/annual-review.html', checkKeys: ['annual-review-wins', 'annual-review-lessons'] },
    { key: 'vivid-vision', name: 'Vivid Vision', icon: '\u{1F52E}', href: 'frameworks/vivid-vision.html', checkKeys: ['vivid-vision-day', 'vivid-vision-career'] },
    { key: 'ideal-life', name: 'Ideal Life Costing', icon: '\u{1F4B0}', href: 'frameworks/ideal-life-costing.html', checkKeys: ['ideal-life-monthly', 'ideal-life-dream1'] },
    { key: 'life-map', name: 'Life Map', icon: '\u{1F5FA}', href: 'frameworks/life-map.html', checkKeys: ['life-map-career-now', 'life-map-health-now'] }
  ];

  let completed = 0;
  const container = document.getElementById('frameworkProgress');
  container.innerHTML = '';

  frameworks.forEach(fw => {
    const isComplete = fw.checkKeys.some(key => {
      const val = localStorage.getItem('ceo-os-' + key);
      return val && val.trim().length > 10;
    });

    if (isComplete) completed++;

    const item = document.createElement('a');
    item.href = fw.href;
    item.className = 'progress-item';
    item.style.textDecoration = 'none';
    item.innerHTML = `
      <div class="progress-item-info">
        <div class="progress-icon ${isComplete ? 'completed' : ''}">${fw.icon}</div>
        <div class="progress-item-text">
          <h4>${fw.name}</h4>
          <p>${isComplete ? 'In progress or completed' : 'Not started'}</p>
        </div>
      </div>
      <span class="progress-status ${isComplete ? 'completed' : 'not-started'}">
        ${isComplete ? 'Started' : 'Not Started'}
      </span>
    `;
    container.appendChild(item);
  });

  document.getElementById('frameworkCount').textContent = `${completed}/4`;
}

// Check goals completion status
function checkGoalsProgress() {
  const goals = [
    { key: '1-year', checkKey: 'goals-1year-goal1' },
    { key: '3-year', checkKey: 'goals-3year-vision' },
    { key: '10-year', checkKey: 'goals-10year-vision' }
  ];

  let completed = 0;
  goals.forEach(g => {
    const val = localStorage.getItem('ceo-os-' + g.checkKey);
    if (val && val.trim().length > 5) completed++;
  });

  document.getElementById('goalsCount').textContent = `${completed}/3`;
}

// Generate calendar visualization
function generateCalendar() {
  const container = document.getElementById('calendarStreak');
  container.innerHTML = '';

  const today = new Date();
  const year = today.getFullYear();
  const month = today.getMonth();
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  const checkIns = getCheckInDates();
  const checkInSet = new Set(checkIns.map(d => new Date(d).toDateString()));

  for (let day = 1; day <= daysInMonth; day++) {
    const date = new Date(year, month, day);
    const isCompleted = checkInSet.has(date.toDateString());
    const isToday = day === today.getDate();

    const dayEl = document.createElement('div');
    dayEl.className = `calendar-day${isCompleted ? ' completed' : ''}${isToday ? ' today' : ''}`;
    dayEl.textContent = day;
    dayEl.title = date.toLocaleDateString();
    container.appendChild(dayEl);
  }
}

// Load recent activity
function loadRecentActivity() {
  const container = document.getElementById('activityList');
  const activities = [];

  // Check for recent entries
  const dailyPriority = localStorage.getItem('ceo-os-daily-priority');
  const dailyWin = localStorage.getItem('ceo-os-daily-win');
  const northStarMantra = localStorage.getItem('ceo-os-north-star-mantra');
  const northStarOneThing = localStorage.getItem('ceo-os-north-star-one-thing');

  if (dailyPriority && dailyPriority.trim()) {
    activities.push({ text: 'Set daily priority', time: 'Recent' });
  }
  if (dailyWin && dailyWin.trim()) {
    activities.push({ text: 'Logged a meaningful win', time: 'Recent' });
  }
  if (northStarMantra && northStarMantra.trim()) {
    activities.push({ text: 'Defined personal mantra', time: 'Recent' });
  }
  if (northStarOneThing && northStarOneThing.trim()) {
    activities.push({ text: 'Identified "The One Thing"', time: 'Recent' });
  }

  // Check framework progress
  const frameworks = ['annual-review-wins', 'vivid-vision-day', 'ideal-life-monthly', 'life-map-career-now'];
  frameworks.forEach(key => {
    const val = localStorage.getItem('ceo-os-' + key);
    if (val && val.trim().length > 10) {
      const name = key.split('-').slice(0, 2).join(' ').replace(/(^|\s)\S/g, t => t.toUpperCase());
      activities.push({ text: `Started ${name} framework`, time: 'Recent' });
    }
  });

  if (activities.length === 0) {
    container.innerHTML = `
      <li class="activity-item">
        <span class="activity-dot"></span>
        <span class="activity-text">No activity yet. Start with a <a href="reviews/daily.html">daily check-in</a>!</span>
        <span class="activity-time"></span>
      </li>
    `;
    return;
  }

  container.innerHTML = activities.slice(0, 6).map(act => `
    <li class="activity-item">
      <span class="activity-dot"></span>
      <span class="activity-text">${act.text}</span>
      <span class="activity-time">${act.time}</span>
    </li>
  `).join('');
}

// Export all data
function exportAllData() {
  const data = {};
  const prefix = 'ceo-os-';

  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i);
    if (key.startsWith(prefix)) {
      data[key] = localStorage.getItem(key);
    }
  }

  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `ceo-personal-os-backup-${new Date().toISOString().split('T')[0]}.json`;
  a.click();
  URL.revokeObjectURL(url);

  showToast('Data exported successfully!');
}

// Import data
function importData(event) {
  const file = event.target.files[0];
  if (!file) return;

  const reader = new FileReader();
  reader.onload = function(e) {
    try {
      const data = JSON.parse(e.target.result);
      let count = 0;

      for (const [key, value] of Object.entries(data)) {
        if (key.startsWith('ceo-os-')) {
          localStorage.setItem(key, value);
          count++;
        }
      }

      showToast(`Imported ${count} items successfully!`);
      setTimeout(() => location.reload(), 1500);
    } catch (err) {
      showToast('Error importing data. Invalid file format.', 'error');
    }
  };
  reader.readAsText(file);
}

// Toast notification
function showToast(message, type = 'success') {
  // Remove existing toast
  const existing = document.querySelector('.toast');
  if (existing) existing.remove();

  const toast = document.createElement('div');
  toast.className = 'toast';
  toast.textContent = message;
  toast.style.cssText = `
    position: fixed;
    bottom: 2rem;
    left: 50%;
    transform: translateX(-50%);
    padding: 1rem 1.5rem;
    background: ${type === 'error' ? '#dc2626' : 'var(--success)'};
    color: white;
    border-radius: var(--radius-md);
    box-shadow: var(--shadow-lg);
    z-index: 1000;
    animation: slideUp 0.3s ease;
  `;

  // Add animation keyframes
  if (!document.querySelector('#toast-styles')) {
    const style = document.createElement('style');
    style.id = 'toast-styles';
    style.textContent = `
      @keyframes slideUp {
        from { transform: translateX(-50%) translateY(1rem); opacity: 0; }
        to { transform: translateX(-50%) translateY(0); opacity: 1; }
      }
    `;
    document.head.appendChild(style);
  }

  document.body.appendChild(toast);

  setTimeout(() => {
    toast.style.animation = 'slideUp 0.3s ease reverse';
    setTimeout(() => toast.remove(), 300);
  }, 3000);
}

// Make functions globally available
window.exportAllData = exportAllData;
window.importData = importData;
window.showToast = showToast;
