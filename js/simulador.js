// ==================== INVENTÁRIO DE VÉRTICES (NÓS) ====================
// Mapeamento geográfico real de Porto Ferreira - SP
// Os 7 primeiros pontos (id 0-6) são o grafo principal da apresentação.
// Os 3 últimos (id 7-9, extra: true) são pontos OPCIONAIS usados apenas
// para demonstrar ao vivo como o custo O(n!) cresce quando n aumenta.
const nos = [
  {
    id: 0, rotulo: "v₁", icone: "🏛️", nome: "Praça Central",
    lat: -21.8535, lng: -47.4794,
    desc: "A Praça Cornélio Procópio (Praça da Matriz) é o marco zero de Porto Ferreira, com o histórico coreto e a Igreja Matriz de São Sebastião na mesma praça."
  },
  {
    id: 1, rotulo: "v₂", icone: "⛪", nome: "Igreja Matriz",
    lat: -21.8531, lng: -47.4796,
    desc: "A Paróquia de São Sebastião, com sua fachada com pinturas de 1962 do artista italiano Antônio Maria Nardi, é o marco histórico-religioso central."
  },
  {
    id: 2, rotulo: "v₃", icone: "🌲", nome: "Parque Estadual",
    lat: -21.8544, lng: -47.4290,
    desc: "A Mata do Procópio — Parque Estadual com 611 hectares de mata nativa às margens do Rio Mogi Guaçu, área de preservação ambiental da cidade."
  },
  {
    id: 3, rotulo: "v₄", icone: "📜", nome: "Museu Histórico",
    lat: -21.8512, lng: -47.4899,
    desc: "Museu Histórico e Pedagógico Prof. Flávio da Silva Oliveira (antigo Lourenço Filho), instalado no Parque Linear Dorival Braga com acervo sobre a história local."
  },
  {
    id: 4, rotulo: "v₅", icone: "🌊", nome: "Rio Mogi Guaçu",
    lat: -21.8468, lng: -47.4790,
    desc: "Porto do Rio Mogi Guaçu — origem histórica da cidade, famoso pela culinária de peixes e pela Ponte Metálica, início do desenvolvimento de Porto Ferreira."
  },
  {
    id: 5, rotulo: "v₆", icone: "🏢", nome: "Centro Comercial",
    lat: -21.8520, lng: -47.4760,
    desc: "Centro comercial e administrativo da cidade, com alto fluxo de cidadãos e visitantes, próximo à Prefeitura Municipal e centro bancário."
  },
  {
    id: 6, rotulo: "v₇", icone: "🏺", nome: "Lojas de Cerâmica",
    lat: -21.8505, lng: -47.4645,
    desc: "O polo cerâmico da Via Anhanguera (SP-215 / Av. Eng. Nicolau) — maior shopping a céu aberto da América Latina que rendeu à cidade o título de Capital Nacional da Cerâmica Artística."
  },
  // ---- pontos extras (desativados por padrão, ver "Escalar o problema") ----
  {
    id: 7, rotulo: "v₈", icone: "🚂", nome: "Estação Ferroviária", extra: true,
    lat: -21.8513, lng: -47.4782,
    desc: "Antiga Estação Ferroviária da Companhia Paulista em Porto Ferreira, atual Centro Cultural."
  },
  {
    id: 8, rotulo: "v₉", icone: "🐾", nome: "Zoológico / Parque Ecológico", extra: true,
    lat: -21.8637, lng: -47.4792,
    desc: "Parque Ecológico Municipal Henriqueta Libertucci em Porto Ferreira."
  },
  {
    id: 9, rotulo: "v₁₀", icone: "🏎️", nome: "Autódromo / Kartódromo", extra: true,
    lat: -21.8385, lng: -47.4580,
    desc: "Kartódromo e área de eventos esportivos de Porto Ferreira."
  }
];

/**
 * DISTÂNCIA EM LINHA RETA ENTRE DUAS COORDENADAS (fórmula de Haversine)
 * Substitui a antiga matriz de distâncias digitada à mão por um cálculo
 * reproduzível a partir das coordenadas reais de cada ponto.
 */
function distanciaHaversine(a, b) {
  const R = 6371; // raio médio da Terra em km
  const dLat = (b.lat - a.lat) * Math.PI / 180;
  const dLng = (b.lng - a.lng) * Math.PI / 180;
  const lat1 = a.lat * Math.PI / 180;
  const lat2 = b.lat * Math.PI / 180;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
}

/** Monta a matriz NxN de distâncias em linha reta para todos os pontos (ativos ou não) */
function construirMatrizDistancias() {
  const matriz = [];
  for (let i = 0; i < nos.length; i++) {
    matriz.push([]);
    for (let j = 0; j < nos.length; j++) {
      matriz[i].push(i === j ? 0 : distanciaHaversine(nos[i], nos[j]));
    }
  }
  return matriz;
}

// Matriz de distâncias em linha reta (km), calculada a partir das coordenadas reais
const matrizDistancias = construirMatrizDistancias();

// Matriz de distâncias REAIS de rua, preenchida de forma assíncrona via OSRM
// (Open Source Routing Machine). Chave "i-j" (i<j) -> { km, geometry: [[lat,lng],...] }
let matrizDistanciasReais = {};

// DEFINIÇÕES DAS VELOCIDADES E FATORES POR MODO DE TRANSPORTE
// fator_real é usado SOMENTE quando não há rota real de rua carregada
// (compensa o fato de a linha reta ser mais curta que o caminho real).
const VELOCIDADES = {
  pe:    { kmh: 5,   label: "A pé",   fator_real: 1.35 },
  bike:  { kmh: 15,  label: "Bike",   fator_real: 1.25 },
  moto:  { kmh: 40,  label: "Moto",   fator_real: 1.20 },
  carro: { kmh: 30,  label: "Carro",  fator_real: 1.30 }
};

// Estado da simulação e variáveis globais
let map = null;
let markers = [];
let noPartida = 0; // padrão: v1
let noDestino = 6; // padrão: v7 (Lojas de Cerâmica)
let destacadoId = -1;
let modoTransporte = 'pe';
let modoEdicao = false;
let modoDebug = false; // "ver a busca" (backtracking)
let arestasRemovidas = new Set();

// Conjunto dos pontos atualmente ativos no grafo (os 7 principais por padrão)
let pontosAtivos = new Set([0, 1, 2, 3, 4, 5, 6]);

let temporizador = null;
let simulando = false;
let distanciaAcumulada = 0;

