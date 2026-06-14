// ==================== INVENTÁRIO DE VÉRTICES (NÓS) ====================
// Mapeamento geográfico real de Porto Ferreira - SP
const nos = [
  {
    id: 0, rotulo: "v₁", nome: "Praça Central",
    lat: -21.8520, lng: -47.4770,
    desc: "A Praça Cornélio Procópio é o marco zero de Porto Ferreira, com o histórico coreto e a Igreja Matriz de São Sebastião na mesma praça."
  },
  {
    id: 1, rotulo: "v₂", nome: "Igreja Matriz",
    lat: -21.8508, lng: -47.4758,
    desc: "A Paróquia de São Sebastião, com sua fachada com pinturas de 1962 do artista italiano Antônio Maria Nardi, é o marco histórico-religioso central."
  },
  {
    id: 2, rotulo: "v₃", nome: "Parque Estadual",
    lat: -21.8480, lng: -47.4820,
    desc: "A Mata do Procópio — Parque Estadual com 611 hectares de mata nativa às margens do Rio Mogi Guaçu, área de preservação ambiental da cidade."
  },
  {
    id: 3, rotulo: "v₄", nome: "Museu Histórico",
    lat: -21.8510, lng: -47.4740,
    desc: "Museu Histórico e Pedagógico Prof. Lourenço Filho, instalado no antigo prédio da cadeia pública, com acervo sobre história ferroviária e arqueológica da região."
  },
  {
    id: 4, rotulo: "v₅", nome: "Rio Mogi Guaçu",
    lat: -21.8560, lng: -47.4810,
    desc: "Porto do Rio Mogi Guaçu — origem histórica da cidade, famoso pela culinária de peixes e pela Ponte Metálica, início do desenvolvimento de Porto Ferreira."
  },
  {
    id: 5, rotulo: "v₆", nome: "Centro Comercial",
    lat: -21.8530, lng: -47.4730,
    desc: "Centro comercial e administrativo da cidade, com alto fluxo de cidadãos e visitantes, próximo à Prefeitura Municipal na Praça Cornélio Procópio."
  },
  {
    id: 6, rotulo: "v₇", nome: "Lojas de Cerâmica",
    lat: -21.8490, lng: -47.4640,
    desc: "O polo cerâmico da Via Anhanguera — maior shopping a céu aberto da América Latina com ~240 lojas, que rendeu à cidade o título de Capital Nacional da Cerâmica Artística."
  }
];

// Matriz de distâncias aproximadas em Km em linha reta (baseadas nas coordenadas reais)
const matrizDistancias = [
  [0,   0.2, 0.6, 0.5, 0.8, 0.4, 1.5],  // v1
  [0.2, 0,   0.6, 0.4, 0.9, 0.4, 1.5],  // v2
  [0.6, 0.6, 0,   0.6, 0.9, 0.9, 1.9],  // v3
  [0.5, 0.4, 0.6, 0,   1.0, 0.3, 1.1],  // v4
  [0.8, 0.9, 0.9, 1.0, 0,   0.9, 1.9],  // v5
  [0.4, 0.4, 0.9, 0.3, 0.9, 0,   1.2],  // v6
  [1.5, 1.5, 1.9, 1.1, 1.9, 1.2, 0  ]   // v7
];

// DEFINIÇÕES DAS VELOCIDADES E FATORES POR MODO DE TRANSPORTE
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
let destacadoId = -1;
let modoTransporte = 'pe';
let modoEdicao = false;
let arestasRemovidas = new Set();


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
  // atualizarTabelaComparativa() foi movida para dentro de inicializarMapa()
  atualizarMatrizAdjacencia();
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
    attributionControl: true
  });

  L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 19,
    attribution: '&copy; OpenStreetMap'
  }).addTo(map);

  // Inicializar LayerGroups para arestas
  layerInativas = L.layerGroup().addTo(map);
  layerAtivas   = L.layerGroup().addTo(map);

  // Adicionar marcadores para cada nó do grafo
  nos.forEach(no => {
    const markerIcon = L.divIcon({
      className: '',
      html: `<div class="marcador-container">
               <div class="no-marcador ${no.id === noPartida ? 'partida' : ''}" id="marcador-${no.id}">
                 <span class="no-rotulo">${no.rotulo}</span>
               </div>
               <div class="no-legenda">${no.nome}</div>
             </div>`,
      iconSize: [48, 48],
      iconAnchor: [24, 24]
    });

    const marker = L.marker([no.lat, no.lng], { icon: markerIcon }).addTo(map);
    marker.on('click', () => selecionarNo(no.id));
    
    marker.on('mouseover', () => {
      if (!simulando) {
        // Ilumina apenas as arestas conectadas a este nó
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
        // Restaura todas as arestas inativas para o estado padrão
        for (let j = 0; j < nos.length; j++) {
          if (j === no.id) continue;
          const key = no.id < j ? `${no.id}-${j}` : `${j}-${no.id}`;
          if (polylineInativas[key] && !arestasRemovidas.has(key)) {
            polylineInativas[key].setStyle({ opacity: 0.2, weight: 1, color: '#94A3B8' });
          }
        }
      }
    });

    markers.push(marker);
  });

  desenharGrafoCompleto();
  // Atualiza tabela após marcadores e polylines estarem prontos
  atualizarTabelaComparativa();
}

