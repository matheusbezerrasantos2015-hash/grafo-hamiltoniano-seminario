const TOTAL = 11;
let atual = 1;

function irPara(n) {
  if (n < 1 || n > TOTAL || n === atual) return;
  document.getElementById('s' + atual).classList.remove('ativo');
  atual = n;
  document.getElementById('s' + atual).classList.add('ativo');
  document.getElementById('prog').style.width = (atual / TOTAL * 100) + '%';
  
  // Atualizar seção ativa na barra
  const secaoAtiva = n <= 2 ? 1 : n <= 5 ? 2 : n <= 9 ? 3 : 4;
  document.querySelectorAll('.secao-btn').forEach(btn => {
    btn.classList.toggle('ativa', parseInt(btn.getAttribute('data-sec')) === secaoAtiva);
  });

  gerarDots();
  if (atual === 11) resetDemo();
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
  var s = Math.min(window.innerWidth / 1920, window.innerHeight / 1080);
  c.style.transform = 'scale(' + s + ')';
  c.style.left = ((window.innerWidth  - 1920 * s) / 2) + 'px';
  c.style.top  = ((window.innerHeight - 1080 * s) / 2) + 'px';
}
window.addEventListener('resize', escalar);
window.addEventListener('load', function() {
  escalar();
  gerarDots();
  // Marcar seção ativa no carregamento inicial (slide 1 = seção Intro)
  document.querySelectorAll('.secao-btn').forEach(function(btn) {
    btn.classList.toggle('ativa', btn.getAttribute('data-sec') === '1');
  });
});

// ── DEMO ──
var NODES = {
  PC: {x: 280, y: 80},   // v₁ Praça Central — topo (partida)
  IM: {x: 430, y: 160},  // v₂ Igreja Matriz — direita topo
  LC: {x: 480, y: 310},  // v₃ Lojas Cerâmica — direita baixo
  CC: {x: 350, y: 420},  // v₄ Centro Comercial — baixo direita
  RM: {x: 210, y: 420},  // v₅ Rio Mogi Guaçu — baixo esquerda
  PE: {x: 80,  y: 310},  // v₆ Parque Estadual — esquerda baixo
  MH: {x: 130, y: 160}   // v₇ Museu Histórico — esquerda topo
};
// Ciclo hamiltoniano: v₁→v₂→v₇→v₄→v₃→v₆→v₅→v₁
var CYCLE = ['PC', 'IM', 'MH', 'CC', 'LC', 'PE', 'RM', 'PC'];
// Distâncias em km (com fator de rua aplicado)
var DISTS = [0.6, 0.8, 1.2, 2.0, 2.3, 1.0, 1.6];
var demoTimer = null;
var demoStep  = 0;

function resetDemo() {
  clearTimeout(demoTimer);
  demoStep = 0;
  document.getElementById('ham-edges').innerHTML = '';
  Object.keys(NODES).forEach(function(k) {
    var el = document.getElementById('n-' + k);
    if (el) el.setAttribute('class','graph-node');
  });
  for (var i = 0; i < 7; i++) {
    document.getElementById('step-' + i).classList.remove('active');
  }
  document.getElementById('total-km').textContent = '0,0 km';
  document.getElementById('demo-status').textContent = 'aguardando...';
  document.getElementById('demo-status').style.color = '#94A3B8';
  document.getElementById('result-badge').style.display = 'none';
  var btn = document.getElementById('btn-play');
  btn.disabled = false; btn.style.opacity = '1';
}

function iniciarDemo() {
  resetDemo();
  var btn = document.getElementById('btn-play');
  btn.disabled = true; btn.style.opacity = '.5';
  var pc = document.getElementById('n-PC');
  if (pc) pc.setAttribute('class','graph-node start visited');
  document.getElementById('demo-status').textContent = 'encontrando ciclo hamiltoniano...';
  document.getElementById('demo-status').style.color = '#10B981';
  avancarPasso();
}

function avancarPasso() {
  if (demoStep >= 7) {
    document.getElementById('demo-status').textContent = 'ciclo hamiltoniano \u2713';
    document.getElementById('result-badge').style.display = 'block';
    return;
  }
  var from = CYCLE[demoStep];
  var to   = CYCLE[demoStep + 1];
  document.getElementById('step-' + demoStep).classList.add('active');
  var f = NODES[from];
  var t = NODES[to];
  var g = document.getElementById('ham-edges');
  var line = document.createElementNS('http://www.w3.org/2000/svg','line');
  line.setAttribute('x1', f.x); line.setAttribute('y1', f.y);
  line.setAttribute('x2', t.x); line.setAttribute('y2', t.y);
  line.setAttribute('class','graph-edge-ham');
  g.appendChild(line);
  requestAnimationFrame(function() {
    requestAnimationFrame(function() { line.classList.add('drawn'); });
  });
  if (to !== 'PC') {
    var node = document.getElementById('n-' + to);
    if (node) node.setAttribute('class','graph-node visited');
  }
  var acum = 0;
  for (var i = 0; i <= demoStep; i++) acum += DISTS[i];
  document.getElementById('total-km').textContent = acum.toFixed(1) + ' km';
  demoStep++;
  demoTimer = setTimeout(avancarPasso, 1100);
}