// Mapa de arestas inativas: key "i-j" → L.polyline
let polylineInativas = {};
// Array de polylines ativas (rota sendo animada)
let polylinesAtivas = [];

// LayerGroups
let layerInativas = null;
let layerAtivas   = null;

// Inicializar elementos da interface ao carregar
window.onload = function() {
  inicializarMapa();
  atualizarMatrizAdjacencia();
  atualizarPainelEscala();
  carregarRoteamentoReal(); // busca rotas reais de rua em segundo plano (não bloqueia a UI)
};

/**
 * INICIALIZAR MAPA INTERATIVO REAL (LEAFLET.JS)
 */
function inicializarMapa() {
  if (typeof L === 'undefined') {
    console.error("Leaflet.js não foi carregado.");
    return;
  }

  // Centraliza em Porto Ferreira SP (com base na média das coordenadas)
  map = L.map('mapa', {
    center: [-21.8515, -47.4750],
    zoom: 14,
    zoomControl: true,
    attributionControl: true,
    // Em mobile, o scroll de dois dedos é padrão do Leaflet.
    // tapTolerance maior facilita o toque nos marcadores com o dedo.
    tapTolerance: 15
  });

  L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 19,
    attribution: '&copy; OpenStreetMap'
  }).addTo(map);

  // Inicializar LayerGroups para arestas
  layerInativas = L.layerGroup().addTo(map);
  layerAtivas   = L.layerGroup().addTo(map);

  // Adicionar marcadores para cada nó do grafo (inclusive os extras, que começam ocultos)
  nos.forEach(no => {
    const markerIcon = L.divIcon({
      className: '',
      html: `<div class="marcador-container">
               <div class="no-marcador ${no.id === noPartida ? 'partida' : ''} ${no.id === noDestino ? 'destino' : ''}" id="marcador-${no.id}">
                 <span class="no-icone">${no.icone}</span>
                 <span class="no-rotulo">${no.rotulo}</span>
               </div>
               <div class="no-legenda">${no.nome}</div>
             </div>`,
      iconSize: [50, 50],
      iconAnchor: [25, 25]
    });

    const marker = L.marker([no.lat, no.lng], { icon: markerIcon });
    marker.on('click', () => selecionarNo(no.id));

    marker.on('mouseover', () => {
      if (!simulando) {
        for (let j = 0; j < nos.length; j++) {
          if (j === no.id) continue;
          const key = no.id < j ? `${no.id}-${j}` : `${j}-${no.id}`;
          if (polylineInativas[key]) {
            polylineInativas[key].setStyle({ opacity: 0.8, weight: 2, color: '#2563EB' });
          }
        }
      }
    });

    marker.on('mouseout', () => {
      if (!simulando) {
        for (let j = 0; j < nos.length; j++) {
          if (j === no.id) continue;
          const key = no.id < j ? `${no.id}-${j}` : `${j}-${no.id}`;
          if (polylineInativas[key] && !arestasRemovidas.has(key)) {
            polylineInativas[key].setStyle({ opacity: 0.2, weight: 1, color: '#94A3B8' });
          }
        }
      }
    });

    // Só entra no mapa se o ponto já estiver ativo (os extras começam ocultos)
    if (pontosAtivos.has(no.id)) marker.addTo(map);
    markers[no.id] = marker;
  });

  desenharGrafoCompleto();
  atualizarTabelaComparativa();
}

/**
 * ROTEAMENTO REAL DE RUA (OSRM) — busca em segundo plano
 * Para cada par de pontos ATIVOS, pede ao OSRM a rota real a pé e guarda
 * a distância (km) e a geometria da rua para desenhar no mapa.
 * Se a internet falhar, o simulador continua funcionando com a
 * aproximação em linha reta (matrizDistancias) — degradação graciosa.
 */
async function carregarRoteamentoReal() {
  const statusEl = document.getElementById('status-roteamento');
  const ativos = nosAtivosArray();
  const pares = [];
  for (let i = 0; i < ativos.length; i++) {
    for (let j = i + 1; j < ativos.length; j++) pares.push([ativos[i], ativos[j]]);
  }

  let falhas = 0;
  for (const [i, j] of pares) {
    const key = `${i}-${j}`;
    if (matrizDistanciasReais[key]) continue; // já buscado antes
    try {
      const url = `https://router.project-osrm.org/route/v1/foot/${nos[i].lng},${nos[i].lat};${nos[j].lng},${nos[j].lat}?overview=full&geometries=geojson`;
      const resp = await fetch(url);
      const dados = await resp.json();
      const rota = dados.routes && dados.routes[0];
      if (rota) {
        matrizDistanciasReais[key] = {
          km: rota.distance / 1000,
          geometry: rota.geometry.coordinates.map(c => [c[1], c[0]]) // [lng,lat] -> [lat,lng]
        };
      } else {
        falhas++;
      }
    } catch (e) {
      falhas++;
    }
  }

  if (statusEl) {
    if (falhas === pares.length && pares.length > 0) {
      statusEl.textContent = '⚠️ Rotas reais indisponíveis agora — usando aproximação em linha reta.';
      statusEl.className = 'status-roteamento indisponivel';
    } else {
      statusEl.textContent = '✓ Rotas reais de rua carregadas (OpenStreetMap / OSRM).';
      statusEl.className = 'status-roteamento pronto';
    }
  }

  // Atualiza tudo que depende de distância agora que temos dados melhores
  atualizarTabelaComparativa();
}

/**
 * PROJETAR E DESENHAR ARESTAS DO GRAFO (apenas entre pontos ativos)
 */
function desenharGrafoCompleto() {
  layerInativas.clearLayers();
  polylineInativas = {};
  const ativos = nosAtivosArray();

  for (let ii = 0; ii < ativos.length; ii++) {
    for (let jj = ii + 1; jj < ativos.length; jj++) {
      const i = ativos[ii], j = ativos[jj];
      const key = `${i}-${j}`;
      const isRemovida = arestasRemovidas.has(key);

      const latlngs = [
        [nos[i].lat, nos[i].lng],
        [nos[j].lat, nos[j].lng]
      ];

      const options = isRemovida && modoEdicao
        ? { color: 'rgba(220,38,38,0.3)', weight: 2, dashArray: '5 5', interactive: true }
        : isRemovida
        ? { color: 'transparent', weight: 0, interactive: false }
        : {
            color: '#94A3B8',
            weight: modoEdicao ? 3 : 1,
            opacity: modoEdicao ? 0.6 : 0.2,
            interactive: modoEdicao
          };

      const poly = L.polyline(latlngs, options);

      if (modoEdicao && !isRemovida) {
        poly.on('click', (e) => { L.DomEvent.stopPropagation(e); clicarAresta(i, j); });
        poly.on('mouseover', () => poly.setStyle({ opacity: 1, weight: 4 }));
        poly.on('mouseout',  () => poly.setStyle({ opacity: 0.6, weight: 3 }));
      }
      if (modoEdicao && isRemovida) {
        poly.on('click', (e) => { L.DomEvent.stopPropagation(e); clicarAresta(i, j); });
      }

      polylineInativas[key] = poly;
      layerInativas.addLayer(poly);
    }
  }
}

