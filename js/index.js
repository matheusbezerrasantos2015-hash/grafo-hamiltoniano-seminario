// -------------------------------------------------------------
// CONTROLE DE SHORTCUTS (Alt + 1 e Alt + 2)
// -------------------------------------------------------------
const shortcutMap = {
  '1': { file: 'apresentacao_slides.html', cardId: 'card-1' },
  '2': { file: 'simulador_hamiltoniano.html', cardId: 'card-2' }
};

document.addEventListener('keydown', function(e) {
  // Atalho Alt+N (original)
  if (e.altKey && !e.ctrlKey && !e.shiftKey && shortcutMap[e.key]) {
    e.preventDefault();
    const target = shortcutMap[e.key];
    const card = document.getElementById(target.cardId);
    if (card) {
      card.classList.add('flash-active');
      setTimeout(() => card.classList.remove('flash-active'), 600);
    }
    window.open(target.file, '_blank');
  }

  // Atalho Ctrl+Shift+N — alternativa para Windows/ABNT2
  if (e.ctrlKey && e.shiftKey && shortcutMap[e.key]) {
    e.preventDefault();
    const target = shortcutMap[e.key];
    const card = document.getElementById(target.cardId);
    if (card) {
      card.classList.add('flash-active');
      setTimeout(() => card.classList.remove('flash-active'), 600);
    }
    window.open(target.file, '_blank');
  }
});

// -------------------------------------------------------------
// CONTROLE DE LOCALSTORAGE PARA CHECKBOXES
// -------------------------------------------------------------
document.addEventListener('DOMContentLoaded', () => {
  const checkboxes = document.querySelectorAll('.checklist-content input[type="checkbox"]');

  checkboxes.forEach(checkbox => {
    const savedState = localStorage.getItem(checkbox.id);
    if (savedState === 'true') {
      checkbox.checked = true;
    }
    checkbox.addEventListener('change', () => {
      localStorage.setItem(checkbox.id, checkbox.checked);
    });
  });

  // Restaura segundos do cronômetro
  const saved = localStorage.getItem('timer_seconds');
  if (saved) { timerSeconds = parseInt(saved); timerRender(); }
});

// -------------------------------------------------------------
// CRONÔMETRO DE APRESENTAÇÃO
// -------------------------------------------------------------
let timerInterval = null;
let timerSeconds = 0;
let timerRunning = false;
let timerMeta = 15 * 60; // padrão 15 min

function timerToggle() {
  if (timerRunning) {
    clearInterval(timerInterval);
    timerRunning = false;
    document.getElementById('btn-timer-start').textContent = '▶ Continuar';
  } else {
    timerRunning = true;
    document.getElementById('btn-timer-start').textContent = '⏸ Pausar';
    timerInterval = setInterval(() => {
      timerSeconds++;
      timerRender();
    }, 1000);
  }
}

function timerReset() {
  clearInterval(timerInterval);
  timerRunning = false;
  timerSeconds = 0;
  timerRender();
  document.getElementById('btn-timer-start').textContent = '▶ Iniciar';
  document.getElementById('timer-widget').className = 'header-timer';
}

function timerSetMeta(val) {
  timerMeta = parseInt(val) * 60;
  timerRender();
}

function timerRender() {
  const m = Math.floor(timerSeconds / 60);
  const s = timerSeconds % 60;
  document.getElementById('timer-display').textContent =
    String(m).padStart(2, '0') + ':' + String(s).padStart(2, '0');

  if (timerMeta > 0) {
    const ratio = timerSeconds / timerMeta;
    const widget = document.getElementById('timer-widget');
    if (ratio >= 1)        widget.className = 'header-timer timer-danger';
    else if (ratio >= 0.8) widget.className = 'header-timer timer-warning';
    else                   widget.className = 'header-timer';
  }
}

// Persiste estado ao fechar/recarregar
window.addEventListener('beforeunload', () => {
  localStorage.setItem('timer_seconds', timerSeconds);
  localStorage.setItem('timer_running', timerRunning);
});
