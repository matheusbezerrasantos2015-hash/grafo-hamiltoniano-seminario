# HamilRoute — Grafos Hamiltonianos em Roteiros Turísticos

Projeto acadêmico da disciplina **Matemática Discreta** — Desenvolvimento de Software Multiplataforma (DSM), 3º semestre, FATEC Porto Ferreira.

Aplicação prática de **Ciclos Hamiltonianos** na otimização de roteiros turísticos para a cidade de **Porto Ferreira — SP**, com mapa real (Leaflet.js + OpenStreetMap), simulador interativo e apresentação de slides.

---

## 🎯 Sobre o projeto

Porto Ferreira tem 7 pontos turísticos relevantes. A pergunta central do projeto:

> Como visitar todos os 7 pontos exatamente uma vez, sem revisitas, no menor percurso possível?

A resposta é modelar a cidade como um **grafo completo K₇** — onde cada ponto turístico é um vértice e cada via urbana entre dois pontos é uma aresta — e encontrar o **ciclo hamiltoniano** que conecta todos os vértices exatamente uma vez e retorna à origem.

### Resultado

> Estes números são calculados **ao vivo pelo simulador** (busca exata pelo ciclo de menor distância + roteamento real de rua via OSRM quando disponível), então variam conforme o ponto de partida escolhido e a conexão com a internet no momento. Os valores abaixo são um exemplo típico com partida na Praça Central (v₁):

| Métrica | Rota Gulosa (heurística) | Rota Hamiltoniana (ótima) | Menor Caminho (Dijkstra) |
|---|---|---|---|
| Distância | ~23.6 km | ~21.5 km | Menor caminho direto de A para B (ex: 2.1 km para v₁→v₇) |
| Tempo a pé | ~4h 43min | ~4h 18min | Calculado dinamicamente conforme modal |
| Método | Vizinho mais próximo (aproximado) | Busca exata por backtracking com poda (ótimo global) | Relaxamento iterativo de arestas $O(n^2)$ |
| Foco | Ciclo por todos os pontos | Ciclo por TODOS os pontos | Rota ponto-a-ponto entre 2 pontos específicos |

**A rota hamiltoniana é sempre igual ou mais curta que a gulosa** (visita todos os pontos), enquanto o **Dijkstra** resolve o problema distinto de ir de uma origem a um destino específico no menor trajeto possível.

---

## 📂 Estrutura do projeto

```
.
├── index.html                    # Painel central — links para slides, simulador e mockup
├── apresentacao_slides.html       # Apresentação de 9 slides (navegação por teclado)
├── simulador_hamiltoniano.html    # Simulador interativo com mapa real de Porto Ferreira
├── leaflet.js / leaflet.css       # Biblioteca de mapas (Leaflet.js v1.9.4)
├── images/                        # Ícones de marcadores do Leaflet
└── css/
    ├── variables.css              # Paleta de cores e tokens de design
    ├── reset.css                  # Reset CSS base
    ├── base.css                   # Estilos compartilhados
    ├── index.css                  # Estilos do painel central
    ├── slides_apresentacao.css    # Estilos da apresentação
    └── simulador.css              # Estilos do simulador
```

---

## 🚀 Como abrir

O projeto é **100% estático** — HTML, CSS e JavaScript puro, sem frameworks e sem necessidade de servidor ou build.

1. Clone o repositório:
   ```bash
   git clone https://github.com/SEU_USUARIO/grafo-hamiltoniano-seminario.git
   cd grafo-hamiltoniano-seminario
   ```
2. Abra `index.html` no navegador (recomendado: Google Chrome).

> **Nota:** o simulador (`simulador_hamiltoniano.html`) carrega o mapa via Leaflet/OpenStreetMap, então é necessário estar conectado à internet para visualizar os tiles do mapa real de Porto Ferreira.

### Atalhos do painel central

| Atalho | Ação |
|---|---|
| `Alt + 1` | Abre a apresentação de slides |
| `Alt + 2` | Abre o simulador interativo |
| `Alt + 3` | Abre o mockup mobile (se disponível) |

### Navegação dos slides

| Tecla | Ação |
|---|---|
| `→` / `Espaço` | Próximo slide |
| `←` | Slide anterior |

---

## 🧮 Modelagem matemática

- **G = (V, E)** — grafo completo K₇
- **|V| = 7** — vértices (pontos turísticos)
- **|E| = 21** — arestas (todas as combinações C(7,2))
- **Ciclo hamiltoniano** — usa 7 das 21 arestas, visitando cada vértice exatamente uma vez
- **Complexidade** — O(n!) força bruta; para n=7, são 5.040 combinações possíveis

### Os 7 pontos turísticos (vértices)

1. Praça Central (ponto de partida)
2. Igreja Matriz
3. Parque Estadual
4. Museu Histórico
5. Rio Mogi Guaçu
6. Centro Comercial
7. Lojas de Cerâmica (Porto Ferreira é o maior polo cerâmico do Brasil)

---

## 🛠️ Stack

- **HTML5 / CSS3 / JavaScript** — puro, sem frameworks
- **Leaflet.js v1.9.4** — mapa interativo
- **OpenStreetMap** — tiles do mapa real de Porto Ferreira

---

## 👥 Equipe

| Nome | Função |
|---|---|
| Matheus Bezerra | Desenvolvedor Fullstack — arquitetura, algoritmo hamiltoniano, simulador |
| Lucas Galvão | Desenvolvedor Frontend — design, slides, visualização do grafo |
| André | [preencher: semestre, função no projeto e área de interesse] |

**Disciplina:** Matemática Discreta · DSM · 3º Semestre · 2025
**Instituição:** FATEC Porto Ferreira

---

## 📄 Licença

Projeto acadêmico — uso educacional.