/**
 * FUNÇÕES DE APOIO PARA "ESCALAR O PROBLEMA" (pontos extras)
 */
function nosAtivosArray() {
  return Array.from(pontosAtivos).sort((a, b) => a - b);
}

function fatorial(n) {
  let r = 1;
  for (let i = 2; i <= n; i++) r *= i;
  return r;
}

/** Liga/desliga um ponto extra no grafo e atualiza tudo que depende dele */
function togglePontoExtra(id, ativo) {
  if (ativo) {
    pontosAtivos.add(id);
    if (markers[id]) markers[id].addTo(map);
  } else {
    pontosAtivos.delete(id);
    if (markers[id]) map.removeLayer(markers[id]);
    if (noPartida === id) definirPartida(0); // se removeu o ponto de partida, volta pro padrão
  }
  arestasRemovidas.clear(); // evita ficar com arestas "removidas" apontando pra nó agora inativo
  resetarGrafo();
  desenharGrafoCompleto();
  atualizarMatrizAdjacencia();
  atualizarPainelEscala();
  carregarRoteamentoReal(); // busca rotas reais também para o novo ponto (em segundo plano)
}

/** Atualiza os números de |V|, |E| e n! exibidos, conforme os pontos ativos mudam */
function atualizarPainelEscala() {
  const n = pontosAtivos.size;
  const arestas = (n * (n - 1)) / 2;
  const elV = document.getElementById('def-num-vertices');
  const elE = document.getElementById('def-num-arestas');
  const elF = document.getElementById('def-num-combinacoes');
  const elStatF = document.getElementById('stat-fatorial');
  if (elV) elV.textContent = n;
  if (elE) elE.textContent = arestas;
  if (elF) elF.textContent = fatorial(n).toLocaleString('pt-BR');
  if (elStatF) elStatF.textContent = fatorial(n).toLocaleString('pt-BR');
}

/**
 * HEURÍSTICA GULOSA (VIZINHO MAIS PRÓXIMO) — "rota comum" honesta
 * Em vez de um caminho fixo digitado à mão, esta é uma rota de verdade
 * calculada algoritmicamente: a cada passo, vai para o ponto ativo mais
 * próximo ainda não visitado. É um algoritmo real de TSP aproximado —
 * só que, por ser guloso, normalmente NÃO encontra o caminho ótimo.
 */
function calcularRotaGulosa(origem) {
  const ativos = nosAtivosArray();
  let atual = origem;
  let visitados = new Set([origem]);
  let rota = [origem];

  while (visitados.size < ativos.length) {
    let menorDist = Infinity;
    let proximo = -1;
    for (const j of ativos) {
      if (visitados.has(j)) continue;
      const key = atual < j ? `${atual}-${j}` : `${j}-${atual}`;
      if (arestasRemovidas.has(key)) continue;
      const d = distanciaEdgeReal(atual, j);
      if (d < menorDist) { menorDist = d; proximo = j; }
    }
    if (proximo === -1) return { sucesso: false, rota }; // ficou bloqueada pelas arestas removidas
    visitados.add(proximo);
    rota.push(proximo);
    atual = proximo;
  }

  const keyFechamento = atual < origem ? `${atual}-${origem}` : `${origem}-${atual}`;
  if (arestasRemovidas.has(keyFechamento)) return { sucesso: false, rota };
  rota.push(origem);
  return { sucesso: true, rota };
}

/**
 * ATUALIZAR DETALHE DO LOCAL SELECIONADO E PERMITIR ALTERAR PARTIDA
 */
function selecionarNo(id) {
  destacadoId = id;

  nos.forEach(no => {
    const marker = document.getElementById(`marcador-${no.id}`);
    if (marker) {
      marker.classList.toggle('destacado', no.id === id);
    }
  });

  const no = nos[id];
  const detalheCorpo = document.getElementById("detalhe-corpo");
  detalheCorpo.className = "detalhe-no";
  detalheCorpo.innerHTML = `
    <h3>${no.nome} (${no.rotulo})</h3>
    <p style="margin-bottom:4px;"><strong>Coordenadas:</strong> ${no.lat.toFixed(4)}, ${no.lng.toFixed(4)}</p>
    <p style="margin-bottom:8px;">${no.desc}</p>
    <div style="display:flex;flex-direction:column;gap:6px;">
      <button onclick="definirPartida(${no.id})" class="btn-definir-partida">★ Iniciar rota daqui (Origem)</button>
      <button onclick="definirDestino(${no.id})" class="btn-definir-destino">🏁 Definir como destino (Dijkstra)</button>
    </div>
  `;
  document.getElementById('secao-no').style.display = 'block';
  window._noSelecionado = no.id;
}

/**
 * DEFINIR PONTO DE PARTIDA LIVRE (ORIGEM)
 */
function definirPartida(id) {
  noPartida = id;

  // Se a nova partida for igual ao destino atual, limpa o destino
  if (noDestino === id) {
    noDestino = -1;
    const txtDestino = document.getElementById("txt-destino");
    if (txtDestino) txtDestino.innerText = "Nenhum (clique em um ponto)";
  }

  nos.forEach(no => {
    const marker = document.getElementById(`marcador-${no.id}`);
    if (marker) {
      marker.classList.toggle('partida', no.id === id);
      marker.classList.toggle('destino', no.id === noDestino && noDestino !== -1);
    }
  });

  const no = nos[id];
  const txtPartida = document.getElementById("txt-partida");
  if (txtPartida) txtPartida.innerText = `${no.nome} (${no.rotulo})`;

  if (!simulando) {
    resetarGrafo();
  }
}

/**
 * DEFINIR PONTO DE DESTINO LIVRE (PARA DIJKSTRA)
 */
