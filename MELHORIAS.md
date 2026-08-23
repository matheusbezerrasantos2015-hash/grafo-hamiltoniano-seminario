# Melhorias implementadas — HamilRoute

Este documento resume o que foi alterado em relação à versão anterior do projeto,
para vocês conseguirem explicar as mudanças na apresentação (e no README).

## 1. Correção importante: a rota hamiltoniana agora é REALMENTE a ótima

**O problema:** a busca original (`encontrarCicloHamiltoniano`) parava no
**primeiro** ciclo hamiltoniano válido que encontrava — ou seja, ela resolvia
"existe um ciclo que passa por todos os vértices uma vez?" (um problema de
*decisão*), não "qual é o ciclo mais curto?" (que é o que os slides afirmam:
"rota otimizada", "39% mais eficiente"). Em um grafo completo (K₇, sem
arestas removidas), isso fazia o algoritmo devolver simplesmente a ordem
v₁→v₂→v₃→...→v₇→v₁, que não tem nenhuma garantia de ser a mais curta.

**A correção:** o algoritmo agora explora **todos os ciclos hamiltonianos
possíveis** (com poda por limite — *branch and bound* — para não ficar lento)
e guarda o de **menor distância total**. Isso é o que de fato garante que a
rota é ótima, e é consistente com a explicação de "O(n!) força bruta" que já
estava nos slides.

## 2. Rota "comum" agora é um algoritmo de verdade (heurística gulosa)

Antes, a "rota comum" era um caminho fixo digitado à mão no código
(`[0,2,4,0,1,3,5,6,5,3]`), não calculado por nenhum algoritmo. Agora é a
**heurística do vizinho mais próximo** (nearest neighbor): a cada passo, vai
para o ponto ativo mais próximo ainda não visitado. É a forma clássica de
comparar uma heurística aproximada com a solução exata em problemas de
roteamento (TSP) — e é uma resposta muito mais sólida se alguém perguntar
"como vocês calcularam a rota comum?".

## 3. Roteamento real de rua (OSRM)

O simulador agora busca, em segundo plano, a rota real a pé entre os pontos
via [OSRM](https://project-osrm.org/) (Open Source Routing Machine, gratuito),
usando as ruas de verdade em vez de linha reta. Se a internet falhar durante
a demo, ele cai automaticamente para a aproximação em linha reta — não trava.
Um aviso no topo do simulador (`status-roteamento`) mostra se as rotas reais
carregaram ou não.

## 4. Visualização do backtracking ("🔍 Ver a busca")

Novo checkbox no simulador. Quando ativado, antes de desenhar o ciclo final,
o mapa mostra o algoritmo **tentando caminhos e retrocedendo** (linha laranja
= avançou, linha cinza tracejada = retrocedeu). Isso torna o backtracking
visível, não só explicado em texto. Acima de ~4.000 passos (quando há muitos
pontos ativos) a animação passo a passo é pulada automaticamente para não
travar a demo — mas as estatísticas continuam corretas.

## 5. Estatísticas da busca em tempo real

Novo painel mostrando, depois de cada busca hamiltoniana: número de
tentativas, número de retrocessos, tempo de execução em milissegundos e o
valor de n! para o tamanho atual do problema. Torna concreto o "O(n!)" que
antes só aparecia como texto nos slides.

## 6. Escalar o problema (n > 7)

Três pontos turísticos extras (Estação Ferroviária, Zoológico Municipal,
Autódromo — coordenadas aproximadas, ajustem se quiserem precisão) podem ser
ligados via checkbox. Ativando-os, dá pra mostrar ao vivo o crescimento
combinatorial: n=7 → 5.040, n=10 → 3.628.800, com o tempo de busca real
crescendo junto (poucos ms para 7 pontos, algumas centenas de ms para 10).

## 7. Slide "Quem somos" com 3 integrantes

Adicionado o card do André (com bio placeholder — **preencham antes da
apresentação**) e os bios foram resumidos para 2-3 linhas cada.

## 8. Algoritmo de Dijkstra e Reestruturação dos Slides para Feira

- **Algoritmo de Dijkstra (Menor Caminho Ponto-a-Ponto)**: Adicionado o modo de interação "🎯 Menor Caminho (Dijkstra)" ($O(n^2)$, tempo polinomial $P$). Permite selecionar uma origem (★) e um destino (🏁), encontrando o menor caminho entre 2 pontos sem a obrigatoriedade de visitar todos os vértices. Fortalece o contraste didático entre problemas de rota ponto-a-ponto ($P$) e ciclos hamiltonianos ($NP$-completo).
- **Deck de Slides Encurtado e Reorganizado**: O deck de slides (`apresentacao_slides.html`) foi reestruturado de 11 para 9 slides diretos e visuais para estande da Semana da Ciência da Computação: inclusão do slide "O que é um Grafo?" (conceito básico), slide comparativo "Hamiltoniano vs Dijkstra" lado a lado, e simplificação dos blocos de código extensos.

## O que NÃO foi alterado

- Estrutura de pastas do projeto (`css/`, `js/`, arquivos na raiz)
- Stack (HTML/CSS/JS puro + Leaflet.js, sem frameworks)
- Layout visual geral dos slides e do simulador

## Pendências para vocês revisarem antes do dia

- [ ] Preencher a bio real do André (curso/semestre, função no projeto, área de interesse) no slide 2 e no README
- [ ] Conferir as coordenadas dos 3 pontos extras se forem usá-los na demo
- [ ] Testar o simulador com internet da FATEC/local do evento (o roteamento real depende de conexão com o OSRM)
- [ ] Rodar o simulador uma vez antes da apresentação pra já vir com o "✓ Rotas reais carregadas" pronto (fica em cache do navegador)