/**
 * PROJETAR E DESENHAR ARESTAS DO GRAFO COMPLETO (K_7)
 */
function desenharGrafoCompleto() {
  layerInativas.clearLayers();
  polylineInativas = {};

  for (let i = 0; i < nos.length; i++) {
    for (let j = i + 1; j < nos.length; j++) {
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
 * DYNAMIC ROTATION HELPERS FOR SELECTED START POINT
 */
function obterRotaComumRotacionada(origem) {
  const caminhoBase = [0, 2, 4, 0, 1, 3, 5, 6, 5, 3];
  const idx = caminhoBase.indexOf(origem);
  if (idx === -1) return [0, 2, 4, 0, 1, 3, 5, 6, 5, 3, 0];
  
  const rotacionado = [...caminhoBase.slice(idx), ...caminhoBase.slice(0, idx)];
  rotacionado.push(origem);
  return rotacionado;
}

function obterRotaHamiltonianaRotacionada(origem) {
  const cicloBase = [0, 2, 1, 3, 5, 6, 4];
  const idx = cicloBase.indexOf(origem);
  if (idx === -1) return [0, 2, 1, 3, 5, 6, 4, 0];
  
  const rotacionado = [...cicloBase.slice(idx), ...cicloBase.slice(0, idx)];
  rotacionado.push(origem);
  return rotacionado;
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
    <button onclick="definirPartida(${no.id})" class="btn-definir-partida">★ Iniciar rota daqui</button>
  `;
  document.getElementById('secao-no').style.display = 'block';
  window._noSelecionado = no.id;
}

/**
 * DEFINIR PONTO DE PARTIDA LIVRE
 */
function definirPartida(id) {
  noPartida = id;
  
  // Atualizar classe 'partida' visualmente nos marcadores
  nos.forEach(no => {
    const marker = document.getElementById(`marcador-${no.id}`);
    if (marker) {
      marker.classList.toggle('partida', no.id === id);
    }
  });

  // Atualizar o Badge de Partida
  const no = nos[id];
  document.getElementById("txt-partida").innerText = `${no.nome} (${no.rotulo})`;
  
  // Se não houver simulação rodando, reseta e atualiza métricas e tabela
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
 * ATUALIZAR MATRIZ DE ADJACÊNCIA 7x7 EM REAL-TIME
 */
function atualizarMatrizAdjacencia(ativoU = -1, ativoV = -1) {
  const container = document.getElementById('matriz-container');
  if (!container) return;
  
  let html = `<table class="matriz-adj" style="width: 100%; border-collapse: collapse; font-family: var(--fonte-codigo); font-size: 11px; text-align: center;">`;
  
  // Header row
  html += `<thead><tr><th style="padding: 4px; border: 1px solid var(--cor-borda);"></th>`;
  for (let j = 0; j < nos.length; j++) {
    html += `<th style="padding: 4px; border: 1px solid var(--cor-borda); font-weight: 600; color: var(--cor-secundaria);">${nos[j].rotulo}</th>`;
  }
  html += `</tr></thead><tbody>`;
  
  for (let i = 0; i < nos.length; i++) {
    html += `<tr><td style="padding: 4px; border: 1px solid var(--cor-borda); font-weight: 600; background-color: var(--cor-fundo); color: var(--cor-secundaria);">${nos[i].rotulo}</td>`;
    for (let j = 0; j < nos.length; j++) {
      let valor = 1;
      if (i === j) {
        valor = 0;
      } else {
        const key = i < j ? `${i}-${j}` : `${j}-${i}`;
        if (arestasRemovidas.has(key)) {
          valor = 0;
        }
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
 * CALCULAR DISTÂNCIA TOTAL DE UMA ROTA COM BASE NA MATRIZ DE DISTÂNCIAS
 */
function calcularDistanciaRota(rotaArray) {
  let sum = 0;
  for (let i = 0; i < rotaArray.length - 1; i++) {
    sum += matrizDistancias[rotaArray[i]][rotaArray[i+1]];
  }
  return sum;
}

/**
 * CALCULAR E ATUALIZAR AS MÉTRICAS EM TEMPO REAL
 */
function atualizarMétricas(distLinhaReta) {
  const config = VELOCIDADES[modoTransporte];
  const distReal = distLinhaReta * config.fator_real;
  const tempoHoras = distReal / config.kmh;
  
  document.getElementById('txt-distancia').innerText = `${distReal.toFixed(1)} km`;
  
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
  
  // Rota comum
  const rotaC = obterRotaComumRotacionada(noPartida);
  const distC_linha = calcularDistanciaRota(rotaC);
  const distC_real = distC_linha * config.fator_real;
  const tempoC_horas = distC_real / config.kmh;
  const tempoC_minutos = Math.round(tempoC_horas * 60);
  const horasC = Math.floor(tempoC_minutos / 60);
  const minsC = tempoC_minutos % 60;
  
  document.getElementById('tab-dist-comum').innerText = `~${distC_real.toFixed(1)} km`;
  document.getElementById('tab-tempo-comum').innerText = horasC > 0 ? `${horasC}h ${minsC.toString().padStart(2,'0')}min` : `${minsC}min`;

  // Rota hamiltoniana
  const { sucesso, rota } = encontrarCicloHamiltoniano(noPartida);
  if (sucesso) {
    const cicloH = rota;
    const distH_linha = calcularDistanciaRota(cicloH);
    const distH_real = distH_linha * config.fator_real;
    const tempoH_horas = distH_real / config.kmh;
    const tempoH_minutos = Math.round(tempoH_horas * 60);
    const horasH = Math.floor(tempoH_minutos / 60);
    const minsH = tempoH_minutos % 60;

    document.getElementById('tab-dist-hamilton').innerText = `~${distH_real.toFixed(1)} km`;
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
    markerDiv.className = "no-marcador" + (id === noPartida ? " partida" : "");
    if (destacadoId === id) markerDiv.classList.add("destacado");
    if (estado) markerDiv.classList.add(estado);
  }
}

function limparMarcadoresEstados() {
  for (let i = 0; i < nos.length; i++) {
    const markerDiv = document.getElementById(`marcador-${i}`);
    if (markerDiv) {
      markerDiv.className = "no-marcador" + (i === noPartida ? " partida" : "");
      if (destacadoId === i) markerDiv.classList.add("destacado");
    }
  }
}

/**
 * BLOQUEAR / DESBLOQUEAR INTERFACE
 */
function bloquearBotoes(bloquear) {
  document.getElementById("btn-comum").disabled = bloquear;
  document.getElementById("btn-hamilton").disabled = bloquear;
  document.getElementById("toggle-modo-edicao").disabled = bloquear;
}

/**
 * LIMPAR ESTADO ATIVO DO PERCURSO
 */
function limparRotaVisual() {
  clearTimeout(temporizador);
  clearInterval(temporizador);
  
  layerAtivas.clearLayers();     // Linhas ativas removidas do mapa
  polylinesAtivas = [];
  
  // Restaura opacidade das inativas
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

  // Limpar painel lateral
  const detalheCorpo = document.getElementById("detalhe-corpo");
  detalheCorpo.className = "detalhe-no";
  detalheCorpo.innerHTML = "";
  document.getElementById('secao-no').style.display = 'none';
  document.getElementById('secao-progresso').style.display = 'none';
  document.getElementById('secao-comparativo').style.display = 'none';

  const mathSeq = document.getElementById('math-seq');
  if (mathSeq) { mathSeq.innerText = 'Aguardando rota...'; }
  atualizarTrilha([], 7);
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
function atualizarNotacaoMatematica(vetorRota, indexAtivo, eHamiltoniano) {
  const mathSeqEl = document.getElementById("math-seq");
  if (!mathSeqEl) return;
  
  let sequenciaFormatada = "";
  for (let i = 0; i <= indexAtivo; i++) {
    sequenciaFormatada += nos[vetorRota[i]].rotulo;
    if (i < vetorRota.length - 1) {
      sequenciaFormatada += " → ";
    }
  }
  
  mathSeqEl.innerText = sequenciaFormatada;
  mathSeqEl.style.color = eHamiltoniano ? "var(--cor-azul)" : "var(--cor-vermelho)";
}

/**
 * EXECUTAR ROTA COMUM
 */
function iniciarRotaComum() {
  if (simulando) return;
  limparRotaVisual();
  
  const rotaC = obterRotaComumRotacionada(noPartida);
  
  // Validar se alguma aresta está removida
  let viavel = true;
  for (let i = 0; i < rotaC.length - 1; i++) {
    const u = rotaC[i];
    const v = rotaC[i+1];
    const key = u < v ? `${u}-${v}` : `${v}-${u}`;
    if (arestasRemovidas.has(key)) {
      viavel = false;
      break;
    }
  }
  
  if (!viavel) {
    document.getElementById('txt-status').innerText = "Rota comum contém arestas removidas!";
    document.getElementById('txt-status').style.color = "var(--cor-vermelho)";
    document.getElementById('badge-impossivel').classList.add('visivel');
    return;
  }
  
  simulando = true;
  bloquearBotoes(true);

  document.getElementById("txt-status").innerText = "Simulando rota redundante...";
  document.getElementById("txt-status").style.color = "var(--cor-vermelho)";

  atualizarGuia('running',
    'Rota Comum em execução',
    'Esta rota <strong>não é otimizada</strong> — passa pelos mesmos locais mais de uma vez. Observe as revisitas.',
    'Compare com a Rota Hamiltoniana para ver a diferença'
  );
  document.getElementById('secao-progresso').style.display = 'block';
  document.getElementById('progresso-titulo').textContent = 'Rota Comum';
  document.getElementById('secao-comparativo').style.display = 'none';
  atualizarTrilha([], 7);

  animarCaminho(rotaC, "var(--cor-vermelho)", "ativo", false);
}

/**
 * EXECUTAR ROTA HAMILTONIANA OTIMIZADA
 */
function iniciarRotaHamiltoniana() {
  if (simulando) return;
  limparRotaVisual();
  
  const { sucesso, rota } = encontrarCicloHamiltoniano(noPartida);
  
  if (!sucesso) {
    document.getElementById('txt-status').innerText = "Nenhum ciclo hamiltoniano possível nesta configuração.";
    document.getElementById('txt-status').style.color = "var(--cor-vermelho)";
    document.getElementById('badge-impossivel').classList.add('visivel');
    return;
  }

  const cicloH = rota;
  
  simulando = true;
  bloquearBotoes(true);

  document.getElementById("txt-status").innerText = "Simulando ciclo Hamiltoniano...";
  document.getElementById("txt-status").style.color = "var(--cor-azul)";

  atualizarGuia('running',
    'Ciclo Hamiltoniano em execução',
    'Cada vértice é visitado <strong>exatamente uma vez</strong>. Este é o ciclo hamiltoniano ótimo encontrado pela busca recursiva.',
    'Observe que o roteiro retorna ao ponto de partida sem repetir nenhum local'
  );
  document.getElementById('secao-progresso').style.display = 'block';
  document.getElementById('progresso-titulo').textContent = 'Ciclo Hamiltoniano';
  document.getElementById('secao-comparativo').style.display = 'none';
  atualizarTrilha([], 7);

  animarCaminho(cicloH, "var(--cor-azul)", "hamiltoniano", true);
}

/**
 * SIMULADOR GENÉRICO DE ANIMAÇÃO DE CAMINHOS
 */
function animarCaminho(vetorRota, corAresta, estadoNo, eHamiltoniano) {
  let index = 0;
  layerAtivas.clearLayers();
  polylinesAtivas = [];

  atualizarNotacaoMatematica(vetorRota, 0, eHamiltoniano);
  destacarNoAtivo(vetorRota[0], estadoNo);

  // Esmaece arestas inativas durante animação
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
          'Todos os 7 pontos foram visitados <strong>exatamente uma vez</strong>. O ciclo retornou ao ponto de partida.',
          null
        );
        // Calcular distâncias para o comparativo
        const config = VELOCIDADES[modoTransporte];
        const rotaC = obterRotaComumRotacionada(noPartida);
        const dComum = calcularDistanciaRota(rotaC) * config.fator_real;
        const dHamilton = distanciaAcumulada * config.fator_real;
        atualizarComparativoVisual(dComum, dHamilton);
        // Preencher tabela comparativa
        atualizarTabelaComparativa();
        document.getElementById('secao-comparativo').style.display = 'block';
      }
      return;
    }

    const u = vetorRota[index];
    const v = vetorRota[index + 1];

    const poly = L.polyline(
      [[nos[u].lat, nos[u].lng], [nos[v].lat, nos[v].lng]],
      { color: corAresta, weight: 4, opacity: 1, interactive: false }
    );
    layerAtivas.addLayer(poly);
    polylinesAtivas.push(poly);

    destacarNoAtivo(v, estadoNo);

    const distTrecho = matrizDistancias[u][v];
    distanciaAcumulada += distTrecho;
    atualizarMétricas(distanciaAcumulada);
    atualizarMatrizAdjacencia(u, v);

    index++;
    atualizarNotacaoMatematica(vetorRota, index, eHamiltoniano);

    // Atualizar trilha de vértices (usa apenas o trecho percorrido)
    atualizarTrilha(vetorRota.slice(0, index + 1), nos.length);
    // Espelhar métricas no painel inline
    const elMiD = document.getElementById('mi-distancia');
    const elMiT = document.getElementById('mi-tempo');
    if (elMiD) elMiD.textContent = document.getElementById('txt-distancia').innerText;
    if (elMiT) elMiT.textContent = document.getElementById('txt-tempo').innerText;
  }, 600);
}

/**
 * SOLVER DE CICLO HAMILTONIANO
 */
function encontrarCicloHamiltoniano(noInicial) {
  let rota = [noInicial];
  let visitados = new Set([noInicial]);

  function busca(u) {
    if (visitados.size === nos.length) {
      const key = u < noInicial ? `${u}-${noInicial}` : `${noInicial}-${u}`;
      if (!arestasRemovidas.has(key)) {
        rota.push(noInicial);
        return true;
      }
      return false;
    }

    for (let v = 0; v < nos.length; v++) {
      if (v === u) continue;
      const key = u < v ? `${u}-${v}` : `${v}-${u}`;
      if (arestasRemovidas.has(key)) continue;
      if (!visitados.has(v)) {
        visitados.add(v);
        rota.push(v);
        if (busca(v)) return true;
        rota.pop();
        visitados.delete(v);
      }
    }
    return false;
  }

  const sucesso = busca(noInicial);
  return { sucesso, rota };
}

// ============================================================
// FUNÇÕES AUXILIARES DO PAINEL DIDÁTICO v3.0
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
  const subs = ['₁','₂','₃','₄','₅','₆','₇'];
  let html = '';
  for (let i = 0; i < totalNos; i++) {
    const posNaRota = rotaAtual.indexOf(i);
    const eAtual = rotaAtual.length > 0 && rotaAtual[rotaAtual.length - 1] === i;
    const foiVisitado = posNaRota !== -1 && !eAtual;
    let cls = 'trilha-no';
    if (foiVisitado) cls += ' visitado';
    if (eAtual)      cls += ' atual';
    if (i > 0) html += '<span class="trilha-seta">→</span>';
    html += `<div class="${cls}">v${subs[i] || (i+1)}</div>`;
  }
  container.innerHTML = html;
  const visitados = new Set(rotaAtual).size;
  const el = document.getElementById('mi-visitados');
  if (el) el.textContent = `${visitados} / ${totalNos}`;
}

/** Atualiza as barras e o badge de ganho no comparativo visual */
function atualizarComparativoVisual(distComum, distHamilton) {
  const maxDist = Math.max(distComum, distHamilton, 0.1);
  const pctComum    = Math.round((distComum    / maxDist) * 100);
  const pctHamilton = Math.round((distHamilton / maxDist) * 100);
  const bc = document.getElementById('barra-comum');
  const bh = document.getElementById('barra-hamilton');
  if (bc) bc.style.width = pctComum    + '%';
  if (bh) bh.style.width = pctHamilton + '%';
  const vc = document.getElementById('comp-val-comum');
  const vh = document.getElementById('comp-val-hamilton');
  if (vc) vc.textContent = distComum.toFixed(1)    + ' km';
  if (vh) vh.textContent = distHamilton.toFixed(1) + ' km';
  if (distComum > 0 && distHamilton > 0) {
    const ganho = Math.round(((distComum - distHamilton) / distComum) * 100);
    const elGain = document.getElementById('comp-gain');
    const elPct  = document.getElementById('comp-gain-pct');
    if (elGain && elPct && ganho > 0) {
      elPct.textContent = ganho + '%';
      elGain.style.display = 'block';
    }
  }
}