function definirDestino(id) {
  if (id === noPartida) {
    document.getElementById("txt-status").innerText = "O destino não pode ser o mesmo ponto de partida!";
    document.getElementById("txt-status").style.color = "#7C3AED";
    return;
  }

  noDestino = id;

  nos.forEach(no => {
    const marker = document.getElementById(`marcador-${no.id}`);
    if (marker) {
      marker.classList.toggle('destino', no.id === id);
    }
  });

  const no = nos[id];
  const txtDestino = document.getElementById("txt-destino");
  if (txtDestino) txtDestino.innerText = `${no.nome} (${no.rotulo})`;

  if (!simulando) {
    resetarGrafo();
  }
}

/**
 * SELETOR DE MODO DE TRANSPORTE
 */
function setTransporte(modo) {
  modoTransporte = modo;

  document.querySelectorAll('.btn-transporte').forEach(btn => {
    btn.classList.toggle('ativo', btn.getAttribute('data-modo') === modo);
  });

  atualizarMétricas(distanciaAcumulada);
  atualizarTabelaComparativa();
}

/**
 * MODO DEBUG: liga/desliga a visualização do backtracking passo a passo
 */
function toggleModoDebug(ativo) {
  modoDebug = ativo;
}

/**
 * ATUALIZAR MATRIZ DE ADJACÊNCIA EM REAL-TIME (apenas pontos ativos)
 */
function atualizarMatrizAdjacencia(ativoU = -1, ativoV = -1) {
  const container = document.getElementById('matriz-container');
  if (!container) return;

  const ativos = nosAtivosArray();
  let html = `<table class="matriz-adj" style="width: 100%; border-collapse: collapse; font-family: var(--fonte-codigo); font-size: 11px; text-align: center;">`;

  html += `<thead><tr><th style="padding: 4px; border: 1px solid var(--cor-borda);"></th>`;
  for (const j of ativos) {
    html += `<th style="padding: 4px; border: 1px solid var(--cor-borda); font-weight: 600; color: var(--cor-secundaria);">${nos[j].rotulo}</th>`;
  }
  html += `</tr></thead><tbody>`;

  for (const i of ativos) {
    html += `<tr><td style="padding: 4px; border: 1px solid var(--cor-borda); font-weight: 600; background-color: var(--cor-fundo); color: var(--cor-secundaria);">${nos[i].rotulo}</td>`;
    for (const j of ativos) {
      let valor = 1;
      if (i === j) {
        valor = 0;
      } else {
        const key = i < j ? `${i}-${j}` : `${j}-${i}`;
        if (arestasRemovidas.has(key)) valor = 0;
      }

      let cl = "";
      if ((i === ativoU && j === ativoV) || (i === ativoV && j === ativoU)) {
        cl = "celula-ativa";
      }

      html += `<td class="${cl}" style="padding: 4px; border: 1px solid var(--cor-borda);">${valor}</td>`;
    }
    html += `</tr>`;
  }
  html += `</tbody></table>`;
  container.innerHTML = html;
}

/**
 * MODO EDIÇÃO: REMOVER E RESTAURAR ARESTAS
 */
function toggleModoEdicao(ativo) {
  modoEdicao = ativo;
  document.getElementById('btn-restaurar').style.display = ativo ? 'inline-flex' : 'none';
  document.getElementById('legenda-edicao').style.display = ativo ? 'flex' : 'none';
  desenharGrafoCompleto();
}

function clicarAresta(i, j) {
  const key = i < j ? `${i}-${j}` : `${j}-${i}`;
  if (arestasRemovidas.has(key)) {
    arestasRemovidas.delete(key);
  } else {
    arestasRemovidas.add(key);
  }
  desenharGrafoCompleto();
  atualizarMatrizAdjacencia();
  atualizarTabelaComparativa();
}

function restaurarArestas() {
  arestasRemovidas.clear();
  desenharGrafoCompleto();
  atualizarMatrizAdjacencia();
  atualizarTabelaComparativa();
}

/**
 * DISTÂNCIA "REAL" DE UMA ARESTA (u,v)
 * Usa a rota real de rua (OSRM) quando disponível; caso contrário,
 * cai para a linha reta corrigida pelo fator do modo de transporte.
 */
function distanciaEdgeReal(u, v) {
  const key = u < v ? `${u}-${v}` : `${v}-${u}`;
  const config = VELOCIDADES[modoTransporte];
  if (matrizDistanciasReais[key]) {
    return matrizDistanciasReais[key].km;
  }
  return matrizDistancias[u][v] * config.fator_real;
}

/**
 * CALCULAR DISTÂNCIA TOTAL "REAL" DE UMA ROTA (já em km reais/aproximados)
 */
function calcularDistanciaRota(rotaArray) {
  let soma = 0;
  for (let i = 0; i < rotaArray.length - 1; i++) {
    soma += distanciaEdgeReal(rotaArray[i], rotaArray[i + 1]);
  }
  return soma;
}

/**
 * CALCULAR E ATUALIZAR AS MÉTRICAS EM TEMPO REAL
 * distanciaReal já vem em km reais (não precisa multiplicar de novo)
 */
function atualizarMétricas(distanciaReal) {
  const config = VELOCIDADES[modoTransporte];
  const tempoHoras = distanciaReal / config.kmh;

  document.getElementById('txt-distancia').innerText = `${distanciaReal.toFixed(1)} km`;

  const tempoMinutos = Math.round(tempoHoras * 60);
  const horas = Math.floor(tempoMinutos / 60);
  const minutos = tempoMinutos % 60;

  document.getElementById('txt-tempo').innerText =
    horas > 0 ? `${horas}h ${minutos.toString().padStart(2, '0')}min` : `${minutos}min`;

  document.getElementById('txt-modo').innerText = config.label;
}

/**
 * ATUALIZAR DADOS DA TABELA COMPARATIVA DINAMICAMENTE
 */
