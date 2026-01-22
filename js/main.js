// CEO Personal OS - Main JavaScript

document.addEventListener('DOMContentLoaded', function() {
  initNavigation();
  initBackToTop();
  initEditableFields();
  initPrintButtons();
  initRatingScales();
  initCheckboxes();
  initThemeToggle();
  initKeyboardShortcuts();
  initStreakTracking();
});

// Mobile navigation toggle
function initNavigation() {
  const navToggle = document.querySelector('.nav-toggle');
  const sidebar = document.querySelector('.sidebar');

  if (navToggle && sidebar) {
    navToggle.addEventListener('click', function() {
      sidebar.classList.toggle('open');
    });

    // Close sidebar when clicking outside on mobile
    document.addEventListener('click', function(e) {
      if (window.innerWidth <= 768) {
        if (!sidebar.contains(e.target) && !navToggle.contains(e.target)) {
          sidebar.classList.remove('open');
        }
      }
    });
  }

  // Active nav highlighting
  const currentPath = window.location.pathname;
  const navLinks = document.querySelectorAll('.nav-section a');
  navLinks.forEach(link => {
    const href = link.getAttribute('href');
    if (href === currentPath || currentPath.endsWith(href) || currentPath.includes(href.replace('../', '').replace('./', ''))) {
      link.classList.add('active');
    }
  });

  // Smooth scroll for anchor links
  document.querySelectorAll('a[href^="#"]').forEach(anchor => {
    anchor.addEventListener('click', function(e) {
      e.preventDefault();
      const target = document.querySelector(this.getAttribute('href'));
      if (target) {
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    });
  });
}

// Back to top button
function initBackToTop() {
  const backToTop = document.querySelector('.back-to-top');
  if (backToTop) {
    window.addEventListener('scroll', function() {
      if (window.scrollY > 300) {
        backToTop.classList.add('visible');
      } else {
        backToTop.classList.remove('visible');
      }
    });

    backToTop.addEventListener('click', function() {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  }
}

// Editable fields with local storage
function initEditableFields() {
  const editableFields = document.querySelectorAll('[data-save-key]');
  let saveTimeout;

  editableFields.forEach(field => {
    const key = field.dataset.saveKey;

    // Load saved content
    const saved = localStorage.getItem('ceo-os-' + key);
    if (saved) {
      if (field.tagName === 'INPUT' || field.tagName === 'TEXTAREA') {
        field.value = saved;
      } else {
        field.textContent = saved;
      }
    }

    // Save on change with debounce
    field.addEventListener('input', function() {
      const value = field.tagName === 'INPUT' || field.tagName === 'TEXTAREA'
        ? field.value
        : field.textContent;
      localStorage.setItem('ceo-os-' + key, value);

      // Debounced toast notification
      clearTimeout(saveTimeout);
      saveTimeout = setTimeout(() => {
        showToast('Saved', 'success');
      }, 1000);
    });

    // Add save indicator
    field.addEventListener('focus', function() {
      field.style.borderColor = 'var(--accent)';
    });

    field.addEventListener('blur', function() {
      field.style.borderColor = '';
    });
  });
}

// Print functionality
function initPrintButtons() {
  const printButtons = document.querySelectorAll('[data-print]');
  printButtons.forEach(btn => {
    btn.addEventListener('click', function() {
      window.print();
    });
  });
}

// Rating scale interaction
function initRatingScales() {
  const ratingScales = document.querySelectorAll('.rating-scale');
  ratingScales.forEach(scale => {
    const saveKey = scale.dataset.saveKey;
    const spans = scale.querySelectorAll('span');

    // Load saved rating
    if (saveKey) {
      const saved = localStorage.getItem('ceo-os-' + saveKey);
      if (saved) {
        spans.forEach(s => {
          if (s.textContent === saved) {
            selectRating(s, spans);
          }
        });
      }
    }

    spans.forEach(span => {
      span.addEventListener('click', function() {
        selectRating(span, spans);
        if (saveKey) {
          localStorage.setItem('ceo-os-' + saveKey, span.textContent);
          showToast('Saved', 'success');
        }
      });
    });
  });
}

function selectRating(selectedSpan, allSpans) {
  allSpans.forEach(s => {
    s.classList.remove('selected');
    s.style.background = '';
    s.style.color = '';
    s.style.borderColor = '';
  });
  selectedSpan.classList.add('selected');
  selectedSpan.style.background = 'var(--accent)';
  selectedSpan.style.color = 'white';
  selectedSpan.style.borderColor = 'var(--accent)';
}

// Checkbox toggle
function initCheckboxes() {
  const checklists = document.querySelectorAll('.checklist');

  checklists.forEach(list => {
    const saveKey = list.dataset.saveKey;
    const items = list.querySelectorAll('li');

    // Load saved state
    if (saveKey) {
      const saved = localStorage.getItem('ceo-os-' + saveKey);
      if (saved) {
        try {
          const checked = JSON.parse(saved);
          items.forEach((item, idx) => {
            if (checked[idx]) {
              item.classList.add('checked');
              updateCheckboxStyle(item, true);
            }
          });
        } catch (e) {}
      }
    }

    items.forEach((item, idx) => {
      item.style.cursor = 'pointer';
      item.addEventListener('click', function() {
        this.classList.toggle('checked');
        const isChecked = this.classList.contains('checked');
        updateCheckboxStyle(this, isChecked);

        // Save state
        if (saveKey) {
          const states = Array.from(items).map(i => i.classList.contains('checked'));
          localStorage.setItem('ceo-os-' + saveKey, JSON.stringify(states));
          showToast('Saved', 'success');
        }
      });
    });
  });
}

function updateCheckboxStyle(item, isChecked) {
  if (isChecked) {
    item.style.setProperty('--check-mark', '"\u2611"');
  } else {
    item.style.setProperty('--check-mark', '"\u2610"');
  }
}

// Theme toggle
function initThemeToggle() {
  // Create theme toggle button if not on dashboard
  if (!document.querySelector('.theme-toggle')) {
    const toggle = document.createElement('button');
    toggle.className = 'theme-toggle';
    toggle.setAttribute('aria-label', 'Toggle theme');
    toggle.innerHTML = '\u{263E}'; // Moon symbol
    toggle.style.cssText = `
      position: fixed;
      bottom: 2rem;
      right: 5rem;
      width: 3rem;
      height: 3rem;
      background: var(--bg-secondary);
      border: 1px solid var(--border);
      border-radius: 50%;
      display: flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
      font-size: 1.25rem;
      z-index: 100;
      box-shadow: var(--shadow-md);
      transition: all 0.3s ease;
    `;
    document.body.appendChild(toggle);

    // Load saved theme
    const savedTheme = localStorage.getItem('ceo-os-theme');
    if (savedTheme) {
      document.documentElement.setAttribute('data-theme', savedTheme);
      updateThemeIcon(toggle, savedTheme);
    }

    toggle.addEventListener('click', function() {
      const currentTheme = document.documentElement.getAttribute('data-theme');
      const newTheme = currentTheme === 'dark' ? 'light' : 'dark';

      document.documentElement.setAttribute('data-theme', newTheme);
      localStorage.setItem('ceo-os-theme', newTheme);
      updateThemeIcon(toggle, newTheme);
      showToast(`Switched to ${newTheme} mode`, 'success');
    });
  }
}

function updateThemeIcon(toggle, theme) {
  toggle.innerHTML = theme === 'dark' ? '\u{2600}' : '\u{263E}'; // Sun or Moon
}

// Keyboard shortcuts
function initKeyboardShortcuts() {
  document.addEventListener('keydown', function(e) {
    // Cmd/Ctrl + S = Save indicator
    if ((e.metaKey || e.ctrlKey) && e.key === 's') {
      e.preventDefault();
      showToast('All changes auto-saved!', 'success');
    }

    // Cmd/Ctrl + / = Show shortcuts
    if ((e.metaKey || e.ctrlKey) && e.key === '/') {
      e.preventDefault();
      showShortcutsModal();
    }

    // Cmd/Ctrl + D = Go to Dashboard
    if ((e.metaKey || e.ctrlKey) && e.key === 'd') {
      e.preventDefault();
      navigateTo('dashboard.html', 'pages/dashboard.html');
    }

    // Cmd/Ctrl + N = Go to North Star
    if ((e.metaKey || e.ctrlKey) && e.key === 'n' && !e.shiftKey) {
      e.preventDefault();
      navigateTo('north-star.html', 'pages/north-star.html');
    }

    // Cmd/Ctrl + 1 = Daily Check-in
    if ((e.metaKey || e.ctrlKey) && e.key === '1') {
      e.preventDefault();
      navigateTo('reviews/daily.html', 'pages/reviews/daily.html');
    }

    // Escape = Close sidebar on mobile
    if (e.key === 'Escape') {
      const sidebar = document.querySelector('.sidebar');
      if (sidebar) sidebar.classList.remove('open');
    }
  });
}

function navigateTo(relPath, altPath) {
  const currentPath = window.location.pathname;
  if (currentPath.includes('/pages/')) {
    window.location.href = relPath;
  } else {
    window.location.href = altPath;
  }
}

function showShortcutsModal() {
  // Remove existing modal
  const existing = document.querySelector('.shortcuts-modal');
  if (existing) {
    existing.remove();
    return;
  }

  const modal = document.createElement('div');
  modal.className = 'shortcuts-modal';
  modal.style.cssText = `
    position: fixed;
    top: 50%;
    left: 50%;
    transform: translate(-50%, -50%);
    background: var(--bg-secondary);
    border: 1px solid var(--border);
    border-radius: var(--radius-lg);
    padding: 2rem;
    z-index: 1000;
    box-shadow: var(--shadow-lg);
    max-width: 400px;
    width: 90%;
  `;

  modal.innerHTML = `
    <h3 style="margin-top: 0;">Keyboard Shortcuts</h3>
    <div style="display: grid; gap: 0.5rem; font-size: 0.9rem;">
      <div><kbd>Ctrl/Cmd + S</kbd> - Save indicator</div>
      <div><kbd>Ctrl/Cmd + D</kbd> - Dashboard</div>
      <div><kbd>Ctrl/Cmd + N</kbd> - North Star</div>
      <div><kbd>Ctrl/Cmd + 1</kbd> - Daily Check-in</div>
      <div><kbd>Ctrl/Cmd + /</kbd> - This menu</div>
      <div><kbd>Esc</kbd> - Close sidebar/modal</div>
    </div>
    <button onclick="this.parentElement.remove()" style="margin-top: 1.5rem; padding: 0.5rem 1rem; cursor: pointer; background: var(--accent); color: white; border: none; border-radius: var(--radius-md);">Close</button>
  `;

  // Add backdrop
  const backdrop = document.createElement('div');
  backdrop.className = 'shortcuts-backdrop';
  backdrop.style.cssText = `
    position: fixed;
    top: 0;
    left: 0;
    right: 0;
    bottom: 0;
    background: rgba(0,0,0,0.5);
    z-index: 999;
  `;
  backdrop.onclick = () => {
    modal.remove();
    backdrop.remove();
  };

  document.body.appendChild(backdrop);
  document.body.appendChild(modal);
}

// Streak tracking for daily check-ins
function initStreakTracking() {
  // Track when on daily check-in page
  if (window.location.pathname.includes('daily')) {
    const priorityField = document.querySelector('[data-save-key="daily-priority"]');
    const winField = document.querySelector('[data-save-key="daily-win"]');

    if (priorityField || winField) {
      // Check if we should record today's check-in
      const recordCheckIn = () => {
        const priority = localStorage.getItem('ceo-os-daily-priority');
        const win = localStorage.getItem('ceo-os-daily-win');

        if ((priority && priority.trim()) || (win && win.trim())) {
          const today = new Date().toISOString().split('T')[0];
          let data = { dates: [] };

          try {
            const saved = localStorage.getItem('ceo-os-checkin-dates');
            if (saved) data = JSON.parse(saved);
          } catch (e) {}

          // Add today if not already added
          if (!data.dates.includes(today)) {
            data.dates.push(today);
            localStorage.setItem('ceo-os-checkin-dates', JSON.stringify(data));
          }
        }
      };

      // Record on blur of key fields
      if (priorityField) priorityField.addEventListener('blur', recordCheckIn);
      if (winField) winField.addEventListener('blur', recordCheckIn);
    }
  }

  // Track weekly reviews
  if (window.location.pathname.includes('weekly')) {
    const keyField = document.querySelector('[data-save-key*="weekly"]');
    if (keyField) {
      keyField.addEventListener('blur', () => {
        const today = new Date().toISOString().split('T')[0];
        let data = { dates: [] };

        try {
          const saved = localStorage.getItem('ceo-os-weekly-dates');
          if (saved) data = JSON.parse(saved);
        } catch (e) {}

        // Check if there's meaningful content
        const hasContent = Array.from(document.querySelectorAll('[data-save-key*="weekly"]'))
          .some(f => f.value && f.value.trim().length > 10);

        if (hasContent && !data.dates.includes(today)) {
          data.dates.push(today);
          localStorage.setItem('ceo-os-weekly-dates', JSON.stringify(data));
        }
      });
    }
  }
}

// Toast notification
function showToast(message, type = 'success') {
  // Remove existing toast
  const existing = document.querySelector('.toast-notification');
  if (existing) existing.remove();

  const toast = document.createElement('div');
  toast.className = 'toast-notification';
  toast.textContent = message;
  toast.style.cssText = `
    position: fixed;
    bottom: 2rem;
    left: 50%;
    transform: translateX(-50%);
    padding: 0.75rem 1.25rem;
    background: ${type === 'error' ? '#dc2626' : '#16a34a'};
    color: white;
    border-radius: 8px;
    box-shadow: 0 4px 12px rgba(0,0,0,0.15);
    z-index: 1000;
    font-size: 0.9rem;
    animation: toastSlideUp 0.3s ease;
  `;

  // Add animation keyframes if not exists
  if (!document.querySelector('#toast-anim-styles')) {
    const style = document.createElement('style');
    style.id = 'toast-anim-styles';
    style.textContent = `
      @keyframes toastSlideUp {
        from { transform: translateX(-50%) translateY(1rem); opacity: 0; }
        to { transform: translateX(-50%) translateY(0); opacity: 1; }
      }
    `;
    document.head.appendChild(style);
  }

  document.body.appendChild(toast);

  setTimeout(() => {
    toast.style.animation = 'toastSlideUp 0.3s ease reverse';
    setTimeout(() => toast.remove(), 300);
  }, 2000);
}

// Export to markdown (optional feature)
function exportToMarkdown() {
  const content = document.querySelector('.content');
  if (!content) return;

  let markdown = '';
  const elements = content.querySelectorAll('h1, h2, h3, h4, p, ul, ol, blockquote, textarea, input');

  elements.forEach(el => {
    switch(el.tagName) {
      case 'H1': markdown += `# ${el.textContent}\n\n`; break;
      case 'H2': markdown += `## ${el.textContent}\n\n`; break;
      case 'H3': markdown += `### ${el.textContent}\n\n`; break;
      case 'H4': markdown += `#### ${el.textContent}\n\n`; break;
      case 'P': markdown += `${el.textContent}\n\n`; break;
      case 'BLOCKQUOTE': markdown += `> ${el.textContent}\n\n`; break;
      case 'TEXTAREA':
      case 'INPUT':
        if (el.value && el.value.trim()) {
          markdown += `**Response:** ${el.value}\n\n`;
        }
        break;
      case 'UL':
      case 'OL':
        el.querySelectorAll('li').forEach(li => {
          const isChecked = li.classList.contains('checked');
          markdown += `- [${isChecked ? 'x' : ' '}] ${li.textContent}\n`;
        });
        markdown += '\n';
        break;
    }
  });

  const blob = new Blob([markdown], { type: 'text/markdown' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `ceo-personal-os-${window.location.pathname.split('/').pop().replace('.html', '')}.md`;
  a.click();
  URL.revokeObjectURL(url);

  showToast('Exported to Markdown!', 'success');
}

// Make functions globally available
window.showToast = showToast;
window.exportToMarkdown = exportToMarkdown;
