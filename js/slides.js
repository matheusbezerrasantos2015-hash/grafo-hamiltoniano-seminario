const TOTAL = 9;
let atual = 1;

function irPara(n) {
  if (n < 1 || n > TOTAL || n === atual) return;
  const slideAnt = document.getElementById('s' + atual);
  if (slideAnt) slideAnt.classList.remove('ativo');
  
  atual = n;
  const slideNovo = document.getElementById('s' + atual);
  if (slideNovo) slideNovo.classList.add('ativo');

  const prog = document.getElementById('prog');
  if (prog) prog.style.width = (atual / TOTAL * 100) + '%';
  
  // Atualizar seção ativa na barra:
  // Seção 1 (Intro): slides 1-2
  // Seção 2 (Teoria): slide 3
  // Seção 3 (Aplicação): slides 4-7
  // Seção 4 (Demo & Equipe): slides 8-9
  const secaoAtiva = n <= 2 ? 1 : n === 3 ? 2 : n <= 7 ? 3 : 4;
  document.querySelectorAll('.secao-btn').forEach(btn => {
    btn.classList.toggle('ativa', parseInt(btn.getAttribute('data-sec')) === secaoAtiva);
  });

  gerarDots();
  if (atual === 9) resetDemo();
}

document.addEventListener('keydown', function(e) {
  if (['ArrowRight',' ','Enter'].includes(e.key)) { e.preventDefault(); irPara(atual + 1); }
  if (['ArrowLeft','Backspace'].includes(e.key))  { e.preventDefault(); irPara(atual - 1); }
  if (e.key === 'Home') irPara(1);
  if (e.key === 'End')  irPara(TOTAL);
});

document.addEventListener('click', function(e) {
  if (e.target.closest('button,a,pre,input')) return;
  irPara(e.clientX > window.innerWidth / 2 ? atual + 1 : atual - 1);
});

function gerarDots() {
  for (var i = 1; i <= TOTAL; i++) {
    var el = document.getElementById('d' + i);
    if (!el) continue;
    el.innerHTML = '';
    for (var j = 1; j <= TOTAL; j++) {
      var s = document.createElement('span');
      if (j === i) s.classList.add('on');
      el.appendChild(s);
    }
  }
}

function escalar() {
  var c = document.querySelector('.slides-wrap');
  if (!c) return;
  var s = Math.min(window.innerWidth / 1920, window.innerHeight / 1080);
  c.style.transform = 'scale(' + s + ')';
  c.style.left = ((window.innerWidth  - 1920 * s) / 2) + 'px';
  c.style.top  = ((window.innerHeight - 1080 * s) / 2) + 'px';
}

window.addEventListener('resize', escalar);
window.addEventListener('load', function() {
  escalar();
  gerarDots();
  document.querySelectorAll('.secao-btn').forEach(function(btn) {
    btn.classList.toggle('ativa', btn.getAttribute('data-sec') === '1');
  });
});

// ── DEMO AO VIVO DO SIMULADOR (SLIDE 9) ──
var NODES = {
  PC: {x: 280, y: 80},   // v₁ Praça Central
  IM: {x: 430, y: 160},  // v₂ Igreja Matriz
  LC: {x: 480, y: 310},  // v₃ Lojas Cerâmica
  CC: {x: 350, y: 420},  // v₄ Centro Comercial
  RM: {x: 210, y: 420},  // v₅ Rio Mogi Guaçu
  PE: {x: 80,  y: 310},  // v₆ Parque Estadual
  MH: {x: 130, y: 160}   // v₇ Museu Histórico
};

var CYCLE = ['PC', 'IM', 'MH', 'CC', 'LC', 'PE', 'RM', 'PC'];
var DISTS = [0.6, 0.8, 1.2, 2.0, 2.3, 1.0, 1.6];
var demoTimer = null;
var demoStep  = 0;

function resetDemo() {
  clearTimeout(demoTimer);
  demoStep = 0;
  var hamEdges = document.getElementById('ham-edges');
  if (hamEdges) hamEdges.innerHTML = '';
  
  Object.keys(NODES).forEach(function(k) {
    var el = document.getElementById('n-' + k);
    if (el) el.setAttribute('class','graph-node');
  });
  
  for (var i = 0; i < 7; i++) {
    var stepEl = document.getElementById('step-' + i);
    if (stepEl) stepEl.classList.remove('active');
  }
  
  var totalKm = document.getElementById('total-km');
  if (totalKm) totalKm.textContent = '0,0 km';
  
  var status = document.getElementById('demo-status');
  if (status) {
    status.textContent = 'aguardando...';
    status.style.color = '#94A3B8';
  }
  
  var badge = document.getElementById('result-badge');
  if (badge) badge.style.display = 'none';
  
  var btn = document.getElementById('btn-play');
  if (btn) { btn.disabled = false; btn.style.opacity = '1'; }
}

function iniciarDemo() {
  resetDemo();
  var btn = document.getElementById('btn-play');
  if (btn) { btn.disabled = true; btn.style.opacity = '.5'; }
  var pc = document.getElementById('n-PC');
  if (pc) pc.setAttribute('class','graph-node start visited');
  var status = document.getElementById('demo-status');
  if (status) {
    status.textContent = 'encontrando ciclo hamiltoniano...';
    status.style.color = '#10B981';
  }
  avancarPasso();
}

function avancarPasso() {
  if (demoStep >= 7) {
    var status = document.getElementById('demo-status');
    if (status) {
      status.textContent = 'ciclo hamiltoniano \u2713';
    }
    var badge = document.getElementById('result-badge');
    if (badge) badge.style.display = 'block';
    return;
  }
  var from = CYCLE[demoStep];
  var to   = CYCLE[demoStep + 1];
  var stepEl = document.getElementById('step-' + demoStep);
  if (stepEl) stepEl.classList.add('active');
  
  var f = NODES[from];
  var t = NODES[to];
  var g = document.getElementById('ham-edges');
  if (g) {
    var line = document.createElementNS('http://www.w3.org/2000/svg','line');
    line.setAttribute('x1', f.x); line.setAttribute('y1', f.y);
    line.setAttribute('x2', t.x); line.setAttribute('y2', t.y);
    line.setAttribute('class','graph-edge-ham');
    g.appendChild(line);
    requestAnimationFrame(function() {
      requestAnimationFrame(function() { line.classList.add('drawn'); });
    });
  }
  
  if (to !== 'PC') {
    var node = document.getElementById('n-' + to);
    if (node) node.setAttribute('class','graph-node visited');
  }
  
  var acum = 0;
  for (var i = 0; i <= demoStep; i++) acum += DISTS[i];
  var totalKm = document.getElementById('total-km');
  if (totalKm) totalKm.textContent = acum.toFixed(1) + ' km';
  
  demoStep++;
  demoTimer = setTimeout(avancarPasso, 1100);
}