function atualizarTabelaComparativa() {
  const config = VELOCIDADES[modoTransporte];

  // Rota gulosa (heurística)
  const gulosa = calcularRotaGulosa(noPartida);
  if (gulosa.sucesso) {
    const distC = calcularDistanciaRota(gulosa.rota);
    const tempoC_minutos = Math.round((distC / config.kmh) * 60);
    const horasC = Math.floor(tempoC_minutos / 60);
    const minsC = tempoC_minutos % 60;
    document.getElementById('tab-dist-comum').innerText = `~${distC.toFixed(1)} km`;
    document.getElementById('tab-tempo-comum').innerText = horasC > 0 ? `${horasC}h ${minsC.toString().padStart(2,'0')}min` : `${minsC}min`;
  } else {
    document.getElementById('tab-dist-comum').innerText = "Bloqueada";
    document.getElementById('tab-tempo-comum').innerText = "N/A";
  }

  // Rota hamiltoniana (busca exata)
  const hamilton = encontrarCicloHamiltoniano(noPartida);
  if (hamilton.sucesso) {
    const distH = calcularDistanciaRota(hamilton.rota);
    const tempoH_minutos = Math.round((distH / config.kmh) * 60);
    const horasH = Math.floor(tempoH_minutos / 60);
    const minsH = tempoH_minutos % 60;
    document.getElementById('tab-dist-hamilton').innerText = `~${distH.toFixed(1)} km`;
    document.getElementById('tab-tempo-hamilton').innerText = horasH > 0 ? `${horasH}h ${minsH.toString().padStart(2,'0')}min` : `${minsH}min`;
  } else {
    document.getElementById('tab-dist-hamilton').innerText = "Impossível";
    document.getElementById('tab-tempo-hamilton').innerText = "N/A";
  }
}

/**
 * HIGHLIGHT NÓS NOS MARCADORES DO LEAFLET
 */
function destacarNoAtivo(id, estado) {
  const markerDiv = document.getElementById(`marcador-${id}`);
  if (markerDiv) {
    let cls = "no-marcador";
    if (id === noPartida) cls += " partida";
    if (noDestino !== -1 && noDestino !== null && id === noDestino) cls += " destino";
    if (destacadoId === id) cls += " destacado";
    if (estado) cls += " " + estado;
    markerDiv.className = cls;
  }
}

function limparMarcadoresEstados() {
  for (const i of nosAtivosArray()) {
    const markerDiv = document.getElementById(`marcador-${i}`);
    if (markerDiv) {
      let cls = "no-marcador";
      if (i === noPartida) cls += " partida";
      if (noDestino !== -1 && noDestino !== null && i === noDestino) cls += " destino";
      if (destacadoId === i) cls += " destacado";
      markerDiv.className = cls;
    }
  }
}

/**
 * BLOQUEAR / DESBLOQUEAR INTERFACE
 */
function bloquearBotoes(bloquear) {
  document.getElementById("btn-comum").disabled = bloquear;
  document.getElementById("btn-hamilton").disabled = bloquear;
  const btnD = document.getElementById("btn-dijkstra");
  if (btnD) btnD.disabled = bloquear;
  document.getElementById("toggle-modo-edicao").disabled = bloquear;
}

/**
 * LIMPAR ESTADO ATIVO DO PERCURSO
 */
function limparRotaVisual() {
  clearTimeout(temporizador);
  clearInterval(temporizador);

  layerAtivas.clearLayers();
  polylinesAtivas = [];

  Object.values(polylineInativas).forEach(p => p.setStyle({ opacity: 0.2 }));

  document.getElementById("badge-sucesso").classList.remove("visivel");
  document.getElementById("badge-impossivel").classList.remove("visivel");

  limparMarcadoresEstados();

  distanciaAcumulada = 0;
  atualizarMétricas(0);
  atualizarMatrizAdjacencia();
}

/**
 * RESETAR COMPLETO
 */
function resetarGrafo() {
  limparRotaVisual();
  simulando = false;
  bloquearBotoes(false);

  document.getElementById("txt-status").innerText = "Aguardando interação...";
  document.getElementById("txt-status").style.color = "var(--cor-secundaria)";

  const detalheCorpo = document.getElementById("detalhe-corpo");
  detalheCorpo.className = "detalhe-no";
  detalheCorpo.innerHTML = "";
  document.getElementById('secao-no').style.display = 'none';
  document.getElementById('secao-progresso').style.display = 'none';
  document.getElementById('secao-comparativo').style.display = 'none';
  document.getElementById('secao-estatisticas').style.display = 'none';

  const mathSeq = document.getElementById('math-seq');
  if (mathSeq) { mathSeq.innerText = 'Aguardando rota...'; }
  atualizarTrilha([], pontosAtivos.size);
  atualizarGuia('idle',
    'Como usar o simulador',
    'Escolha um <strong>modo de transporte</strong>, depois clique em <strong>Rota Hamiltoniana</strong> para ver o algoritmo.',
    'Clique em qualquer marcador no mapa para ver detalhes do local'
  );

  destacadoId = -1;
  limparMarcadoresEstados();
  atualizarTabelaComparativa();
}

/**
 * ESCRITA DE SEQUÊNCIA MATEMÁTICA
 */
function atualizarNotacaoMatematica(vetorRota, indexAtivo, cor = "var(--cor-azul)") {
  const mathSeqEl = document.getElementById("math-seq");
  if (!mathSeqEl) return;

  let sequenciaFormatada = "";
  for (let i = 0; i <= indexAtivo; i++) {
    sequenciaFormatada += nos[vetorRota[i]].rotulo;
    if (i < vetorRota.length - 1 && i < indexAtivo) sequenciaFormatada += " → ";
  }

  mathSeqEl.innerText = sequenciaFormatada;
  mathSeqEl.style.color = cor;
}

/**
 * EXECUTAR ROTA GULOSA (HEURÍSTICA)
 */
function iniciarRotaComum() {
  if (simulando) return;
  limparRotaVisual();

  const { sucesso, rota } = calcularRotaGulosa(noPartida);

  if (!sucesso) {
    document.getElementById('txt-status').innerText = "Rota gulosa ficou bloqueada pelas arestas removidas!";
    document.getElementById('txt-status').style.color = "var(--cor-vermelho)";
    document.getElementById('badge-impossivel').classList.add('visivel');
    return;
  }

  simulando = true;
  bloquearBotoes(true);

  document.getElementById("txt-status").innerText = "Simulando rota gulosa (heurística)...";
  document.getElementById("txt-status").style.color = "var(--cor-vermelho)";

  atualizarGuia('running',
    'Rota Gulosa em execução',
    'A cada passo, o algoritmo <strong>vai sempre para o ponto mais próximo</strong> ainda não visitado. É rápido, mas não garante o menor percurso total.',
    'Compare com a Rota Hamiltoniana para ver a diferença'
  );
  document.getElementById('secao-progresso').style.display = 'block';
  document.getElementById('progresso-titulo').textContent = 'Rota Gulosa (Heurística)';
  document.getElementById('secao-comparativo').style.display = 'none';
  document.getElementById('secao-estatisticas').style.display = 'none';
  atualizarTrilha([], pontosAtivos.size);

  animarCaminho(rota, "var(--cor-vermelho)", "ativo", false);
}

/**
 * EXECUTAR ROTA HAMILTONIANA (BUSCA EXATA), com visualização opcional do backtracking
 */
function iniciarRotaHamiltoniana() {
  if (simulando) return;
  limparRotaVisual();

  const resultado = encontrarCicloHamiltoniano(noPartida);

  if (!resultado.sucesso) {
    document.getElementById('txt-status').innerText = "Nenhum ciclo hamiltoniano possível nesta configuração.";
    document.getElementById('txt-status').style.color = "var(--cor-vermelho)";
    document.getElementById('badge-impossivel').classList.add('visivel');
    atualizarEstatisticasBusca(resultado);
    return;
  }

  simulando = true;
  bloquearBotoes(true);

  document.getElementById("txt-status").innerText = modoDebug ? "Explorando o espaço de busca..." : "Simulando ciclo Hamiltoniano...";
  document.getElementById("txt-status").style.color = "var(--cor-azul)";

  atualizarGuia('running',
    'Ciclo Hamiltoniano em execução',
    'Cada vértice é visitado <strong>exatamente uma vez</strong>. Este é o ciclo hamiltoniano ótimo encontrado pela busca recursiva (backtracking).',
    'Observe que o roteiro retorna ao ponto de partida sem repetir nenhum local'
  );
  document.getElementById('secao-progresso').style.display = 'block';
  document.getElementById('progresso-titulo').textContent = 'Ciclo Hamiltoniano';
  document.getElementById('secao-comparativo').style.display = 'none';
  atualizarTrilha([], pontosAtivos.size);
  atualizarEstatisticasBusca(resultado);

  const rodarAnimacaoFinal = () => animarCaminho(resultado.rota, "var(--cor-azul)", "hamiltoniano", true);

  // Com pontos extras ativos a busca pode gerar dezenas de milhares de passos —
  // animar cada um travaria a demo, então acima de um limite pulamos direto
  // pro resultado final (as estatísticas continuam mostrando o total real).
  const LIMITE_PASSOS_ANIMAVEIS = 4000;
  if (modoDebug && resultado.passos.length <= LIMITE_PASSOS_ANIMAVEIS) {
    animarBuscaDebug(resultado.passos, rodarAnimacaoFinal);
  } else {
    if (modoDebug) {
      document.getElementById('txt-status').innerText =
        `${resultado.tentativas.toLocaleString('pt-BR')} tentativas exploradas — passos demais pra animar, indo direto ao resultado.`;
    }
    rodarAnimacaoFinal();
  }
}

/**
 * ALGORITMO DE DIJKSTRA (MENOR CAMINHO PONTO-A-PONTO)
 * Encontra o caminho de menor custo entre dois vértices específicos (origem → destino).
 * Complexidade: O(n²) — relaxamento iterativo das arestas.
 * Respeita pontosAtivos e arestasRemovidas.
 */
function dijkstra(origem, destino) {
  const ativos = nosAtivosArray();
  let dist = {};
  let prev = {};
  let unvisited = new Set(ativos);

  for (const v of ativos) {
    dist[v] = Infinity;
    prev[v] = null;
  }
  dist[origem] = 0;

  let passos = [];

  while (unvisited.size > 0) {
    let u = null;
    let minD = Infinity;
    for (const node of unvisited) {
      if (dist[node] < minD) {
        minD = dist[node];
        u = node;
      }
    }

    if (u === null || dist[u] === Infinity) break;
    unvisited.delete(u);

    if (u === destino) break;

    for (const v of unvisited) {
      const key = u < v ? `${u}-${v}` : `${v}-${u}`;
      if (arestasRemovidas.has(key)) continue;

      const weight = distanciaEdgeReal(u, v);
      const alt = dist[u] + weight;
      if (alt < dist[v]) {
        dist[v] = alt;
        prev[v] = u;
        passos.push({ tipo: 'avanco', u, v, dist: alt });
      }
    }
  }

  let caminho = [];
  let curr = destino;
  if (dist[destino] !== Infinity) {
    while (curr !== null) {
      caminho.unshift(curr);
      curr = prev[curr];
    }
  }

  return {
    sucesso: caminho.length > 0 && caminho[0] === origem,
    caminho,
    distancia: dist[destino],
    passos,
    noInicial: origem,
    noFinal: destino
  };
}

/**
 * EXECUTAR MENOR CAMINHO (DIJKSTRA)
 */
function iniciarDijkstra() {
  if (simulando) return;
  limparRotaVisual();

  if (noDestino === -1 || noDestino === null || isNaN(noDestino)) {
    document.getElementById('txt-status').innerText = "Selecione um ponto de destino clicando em um marcador no mapa!";
    document.getElementById('txt-status').style.color = "#7C3AED";
    return;
  }

  if (noPartida === noDestino) {
    document.getElementById('txt-status').innerText = "A origem e o destino devem ser pontos diferentes!";
    document.getElementById('txt-status').style.color = "#7C3AED";
    return;
  }

  if (!pontosAtivos.has(noPartida) || !pontosAtivos.has(noDestino)) {
    document.getElementById('txt-status').innerText = "A origem e o destino devem ser pontos ativos no mapa!";
    document.getElementById('txt-status').style.color = "#7C3AED";
    return;
  }

  const resultado = dijkstra(noPartida, noDestino);

  if (!resultado.sucesso) {
    document.getElementById('txt-status').innerText = `Sem caminho possível de ${nos[noPartida].rotulo} para ${nos[noDestino].rotulo}.`;
    document.getElementById('txt-status').style.color = "var(--cor-vermelho)";
    document.getElementById('badge-impossivel').classList.add('visivel');
    return;
  }

  simulando = true;
  bloquearBotoes(true);

  document.getElementById("txt-status").innerText = `Calculando menor caminho (Dijkstra: ${nos[noPartida].rotulo} → ${nos[noDestino].rotulo})...`;
  document.getElementById("txt-status").style.color = "#7C3AED";

  atualizarGuia('running',
    'Menor Caminho (Dijkstra) em execução 🎯',
    `Calculando a rota mais curta de <strong>${nos[noPartida].nome} (${nos[noPartida].rotulo})</strong> até <strong>${nos[noDestino].nome} (${nos[noDestino].rotulo})</strong> em tempo polinomial O(n²).`,
    'Dijkstra calcula a rota ponto-a-ponto entre 2 locais sem precisar visitar todos os outros'
  );

  document.getElementById('secao-progresso').style.display = 'block';
  document.getElementById('progresso-titulo').textContent = `Menor Caminho (Dijkstra: ${nos[noPartida].rotulo} → ${nos[noDestino].rotulo})`;
  document.getElementById('secao-comparativo').style.display = 'none';
  document.getElementById('secao-estatisticas').style.display = 'none';
  atualizarTrilha([], pontosAtivos.size);

  animarCaminho(resultado.caminho, "#7C3AED", "dijkstra", false);
}

/**
 * VISUALIZAÇÃO DO BACKTRACKING — mostra o algoritmo tentando caminhos
 * e retrocedendo (linhas laranja = avanço, cinza tracejado = retrocesso)
 * antes de desenhar o ciclo final ótimo.
 */
function animarBuscaDebug(passos, aoConcluir) {
  layerAtivas.clearLayers();
  let i = 0;
  // Passos demais deixariam a demo lenta — acelera o intervalo conforme o total
  const delay = passos.length > 300 ? 8 : passos.length > 100 ? 18 : 35;

  const passoInterval = setInterval(() => {
    if (i >= passos.length) {
      clearInterval(passoInterval);
      layerAtivas.clearLayers();
      aoConcluir();
      return;
    }
    const p = passos[i];
    const cor = p.tipo === 'avanco' ? '#F59E0B' : '#94A3B8';
    const poly = L.polyline(
      [[nos[p.u].lat, nos[p.u].lng], [nos[p.v].lat, nos[p.v].lng]],
      { color: cor, weight: 2, opacity: p.tipo === 'avanco' ? 0.9 : 0.35, dashArray: p.tipo === 'retrocesso' ? '2 4' : null, interactive: false }
    );
    layerAtivas.addLayer(poly);
    document.getElementById('txt-status').innerText =
      `Explorando... passo ${i + 1}/${passos.length} (${p.tipo === 'avanco' ? 'tentando' : 'retrocedendo'})`;
    i++;
  }, delay);
}

/**
 * SIMULADOR GENÉRICO DE ANIMAÇÃO DE CAMINHOS (rota final, já decidida)
 */
function animarCaminho(vetorRota, corAresta, estadoNo, eHamiltoniano) {
  let index = 0;
  layerAtivas.clearLayers();
  polylinesAtivas = [];

  atualizarNotacaoMatematica(vetorRota, 0, corAresta);
  destacarNoAtivo(vetorRota[0], estadoNo);

  Object.values(polylineInativas).forEach(p => p.setStyle({ opacity: 0.05 }));

  temporizador = setInterval(() => {
    if (index >= vetorRota.length - 1) {
      clearInterval(temporizador);
      simulando = false;
      bloquearBotoes(false);
      document.getElementById('txt-status').innerText = 'Percurso finalizado.';
      document.getElementById('txt-status').style.color = 'var(--cor-verde)';
      Object.values(polylineInativas).forEach(p => p.setStyle({ opacity: 0.2 }));
      atualizarMatrizAdjacencia();
      if (eHamiltoniano) {
        document.getElementById('badge-sucesso').classList.add('visivel');
        atualizarGuia('success',
          'Ciclo Hamiltoniano encontrado! ✓',
          'Todos os pontos foram visitados <strong>exatamente uma vez</strong>. O ciclo retornou ao ponto de partida.',
          null
        );
        const gulosa = calcularRotaGulosa(noPartida);
        const dGulosa = gulosa.sucesso ? calcularDistanciaRota(gulosa.rota) : 0;
        const dHamilton = distanciaAcumulada;
        atualizarComparativoVisual(dGulosa, dHamilton);
        atualizarTabelaComparativa();
        document.getElementById('secao-comparativo').style.display = 'block';
      } else if (estadoNo === 'dijkstra') {
        atualizarGuia('success',
          'Menor Caminho (Dijkstra) concluído! 🎯',
          `Caminho mais curto de <strong>${nos[noPartida].rotulo}</strong> para <strong>${nos[noDestino].rotulo}</strong> finalizado (${distanciaAcumulada.toFixed(1)} km).`,
          'Dijkstra tem complexidade O(n²), enquanto o Hamiltoniano é O(n!)'
        );
      }
      return;
    }

    const u = vetorRota[index];
    const v = vetorRota[index + 1];

    // Usa a geometria real de rua se disponível (OSRM); senão, linha reta
    const keyReal = u < v ? `${u}-${v}` : `${v}-${u}`;
    const geometria = matrizDistanciasReais[keyReal] && matrizDistanciasReais[keyReal].geometry;
    const pontosLinha = geometria || [[nos[u].lat, nos[u].lng], [nos[v].lat, nos[v].lng]];

    const poly = L.polyline(pontosLinha, { color: corAresta, weight: 4, opacity: 1, interactive: false });
    layerAtivas.addLayer(poly);
    polylinesAtivas.push(poly);

    destacarNoAtivo(v, estadoNo);

    const distTrecho = distanciaEdgeReal(u, v);
    distanciaAcumulada += distTrecho;
    atualizarMétricas(distanciaAcumulada);
    atualizarMatrizAdjacencia(u, v);

    index++;
    atualizarNotacaoMatematica(vetorRota, index, corAresta);

    atualizarTrilha(vetorRota.slice(0, index + 1), pontosAtivos.size);
    const elMiD = document.getElementById('mi-distancia');
    const elMiT = document.getElementById('mi-tempo');
    if (elMiD) elMiD.textContent = document.getElementById('txt-distancia').innerText;
    if (elMiT) elMiT.textContent = document.getElementById('txt-tempo').innerText;
  }, 600);
}

/**
 * SOLVER DE CICLO HAMILTONIANO (busca exata por backtracking)
 * Explora TODOS os ciclos hamiltonianos válidos (não para no primeiro que
 * encontra) e guarda o de MENOR distância total — isso é o que garante
 * que a rota é realmente ótima, não apenas "uma rota qualquer que funciona".
 * Usa poda por limite (branch and bound): se um caminho parcial já ficou
 * mais longo que a melhor rota encontrada até agora, esse ramo é abandonado.
 * Também registra estatísticas (tentativas, retrocessos, tempo) e o passo
 * a passo da busca (para o "modo debug" visual).
 */
function encontrarCicloHamiltoniano(noInicial) {
  const ativos = nosAtivosArray();
  let tentativas = 0;
  let retrocessos = 0;
  let passos = [];
  let melhorRota = null;
  let melhorDistancia = Infinity;

  let rotaAtual = [noInicial];
  let visitados = new Set([noInicial]);
  let distanciaAtual = 0;

  function busca(u) {
    tentativas++;
    if (visitados.size === ativos.length) {
      const key = u < noInicial ? `${u}-${noInicial}` : `${noInicial}-${u}`;
      if (!arestasRemovidas.has(key)) {
        const distTotal = distanciaAtual + distanciaEdgeReal(u, noInicial);
        passos.push({ tipo: 'avanco', u, v: noInicial });
        if (distTotal < melhorDistancia) {
          melhorDistancia = distTotal;
          melhorRota = [...rotaAtual, noInicial];
        }
      }
      return;
    }

    for (const v of ativos) {
      if (v === u || visitados.has(v)) continue;
      const key = u < v ? `${u}-${v}` : `${v}-${u}`;
      if (arestasRemovidas.has(key)) continue;

      const distAresta = distanciaEdgeReal(u, v);
      // poda: se esse ramo já ficou pior que a melhor rota conhecida, nem tenta
      if (distanciaAtual + distAresta >= melhorDistancia) continue;

      visitados.add(v);
      rotaAtual.push(v);
      distanciaAtual += distAresta;
      passos.push({ tipo: 'avanco', u, v });

      busca(v);

      // desfaz a escolha e tenta o próximo candidato
      rotaAtual.pop();
      visitados.delete(v);
      distanciaAtual -= distAresta;
      retrocessos++;
      passos.push({ tipo: 'retrocesso', u, v });
    }
  }

  const inicioMs = (typeof performance !== 'undefined') ? performance.now() : Date.now();
  busca(noInicial);
  const tempoMs = ((typeof performance !== 'undefined') ? performance.now() : Date.now()) - inicioMs;

  return {
    sucesso: melhorRota !== null,
    rota: melhorRota || [noInicial],
    tentativas, retrocessos, passos, tempoMs,
    n: ativos.length,
    distancia: melhorDistancia === Infinity ? null : melhorDistancia
  };
}

// ============================================================
// FUNÇÕES AUXILIARES DO PAINEL DIDÁTICO
// ============================================================

/** Atualiza o bloco de guia de estado contextual */
function atualizarGuia(estado, titulo, texto, dica) {
  const icones = {
    idle:         { char: '⬡', cls: 'guia-icone-idle' },
    running:      { char: '◎', cls: 'guia-icone-running' },
    success:      { char: '✓', cls: 'guia-icone-success' },
    fail:         { char: '✗', cls: 'guia-icone-fail' }
  };
  const ic = icones[estado] || icones.idle;
  const el = document.getElementById('guia-estado');
  if (!el) return;
  el.innerHTML = `
    <div class="guia-icone ${ic.cls}">${ic.char}</div>
    <div class="guia-conteudo">
      <h3 class="guia-titulo">${titulo}</h3>
      <p class="guia-texto">${texto}</p>
      ${dica ? `<div class="guia-dica">💡 ${dica}</div>` : ''}
    </div>
  `;
}

/** Renderiza a trilha de vértices percorridos */
function atualizarTrilha(rotaAtual, totalNos) {
  const container = document.getElementById('trilha-vertices');
  if (!container) return;
  const ativos = nosAtivosArray();
  let html = '';
  ativos.forEach((id, idx) => {
    const posNaRota = rotaAtual.indexOf(id);
    const eAtual = rotaAtual.length > 0 && rotaAtual[rotaAtual.length - 1] === id;
    const foiVisitado = posNaRota !== -1 && !eAtual;
    let cls = 'trilha-no';
    if (foiVisitado) cls += ' visitado';
    if (eAtual)      cls += ' atual';
    if (idx > 0) html += '<span class="trilha-seta">→</span>';
    html += `<div class="${cls}">${nos[id].rotulo}</div>`;
  });
  container.innerHTML = html;
  const visitados = new Set(rotaAtual).size;
  const el = document.getElementById('mi-visitados');
  if (el) el.textContent = `${visitados} / ${totalNos}`;
}

/** Atualiza as barras e o badge de ganho no comparativo visual */
function atualizarComparativoVisual(distGulosa, distHamilton) {
  const maxDist = Math.max(distGulosa, distHamilton, 0.1);
  const pctGulosa   = Math.round((distGulosa   / maxDist) * 100);
  const pctHamilton = Math.round((distHamilton / maxDist) * 100);
  const bc = document.getElementById('barra-comum');
  const bh = document.getElementById('barra-hamilton');
  if (bc) bc.style.width = pctGulosa   + '%';
  if (bh) bh.style.width = pctHamilton + '%';
  const vc = document.getElementById('comp-val-comum');
  const vh = document.getElementById('comp-val-hamilton');
  if (vc) vc.textContent = distGulosa.toFixed(1)   + ' km';
  if (vh) vh.textContent = distHamilton.toFixed(1) + ' km';
  if (distGulosa > 0 && distHamilton > 0) {
    const ganho = Math.round(((distGulosa - distHamilton) / distGulosa) * 100);
    const elGain = document.getElementById('comp-gain');
    const elPct  = document.getElementById('comp-gain-pct');
    if (elGain && elPct && ganho > 0) {
      elPct.textContent = ganho + '%';
      elGain.style.display = 'block';
    }
  }
}

/** Atualiza o painel de estatísticas da busca (tentativas, retrocessos, tempo) */
function atualizarEstatisticasBusca(resultado) {
  const secao = document.getElementById('secao-estatisticas');
  if (secao) secao.style.display = 'block';
  const elT = document.getElementById('stat-tentativas');
  const elR = document.getElementById('stat-retrocessos');
  const elTempo = document.getElementById('stat-tempo');
  const elF = document.getElementById('stat-fatorial');
  if (elT) elT.textContent = resultado.tentativas.toLocaleString('pt-BR');
  if (elR) elR.textContent = resultado.retrocessos.toLocaleString('pt-BR');
  if (elTempo) elTempo.textContent = `${resultado.tempoMs.toFixed(1)} ms`;
  if (elF) elF.textContent = fatorial(resultado.n).toLocaleString('pt-BR');
}

/* === LEGENDA RECOLHÍVEL (MOBILE) === */
(function inicializarLegendaMobile() {
  const btn = document.getElementById('btn-legenda-toggle');
  const legenda = document.getElementById('legenda-mapa');
  if (!btn || !legenda) return;

  // Ao clicar no botão, alterna entre aberto e fechado
  btn.addEventListener('click', (e) => {
    e.stopPropagation();
    legenda.classList.toggle('aberta');
  });

  // Ao clicar fora da legenda e do botão, fecha a legenda
  document.addEventListener('click', (e) => {
    if (!legenda.contains(e.target) && e.target !== btn) {
      legenda.classList.remove('aberta');
    }
  });
})();
