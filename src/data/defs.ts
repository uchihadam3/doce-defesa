/**
 * Doce Defesa — definições de jogo (doces, bichos, fases, loja).
 * Unidades: posição em casas (coluna 0..8, linha 0..4), tempo em segundos, velocidade em casas/s.
 */

export type SweetId = 'cupcake' | 'algodao' | 'paoDeMel' | 'brigadeiro' | 'beijinho' | 'casadinho' | 'limao' | 'pipoqueira' | 'jujuba' | 'pacoca' | 'brigPacoca' | 'rosquinha' | 'churros' | 'doceDeLeite' | 'bombom' | 'churrosChoc' | 'pipocaCaramelada' | 'bemCasado' | 'vela' | 'estrela' | 'pirulito' | 'suspiro' | 'cupcakeVela' | 'tortaLimao' | 'algodaoEstrela' | 'chocolateQuente' | 'picole' | 'casquinha' | 'napolitano' | 'chocMarsh' | 'picoleCoco' | 'casquinhaTrufada' | 'guardaChuva' | 'balaPicante' | 'peDeMoleque' | 'quindim' | 'cupcakePimenta' | 'quindimCoco' | 'peMel' | 'gengibre' | 'wafer' | 'biscoitoSorte' | 'macaron' | 'gengibreGlace' | 'macaronCoco' | 'waferChoc' | 'cajuzinho' | 'olhoSogra' | 'camafeu' | 'paoDeLo' | 'cajuCoco' | 'camafeuGlace' | 'boloNoivos' | 'chiclete' | 'confete' | 'mariaMole' | 'pudim' | 'rapadura' | 'balaDeCoco' | 'pamonha' | 'quebraQueixo' | 'trufa' | 'manjar' | 'sonho' | 'pave' | 'cupcakeOuro' | 'algodaoArcoIris' | 'boloDeRolo' | 'estrelaCadente';
export type AntKind = 'operaria' | 'tampinha' | 'mineira' | 'sargento' | 'batedora' | 'sauva' | 'soldado' | 'grilo' | 'lagarta' | 'vespa' | 'correicao' | 'besouro' | 'besourao' | 'sombra' | 'mariposa' | 'aranhinha' | 'aranha' | 'patinadora' | 'pulga' | 'ieti' | 'barao' | 'brasinha' | 'tatu' | 'cupim' | 'escorpiao' | 'joaninha' | 'caracol' | 'pedreira' | 'centopeia' | 'guarda' | 'cavadora' | 'alada' | 'rainha' | 'robo' | 'chicleteira' | 'empilhadeira' | 'gafanhoto' | 'morcego' | 'rinoceronte' | 'minhoca' | 'toupeira' | 'garcom' | 'mosca' | 'barata' | 'escaravelho';
export type PowerKind = 'granulado' | 'tamandua' | 'colher' | 'lua' | 'sol' | 'chuva' | 'trem' | 'arroz';
export type Tier = 0 | 1 | 2 | 3; // 0 = sem treino, 1 bronze, 2 prata, 3 ouro

export interface SweetDef {
  id: SweetId;
  name: string;
  role: 'ataque' | 'açúcar' | 'defesa' | 'controle' | 'especial';
  cost: number;
  bake: number; // tempo de forno (recarga) em s
  weight: number; // quantas formigas para levantar
  desc: string;
  how: string; // dica curta para o cartão
  /** compra/treino na loja */
  tiers: [string, string, string];
  card?: boolean; // aparece no forno (casadinho não: nasce de casamento)
}

export const SWEETS: Record<SweetId, SweetDef> = {
  cupcake: {
    id: 'cupcake', name: 'Cupcake Granulado', role: 'ataque', cost: 100, bake: 6, weight: 2, card: true,
    desc: 'Atira granulado colorido em tudo o que vier pela faixa.',
    how: 'Coloque e ele atira sozinho para a direita.',
    tiers: ['+25% de força', 'Atira 20% mais rápido', 'Ouro: o granulado atravessa e acerta a formiga de trás'],
  },
  algodao: {
    id: 'algodao', name: 'Algodão-Doce', role: 'açúcar', cost: 50, bake: 6, weight: 2, card: true,
    desc: 'Uma nuvem sonhadora que faz torrões de açúcar.',
    how: 'Faz um torrão de açúcar de tempos em tempos. Toque no torrão para pegar.',
    tiers: ['Primeiro torrão sai bem mais cedo', 'Faz torrões 15% mais rápido', 'Ouro: às vezes faz um torrão dourado (vale 50)'],
  },
  paoDeMel: {
    id: 'paoDeMel', name: 'Pão de Mel', role: 'defesa', cost: 50, bake: 20, weight: 3, card: true,
    desc: 'Pesado e teimoso: precisa de 3 formigas e elas demoram muito para conseguir levantar.',
    how: 'Coloque na frente: as formigas param nele.',
    tiers: ['As formigas demoram o dobro para levantá-lo', 'Precisa de 4 formigas', 'Ouro: quem carrega fica grudado e anda devagar'],
  },
  brigadeiro: {
    id: 'brigadeiro', name: 'Brigadeiro', role: 'ataque', cost: 150, bake: 26, weight: 2, card: true,
    desc: 'Cochila no forminho até a formiga chegar perto. Aí rola pela faixa derrubando todo mundo.',
    how: 'Rola quando uma formiga chega perto e explode no fim.',
    tiers: ['Fica pronto 25% mais rápido', 'Derruba 2 formigas a mais', 'Ouro: a explosão deixa uma poça de chocolate que gruda'],
  },
  beijinho: {
    id: 'beijinho', name: 'Beijinho', role: 'controle', cost: 100, bake: 8, weight: 2, card: true,
    desc: 'Joga coco ralado: as formigas escorregam e andam devagar.',
    how: 'Deixa as formigas lentas. Ponha em cima de um Brigadeiro para casar!',
    tiers: ['Formigas ficam ainda mais lentas', 'Joga coco 25% mais rápido', 'Ouro: o coco atravessa toda a fila'],
  },
  casadinho: {
    id: 'casadinho', name: 'Casadinho', role: 'especial', cost: 0, bake: 0, weight: 4,
    desc: 'Brigadeiro + Beijinho, casados. Explode em chocolate e depois neva coco.',
    how: 'Nasce de um casamento: ponha um Beijinho em cima de um Brigadeiro (ou o contrário).',
    tiers: ['', '', ''],
  },
  limao: {
    id: 'limao', name: 'Bala de Limão', role: 'controle', cost: 25, bake: 14, weight: 0, card: true,
    desc: 'Azedinha! As formigas odeiam limão: quando chegam perto, trocam de faixa.',
    how: 'Ponha onde você quer que as formigas desviem. Ela não é carregada.',
    tiers: ['Espanta de mais longe', 'Fica pronta 30% mais rápido', 'Ouro: quem desvia leva uma ardidinha de dano'],
  },
  pipoqueira: {
    id: 'pipoqueira', name: 'Pipoqueira', role: 'ataque', cost: 150, bake: 8, weight: 3, card: true,
    desc: 'Uma panelinha que estoura pipoca em arco: passa por cima de escudos e respinga nas faixas vizinhas.',
    how: 'Acerta por cima das folhas da Saúva e pega as faixas do lado.',
    tiers: ['+25% de força', 'Estoura 20% mais rápido', 'Ouro: pipoca caramelada que deixa lento'],
  },
  jujuba: {
    id: 'jujuba', name: 'Jujuba', role: 'controle', cost: 75, bake: 18, weight: 2, card: true,
    desc: 'Um trampolim de goma: a formiga que pisa é arremessada para trás.',
    how: 'Ponha na frente: ela devolve as formigas duas casas.',
    tiers: ['Recarrega mais rápido', 'Arremessa mais longe', 'Ouro: arremessa duas formigas de uma vez'],
  },
  pacoca: {
    id: 'pacoca', name: 'Paçoca', role: 'controle', cost: 50, bake: 16, weight: 0, card: true,
    desc: 'Fica no chão e esfarela quando uma formiga pisa: ela atola e toma dano. Depois se refaz.',
    how: 'Armadilha no chão. As formigas não conseguem carregá-la.',
    tiers: ['Mais dano', 'Se refaz 30% mais rápido', 'Ouro: prende por mais tempo'],
  },
  brigPacoca: {
    id: 'brigPacoca', name: 'Brigadeiro de Paçoca', role: 'especial', cost: 0, bake: 0, weight: 3,
    desc: 'Brigadeiro + Paçoca, casados. Rola pela faixa e deixa um rastro de farelo que prende as formigas.',
    how: 'Nasce de um casamento: ponha uma Paçoca em cima de um Brigadeiro (ou o contrário).',
    tiers: ['', '', ''],
  },
  rosquinha: {
    id: 'rosquinha', name: 'Rosquinha Boia', role: 'especial', cost: 25, bake: 5, weight: 1, card: true,
    desc: 'Uma rosquinha que boia na calda de chocolate. Na calda, todo doce precisa de uma boia embaixo.',
    how: 'Ponha nas faixas de calda e depois um doce em cima dela.',
    tiers: ['Fica pronta mais rápido', 'Formigas demoram mais para levar uma boia vazia', 'Ouro: o doce em cima da boia fica 10% mais forte'],
  },
  churros: {
    id: 'churros', name: 'Churros', role: 'ataque', cost: 175, bake: 9, weight: 2, card: true,
    desc: 'Arremessa um churros que atravessa a fila inteira. Como voa alto, acerta até as Vespas.',
    how: 'Acerta todo mundo da faixa, inclusive bichos voando.',
    tiers: ['+25% de força', 'Arremessa 20% mais rápido', 'Ouro: o churros sai com açúcar e canela e queima por um tempo'],
  },
  doceDeLeite: {
    id: 'doceDeLeite', name: 'Doce de Leite', role: 'controle', cost: 75, bake: 12, weight: 2, card: true,
    desc: 'Um potinho que derrama doce de leite na faixa à frente: as formigas grudam e andam bem devagar.',
    how: 'A poça fica nas duas casas da frente. Casa com Churros, Pipoqueira e Pão de Mel.',
    tiers: ['Poça mais comprida', 'Gruda ainda mais', 'Ouro: quem passa na poça também toma dano'],
  },
  bombom: {
    id: 'bombom', name: 'Bombom Surpresa', role: 'especial', cost: 100, bake: 20, weight: 2, card: true,
    desc: 'Parece um bombom inocente. Quando as formigas tentam levá-lo, ele explode.',
    how: 'Armadilha: deixe as formigas pegarem e veja o recheio voar.',
    tiers: ['Explosão maior', 'Mais dano', 'Ouro: deixa uma poça de licor que gruda'],
  },
  churrosChoc: {
    id: 'churrosChoc', name: 'Churros de Chocolate', role: 'especial', cost: 0, bake: 0, weight: 3,
    desc: 'Churros + Brigadeiro, casados. O churros atravessa a fila e explode na última formiga.',
    how: 'Nasce de um casamento: ponha um Brigadeiro em cima de um Churros (ou o contrário).',
    tiers: ['', '', ''],
  },
  pipocaCaramelada: {
    id: 'pipocaCaramelada', name: 'Pipoca Caramelada', role: 'especial', cost: 0, bake: 0, weight: 3,
    desc: 'Pipoqueira + Doce de Leite, casados. A pipoca acerta três faixas e gruda as formigas no chão.',
    how: 'Nasce de um casamento: ponha um Doce de Leite em cima de uma Pipoqueira.',
    tiers: ['', '', ''],
  },
  bemCasado: {
    id: 'bemCasado', name: 'Bem-Casado', role: 'especial', cost: 0, bake: 0, weight: 5,
    desc: 'Pão de Mel + Doce de Leite, casados. A muralha perfeita: quem tenta carregá-lo fica grudado.',
    how: 'Nasce de um casamento: ponha um Doce de Leite em cima de um Pão de Mel.',
    tiers: ['', '', ''],
  },
  // ── Mundo 4 · Bosque de Algodão-Doce (noite) ──
  vela: {
    id: 'vela', name: 'Vela de Aniversário', role: 'especial', cost: 25, bake: 7, weight: 0, card: true,
    desc: 'Uma velinha acesa que ilumina as casas em volta. No escuro, ninguém consegue mirar nas formigas.',
    how: 'Ilumina em volta: os atiradores só veem as formigas na luz.',
    tiers: ['Ilumina mais longe', 'Fica pronta mais rápido', 'Ouro: a chama esquenta quem passa perto'],
  },
  estrela: {
    id: 'estrela', name: 'Bala Estrela', role: 'ataque', cost: 125, bake: 8, weight: 2, card: true,
    desc: 'Atira estrelinhas que encontram as formigas mesmo no escuro e iluminam onde caem.',
    how: 'Enxerga no escuro e acende um pouquinho de luz onde a estrela cai.',
    tiers: ['+25% de força', 'Atira 20% mais rápido', 'Ouro: a luz da estrela dura o dobro'],
  },
  pirulito: {
    id: 'pirulito', name: 'Pirulito Hipnótico', role: 'controle', cost: 100, bake: 12, weight: 2, card: true,
    desc: 'Gira, gira, gira… e as formigas na frente ficam hipnotizadas, andando para trás.',
    how: 'Faz até 3 formigas da faixa voltarem por um tempinho. Precisa de luz para elas olharem.',
    tiers: ['Hipnotiza por mais tempo', 'Gira de novo mais cedo', 'Ouro: hipnotiza até 5 formigas'],
  },
  suspiro: {
    id: 'suspiro', name: 'Suspiro', role: 'controle', cost: 75, bake: 14, weight: 2, card: true,
    desc: 'Um suspiro fofinho e sonolento. De tempos em tempos boceja e todo mundo em volta cochila.',
    how: 'Faz as formigas perto dele (na faixa e nas vizinhas) dormirem um pouco, até no escuro.',
    tiers: ['Sono mais longo', 'Boceja mais vezes', 'Ouro: boceja mais longe'],
  },
  cupcakeVela: {
    id: 'cupcakeVela', name: 'Cupcake de Aniversário', role: 'especial', cost: 0, bake: 0, weight: 2,
    desc: 'Cupcake + Vela, casados. Atira mais forte e ilumina bem longe.',
    how: 'Nasce de um casamento: ponha uma Vela em cima de um Cupcake.',
    tiers: ['', '', ''],
  },
  tortaLimao: {
    id: 'tortaLimao', name: 'Torta de Limão', role: 'especial', cost: 0, bake: 0, weight: 2,
    desc: 'Suspiro + Bala de Limão, casados. As formigas desviam do cheiro azedo e quem fica perto cochila.',
    how: 'Nasce de um casamento: ponha uma Bala de Limão em cima de um Suspiro.',
    tiers: ['', '', ''],
  },
  algodaoEstrela: {
    id: 'algodaoEstrela', name: 'Algodão Estrelado', role: 'especial', cost: 0, bake: 0, weight: 2,
    desc: 'Algodão-Doce + Bala Estrela, casados. Faz açúcar e de vez em quando solta uma estrela.',
    how: 'Nasce de um casamento: ponha uma Bala Estrela em cima de um Algodão-Doce.',
    tiers: ['', '', ''],
  },
  // ── Mundo 5 · Picos de Sorvete (gelo e nevasca) ──
  chocolateQuente: {
    id: 'chocolateQuente', name: 'Chocolate Quente', role: 'controle', cost: 75, bake: 10, weight: 2, card: true,
    desc: 'Uma caneca fumegante. Os doces perto dele não congelam na nevasca, e o vapor queima quem chega perto.',
    how: 'Esquenta em volta: protege da nevasca as casas vizinhas.',
    tiers: ['Esquenta mais longe', 'Vapor mais forte', 'Ouro: descongela os doces em volta na hora'],
  },
  picole: {
    id: 'picole', name: 'Picolé', role: 'ataque', cost: 150, bake: 8, weight: 2, card: true,
    desc: 'Atira cubinhos de gelo que deixam as formigas lentas. A cada três acertos na mesma formiga, ela congela.',
    how: 'Atirador gelado: deixa lento e congela de vez em quando.',
    tiers: ['+25% de força', 'Atira 20% mais rápido', 'Ouro: congela a cada dois acertos'],
  },
  casquinha: {
    id: 'casquinha', name: 'Casquinha', role: 'defesa', cost: 100, bake: 12, weight: 2, card: true,
    desc: 'Uma casquinha com três bolas de sorvete. Quem tenta levá-la leva uma bola na cabeça!',
    how: 'Cada formiga que agarrar leva uma bola de sorvete e fica tonta. As bolas crescem de novo.',
    tiers: ['As bolas crescem mais rápido', 'Bolas mais pesadas (mais dano)', 'Ouro: quatro bolas'],
  },
  napolitano: {
    id: 'napolitano', name: 'Sorvete Napolitano', role: 'açúcar', cost: 100, bake: 10, weight: 2, card: true,
    desc: 'Três sabores, três torrões: de tempos em tempos solta morango, creme e chocolate de uma vez.',
    how: 'Faz três torrões de uma vez, mas demora mais que o Algodão-Doce.',
    tiers: ['Primeira leva sai mais cedo', 'Faz torrões 15% mais rápido', 'Ouro: às vezes um dos torrões é dourado'],
  },
  chocMarsh: {
    id: 'chocMarsh', name: 'Chocolate com Marshmallow', role: 'especial', cost: 0, bake: 0, weight: 2,
    desc: 'Algodão-Doce + Chocolate Quente, casados. Faz açúcar e esquenta bem longe.',
    how: 'Nasce de um casamento: ponha um Chocolate Quente em cima de um Algodão-Doce.',
    tiers: ['', '', ''],
  },
  picoleCoco: {
    id: 'picoleCoco', name: 'Picolé de Coco', role: 'especial', cost: 0, bake: 0, weight: 2,
    desc: 'Picolé + Beijinho, casados. O gelo de coco atravessa três formigas e deixa todas bem lentas.',
    how: 'Nasce de um casamento: ponha um Beijinho em cima de um Picolé.',
    tiers: ['', '', ''],
  },
  casquinhaTrufada: {
    id: 'casquinhaTrufada', name: 'Casquinha Trufada', role: 'especial', cost: 0, bake: 0, weight: 3,
    desc: 'Casquinha + Brigadeiro, casados. As bolas são de trufa e explodem em quem cair.',
    how: 'Nasce de um casamento: ponha um Brigadeiro em cima de uma Casquinha.',
    tiers: ['', '', ''],
  },
  // ── Mundo 6 · Vulcão de Caramelo (erupções) ──
  guardaChuva: {
    id: 'guardaChuva', name: 'Guarda-Chuva de Chocolate', role: 'controle', cost: 50, bake: 10, weight: 2, card: true,
    desc: 'Um guarda-chuva de chocolate com cabo de bengalinha. Segura as bolhas de caramelo do vulcão.',
    how: 'Protege das erupções a casa dele e as oito casas em volta.',
    tiers: ['Sai do forno mais rápido', 'Mais pesado de levar', 'Ouro: protege até duas casas para a frente'],
  },
  balaPicante: {
    id: 'balaPicante', name: 'Bala Picante', role: 'ataque', cost: 175, bake: 8, weight: 2, card: true,
    desc: 'Uma bala de canela ardida que cospe bolinhas de fogo. Quando acerta, a bolinha estoura e queima quem está perto.',
    how: 'Atirador com explosão: acerta a formiga e as vizinhas na mesma faixa.',
    tiers: ['+25% de força', 'Atira 20% mais rápido', 'Ouro: explosão maior'],
  },
  peDeMoleque: {
    id: 'peDeMoleque', name: 'Pé de Moleque', role: 'defesa', cost: 100, bake: 14, weight: 3, card: true,
    desc: 'Um tijolão crocante de amendoim. Pesado, e quem agarra se espeta nos amendoins.',
    how: 'Muralha: precisa de três formigas para levar, e quem segura vai se machucando.',
    tiers: ['Espeta mais forte', 'Ainda mais pesado', 'Ouro: o cupim quebra os dentes nele'],
  },
  quindim: {
    id: 'quindim', name: 'Quindim', role: 'açúcar', cost: 75, bake: 8, weight: 2, card: true,
    desc: 'Douradinho e brilhante. Faz torrões de açúcar, e adora calor: se a bolha de caramelo cair nele, solta açúcar extra!',
    how: 'Gerador que não gruda no caramelo: na erupção, em vez de grudar, ele dá dois torrões.',
    tiers: ['Primeiro torrão sai mais cedo', 'Faz torrões 15% mais rápido', 'Ouro: na erupção dá três torrões'],
  },
  cupcakePimenta: {
    id: 'cupcakePimenta', name: 'Cupcake Apimentado', role: 'especial', cost: 0, bake: 0, weight: 2,
    desc: 'Cupcake + Bala Picante, casados. Atira rápido bolinhas de fogo com granulado que estouram.',
    how: 'Nasce de um casamento: ponha uma Bala Picante em cima de um Cupcake.',
    tiers: ['', '', ''],
  },
  quindimCoco: {
    id: 'quindimCoco', name: 'Quindim de Coco', role: 'especial', cost: 0, bake: 0, weight: 2,
    desc: 'Quindim + Beijinho, casados. Faz torrões bem mais rápido.',
    how: 'Nasce de um casamento: ponha um Beijinho em cima de um Quindim.',
    tiers: ['', '', ''],
  },
  peMel: {
    id: 'peMel', name: 'Pé de Moleque com Mel', role: 'especial', cost: 0, bake: 0, weight: 4,
    desc: 'Pé de Moleque + Pão de Mel, casados. Pesadíssimo e espeta muito.',
    how: 'Nasce de um casamento: ponha um Pão de Mel em cima de um Pé de Moleque.',
    tiers: ['', '', ''],
  },
  // ── Mundo 7 · Vila dos Biscoitos (bueiros) ──
  gengibre: {
    id: 'gengibre', name: 'Boneco de Gengibre', role: 'ataque', cost: 150, bake: 8, weight: 2, card: true,
    desc: 'Um biscoitinho de gengibre de botões de bala. Joga um disco de biscoito que vai, acerta todo mundo no caminho, e volta!',
    how: 'O disco atravessa as formigas na ida e na volta (até 4 casas para a frente).',
    tiers: ['+25% de força', 'Joga 20% mais rápido', 'Ouro: o disco vai mais longe'],
  },
  wafer: {
    id: 'wafer', name: 'Wafer Recheado', role: 'defesa', cost: 75, bake: 12, weight: 3, card: true,
    desc: 'Um bloco de wafer recheado, barato e pesadão. Em cima de um bueiro, tampa a saída das formigas!',
    how: 'Muralha barata: precisa de três formigas para levar. Tampa bueiros.',
    tiers: ['Sai do forno mais rápido', 'Ainda mais pesado', 'Ouro: quem sai do bueiro tampado fica tonto'],
  },
  biscoitoSorte: {
    id: 'biscoitoSorte', name: 'Biscoito da Sorte', role: 'açúcar', cost: 100, bake: 10, weight: 2, card: true,
    desc: 'De tempos em tempos ele se abre e tira uma sorte: açúcar, uma chuva de estrelinhas na faixa, ou pressa para os doces em volta.',
    how: 'Surpresa a cada abertura: torrões, dano na faixa ou atiradores apressados.',
    tiers: ['Abre mais vezes', 'Sortes mais fortes', 'Ouro: a sorte do açúcar dá torrão dourado'],
  },
  macaron: {
    id: 'macaron', name: 'Macaron', role: 'defesa', cost: 125, bake: 10, weight: 2, card: true,
    desc: 'Redondinho e mandão. Quando uma formiga chega bem perto, ele dá uma mordida enorme.',
    how: 'Morde forte quem chega na casa da frente. Depois mastiga um pouquinho.',
    tiers: ['Mordida mais forte', 'Mastiga mais rápido', 'Ouro: morde até duas formigas'],
  },
  gengibreGlace: {
    id: 'gengibreGlace', name: 'Gengibre Glaçado', role: 'especial', cost: 0, bake: 0, weight: 2,
    desc: 'Boneco de Gengibre + Cupcake, casados. Dois discos de glacê que deixam as formigas lentas.',
    how: 'Nasce de um casamento: ponha um Cupcake em cima de um Boneco de Gengibre.',
    tiers: ['', '', ''],
  },
  macaronCoco: {
    id: 'macaronCoco', name: 'Macaron de Coco', role: 'especial', cost: 0, bake: 0, weight: 2,
    desc: 'Macaron + Beijinho, casados. Morde e deixa a formiga lentinha com coco.',
    how: 'Nasce de um casamento: ponha um Beijinho em cima de um Macaron.',
    tiers: ['', '', ''],
  },
  waferChoc: {
    id: 'waferChoc', name: 'Wafer Trufado', role: 'especial', cost: 0, bake: 0, weight: 4,
    desc: 'Wafer + Brigadeiro, casados. Pesadíssimo, e quem tenta levar leva um choque de chocolate.',
    how: 'Nasce de um casamento: ponha um Brigadeiro em cima de um Wafer.',
    tiers: ['', '', ''],
  },
  // ── Mundo 8 · Formigueiro Real (túneis) — os doces da festa de casamento ──
  cajuzinho: {
    id: 'cajuzinho', name: 'Cajuzinho', role: 'açúcar', cost: 50, bake: 8, weight: 2, card: true,
    desc: 'Docinho de amendoim em forma de caju, com uma castanha no topo. Faz torrões de açúcar sem parar.',
    how: 'Gerador barato: um torrão de tempos em tempos.',
    tiers: ['Primeiro torrão sai mais cedo', 'Faz torrões 15% mais rápido', 'Ouro: às vezes o torrão é dourado'],
  },
  olhoSogra: {
    id: 'olhoSogra', name: 'Olho de Sogra', role: 'controle', cost: 100, bake: 12, weight: 2, card: true,
    desc: 'Uma ameixa com olho de coco que não pisca nunca. Quem sai de um túnel perto dela leva um olhar tão bravo que fica paralisado.',
    how: 'Vigia as saídas de túnel por perto e, de tempos em tempos, encara a formiga da frente.',
    tiers: ['Paralisa por mais tempo', 'Encara mais vezes', 'Ouro: vigia muito mais longe'],
  },
  camafeu: {
    id: 'camafeu', name: 'Camafeu', role: 'ataque', cost: 175, bake: 8, weight: 2, card: true,
    desc: 'Docinho de nozes com fondant. Atira nozes que, ao acertar, espirram pedacinhos nas faixas vizinhas.',
    how: 'Atirador que acerta a faixa e um pouquinho das faixas do lado.',
    tiers: ['+25% de força', 'Atira 20% mais rápido', 'Ouro: espirro mais forte'],
  },
  paoDeLo: {
    id: 'paoDeLo', name: 'Pão de Ló', role: 'defesa', cost: 125, bake: 14, weight: 3, card: true,
    desc: 'Fofinho e enorme: as formigas afundam nele e demoram muito para conseguir levantar.',
    how: 'Muralha pesada e demorada de levantar.',
    tiers: ['Ainda mais demorado', 'Mais pesado', 'Ouro: quem fica preso nele leva farelo no olho (dano)'],
  },
  cajuCoco: {
    id: 'cajuCoco', name: 'Cajuzinho de Coco', role: 'especial', cost: 0, bake: 0, weight: 2,
    desc: 'Cajuzinho + Beijinho, casados. Faz torrões bem mais rápido.',
    how: 'Nasce de um casamento: ponha um Beijinho em cima de um Cajuzinho.',
    tiers: ['', '', ''],
  },
  camafeuGlace: {
    id: 'camafeuGlace', name: 'Camafeu Glaçado', role: 'especial', cost: 0, bake: 0, weight: 2,
    desc: 'Camafeu + Cupcake, casados. Nozes com granulado, mais rápidas e com espirro maior.',
    how: 'Nasce de um casamento: ponha um Cupcake em cima de um Camafeu.',
    tiers: ['', '', ''],
  },
  boloNoivos: {
    id: 'boloNoivos', name: 'Bolo dos Noivos', role: 'especial', cost: 0, bake: 0, weight: 4,
    desc: 'Pão de Ló + Brigadeiro, casados. Um bolo de casamento de três andares: pesadíssimo e lindo.',
    how: 'Nasce de um casamento: ponha um Brigadeiro em cima de um Pão de Ló.',
    tiers: ['', '', ''],
  },
  // ── Mundo Secreto I · Fábrica de Chiclete (esteiras) ──
  chiclete: {
    id: 'chiclete', name: 'Chiclete de Bola', role: 'controle', cost: 125, bake: 10, weight: 2, card: true,
    desc: 'Mastiga, mastiga… e sopra uma bola de chiclete que prende a formiga da frente lá dentro, flutuando.',
    how: 'De tempos em tempos prende uma formiga numa bolha.',
    tiers: ['A bolha dura mais', 'Sopra mais vezes', 'Ouro: a bolha estoura e machuca quem está perto'],
  },
  confete: {
    id: 'confete', name: 'Confete de Chocolate', role: 'ataque', cost: 150, bake: 8, weight: 2, card: true,
    desc: 'Um tubinho de confetes coloridos que dispara rajadas de três confetes de chocolate.',
    how: 'Atirador rápido: rajadas de confete.',
    tiers: ['+25% de força', 'Rajadas mais rápidas', 'Ouro: quatro confetes por rajada'],
  },
  mariaMole: {
    id: 'mariaMole', name: 'Maria-Mole', role: 'defesa', cost: 75, bake: 18, weight: 3, card: true,
    desc: 'Fofa e borrachuda: quem tenta levar leva um BOING e sai voando para trás.',
    how: 'Muralha que empurra para trás quem agarra.',
    tiers: ['Empurra mais longe', 'Empurra mais vezes', 'Ouro: quem é empurrado fica tonto'],
  },
  pudim: {
    id: 'pudim', name: 'Pudim de Leite', role: 'ataque', cost: 175, bake: 9, weight: 2, card: true,
    desc: 'Arremessa colheradas de pudim com calda: caem por cima de tudo, espirram e deixam as formigas grudentas e lentas.',
    how: 'Arremessador: passa por cima de escudos e muros.',
    tiers: ['+25% de força', 'Arremessa mais rápido', 'Ouro: espirro maior'],
  },
  // ── Mundo Secreto II · Caverna de Rapadura (desmoronamentos) ──
  rapadura: {
    id: 'rapadura', name: 'Rapadura', role: 'defesa', cost: 100, bake: 18, weight: 4, card: true,
    desc: 'Um tijolão de açúcar mascavo, duro que só: precisa de quatro formigas para levar e nem o desmoronamento abala.',
    how: 'Muralha pesadíssima. Pedra que cai nela vira açúcar.',
    tiers: ['Demora mais para ser levantada', 'Pedra que cai nela dá açúcar dobrado', 'Ouro: quem tenta levar se cansa (dano)'],
  },
  balaDeCoco: {
    id: 'balaDeCoco', name: 'Bala de Coco', role: 'ataque', cost: 150, bake: 8, weight: 2, card: true,
    desc: 'A balinha torcida de festa, embrulhada em papel franjado. Atira balinhas que atravessam duas formigas.',
    how: 'Atirador que atravessa a primeira formiga.',
    tiers: ['+25% de força', 'Atira 20% mais rápido', 'Ouro: atravessa três formigas'],
  },
  pamonha: {
    id: 'pamonha', name: 'Pamonha', role: 'açúcar', cost: 75, bake: 10, weight: 2, card: true,
    desc: 'Docinha, amarradinha na palha do milho. Demora um pouco, mas solta dois torrões de uma vez.',
    how: 'Gerador: dois torrões de cada vez.',
    tiers: ['Primeiro torrão sai mais cedo', 'Faz torrões 15% mais rápido', 'Ouro: às vezes um dos torrões é dourado'],
  },
  quebraQueixo: {
    id: 'quebraQueixo', name: 'Quebra-Queixo', role: 'controle', cost: 100, bake: 14, weight: 2, card: true,
    desc: 'Cocada puxa-puxa durinha: a formiga que morde fica com o queixo grudado, tonta, sem conseguir carregar.',
    how: 'Quem tenta levar morde e fica tonta.',
    tiers: ['Fica tonta por mais tempo', 'Morde mais vezes', 'Ouro: as formigas do lado também ficam tontas'],
  },
  // ── Mundo Secreto III · O Banquete Proibido (mesa giratória) ──
  trufa: {
    id: 'trufa', name: 'Trufa de Chocolate', role: 'ataque', cost: 175, bake: 10, weight: 2, card: true,
    desc: 'Chique e certeira: atira devagar, mas cada bombom de trufa acerta forte a formiga mais forte da faixa.',
    how: 'Atirador lento e muito forte. Mira na formiga mais forte.',
    tiers: ['+25% de força', 'Atira mais rápido', 'Ouro: dano dobrado nos chefões'],
  },
  manjar: {
    id: 'manjar', name: 'Manjar de Coco', role: 'controle', cost: 125, bake: 12, weight: 2, card: true,
    desc: 'Tremelica que só: de tempos em tempos solta uma onda geladinha pela faixa que deixa as formigas lentas.',
    how: 'Ondas que deixam a faixa toda lenta.',
    tiers: ['Lentidão dura mais', 'Ondas mais frequentes', 'Ouro: a onda congela por um instante'],
  },
  sonho: {
    id: 'sonho', name: 'Sonho de Padaria', role: 'açúcar', cost: 75, bake: 12, weight: 2, card: true,
    desc: 'Fofinho, recheado de creme. Demora, mas faz torrões dourados que valem o dobro.',
    how: 'Gerador lento de torrões dourados.',
    tiers: ['Primeiro torrão sai mais cedo', 'Faz torrões 15% mais rápido', 'Ouro: às vezes faz dois'],
  },
  pave: {
    id: 'pave', name: 'Pavê', role: 'defesa', cost: 150, bake: 22, weight: 5, card: true,
    desc: 'Travessa de pavê em camadas: precisa de cinco formigas para tirar da mesa. É pavê ou pra comer?',
    how: 'A muralha mais pesada do jogo.',
    tiers: ['Demora mais para ser levantado', 'Quem tenta levar fica grudento', 'Ouro: quem tenta levar se lambuza (dano)'],
  },
  // ── Doces de Ouro: só se ganham vencendo os chefões no Modo Difícil ──
  cupcakeOuro: {
    id: 'cupcakeOuro', name: 'Cupcake de Ouro', role: 'ataque', cost: 175, bake: 7, weight: 2, card: true,
    desc: 'Um cupcake de festa com cobertura dourada: o granulado de ouro atravessa e acerta dois bichos de uma vez.',
    how: 'Prêmio do Modo Difícil (Dona Lagarta). Atirador que atravessa tudo.',
    tiers: ['+25% de força', 'Atira 20% mais rápido', 'Ouro: o granulado deixa as formigas lentas'],
  },
  algodaoArcoIris: {
    id: 'algodaoArcoIris', name: 'Algodão Arco-Íris', role: 'açúcar', cost: 100, bake: 8, weight: 2, card: true,
    desc: 'Uma nuvem de todas as cores: faz torrões dourados que valem o dobro.',
    how: 'Prêmio do Modo Difícil (Dona Aranha). Gerador de torrões dourados.',
    tiers: ['Primeiro torrão sai mais cedo', 'Faz torrões 15% mais rápido', 'Ouro: às vezes faz dois'],
  },
  boloDeRolo: {
    id: 'boloDeRolo', name: 'Bolo de Rolo', role: 'defesa', cost: 150, bake: 20, weight: 5, card: true,
    desc: 'Rolinho de goiabada com dezenas de camadas finíssimas: pesadíssimo, e quem tenta levar fica enrolado na goiabada.',
    how: 'Prêmio do Modo Difícil (General Escorpião). Muralha que deixa os bichos lentos.',
    tiers: ['Demora mais para ser levantado', 'Enrola por mais tempo', 'Ouro: quem tenta levar leva dano'],
  },
  estrelaCadente: {
    id: 'estrelaCadente', name: 'Estrela Cadente', role: 'ataque', cost: 200, bake: 14, weight: 2, card: true,
    desc: 'Um docinho de estrela que faz pedido e chama uma estrela cadente em cima do bicho mais forte do tabuleiro, em qualquer faixa.',
    how: 'Prêmio do Modo Difícil (Rainha Formiga). Acerta o bicho mais forte de todos.',
    tiers: ['+25% de força', 'Chama estrelas mais vezes', 'Ouro: a estrela espirra nas casas do lado'],
  },
};
/** Modo Difícil: o chefão vencido → o Doce de Ouro que ele dá */
export const HARD_REWARDS: Record<string, SweetId> = { '2-6': 'cupcakeOuro', '4-6': 'algodaoArcoIris', '6-6': 'boloDeRolo', '8-6': 'estrelaCadente' };
export const HARD_SWEETS: SweetId[] = Object.values(HARD_REWARDS);
export const CARD_ORDER: SweetId[] = ['cupcake', 'algodao', 'paoDeMel', 'brigadeiro', 'beijinho', 'limao', 'pipoqueira', 'jujuba', 'pacoca', 'rosquinha', 'churros', 'doceDeLeite', 'bombom', 'vela', 'estrela', 'pirulito', 'suspiro', 'chocolateQuente', 'picole', 'casquinha', 'napolitano', 'guardaChuva', 'balaPicante', 'peDeMoleque', 'quindim', 'gengibre', 'wafer', 'biscoitoSorte', 'macaron', 'cajuzinho', 'olhoSogra', 'camafeu', 'paoDeLo', 'confete', 'chiclete', 'mariaMole', 'pudim', 'balaDeCoco', 'rapadura', 'pamonha', 'quebraQueixo', 'trufa', 'manjar', 'sonho', 'pave', 'cupcakeOuro', 'algodaoArcoIris', 'boloDeRolo', 'estrelaCadente'];
/** casamentos: [a, b] em qualquer ordem → resultado */
export const WEDDINGS: { a: SweetId; b: SweetId; out: SweetId; id: string }[] = [
  { a: 'brigadeiro', b: 'beijinho', out: 'casadinho', id: 'casadinho' },
  { a: 'brigadeiro', b: 'pacoca', out: 'brigPacoca', id: 'brigPacoca' },
  { a: 'churros', b: 'brigadeiro', out: 'churrosChoc', id: 'churrosChoc' },
  { a: 'pipoqueira', b: 'doceDeLeite', out: 'pipocaCaramelada', id: 'pipocaCaramelada' },
  { a: 'paoDeMel', b: 'doceDeLeite', out: 'bemCasado', id: 'bemCasado' },
  { a: 'cupcake', b: 'vela', out: 'cupcakeVela', id: 'cupcakeVela' },
  { a: 'suspiro', b: 'limao', out: 'tortaLimao', id: 'tortaLimao' },
  { a: 'algodao', b: 'estrela', out: 'algodaoEstrela', id: 'algodaoEstrela' },
  { a: 'algodao', b: 'chocolateQuente', out: 'chocMarsh', id: 'chocMarsh' },
  { a: 'picole', b: 'beijinho', out: 'picoleCoco', id: 'picoleCoco' },
  { a: 'casquinha', b: 'brigadeiro', out: 'casquinhaTrufada', id: 'casquinhaTrufada' },
  { a: 'cupcake', b: 'balaPicante', out: 'cupcakePimenta', id: 'cupcakePimenta' },
  { a: 'quindim', b: 'beijinho', out: 'quindimCoco', id: 'quindimCoco' },
  { a: 'peDeMoleque', b: 'paoDeMel', out: 'peMel', id: 'peMel' },
  { a: 'gengibre', b: 'cupcake', out: 'gengibreGlace', id: 'gengibreGlace' },
  { a: 'macaron', b: 'beijinho', out: 'macaronCoco', id: 'macaronCoco' },
  { a: 'wafer', b: 'brigadeiro', out: 'waferChoc', id: 'waferChoc' },
  { a: 'cajuzinho', b: 'beijinho', out: 'cajuCoco', id: 'cajuCoco' },
  { a: 'camafeu', b: 'cupcake', out: 'camafeuGlace', id: 'camafeuGlace' },
  { a: 'paoDeLo', b: 'brigadeiro', out: 'boloNoivos', id: 'boloNoivos' },
];

/** números de combate (com o treino aplicado em sim/battle.ts) */
export const STATS = {
  cupcake: { dmg: 1, rate: 1.45, shotSpeed: 5.2 },
  algodao: { first: 6, every: 10, value: 25 },
  paoDeMel: { lift: 1.0 },
  brigadeiro: { trigger: 1.5, speed: 3.6, hitDmg: 14, hits: 4, boomDmg: 12, boomR: 1.25, bossDmg: 45 },
  beijinho: { dmg: 0.6, rate: 1.9, slow: 0.45, slowTime: 2.6, shotSpeed: 4.4 },
  casadinho: { rate: 4.8, range: 3.2, dmg: 5.5, slowTime: 3 },
  liftTime: 1.0,
  /** quanto cada doce demora a mais para ser levantado (1 = normal): as muralhas seguram de verdade */
  lift: { paoDeMel: 10, wafer: 5, peDeMoleque: 6, mariaMole: 4, paoDeLo: 12, rapadura: 8, pave: 6, boloDeRolo: 6, casquinha: 4, macaron: 2,
    bemCasado: 9, peMel: 9, waferChoc: 8, boloNoivos: 10 },
  carrySpeed: 0.3,
  skyEvery: 8.5,
  cubeLife: 9,
  sliceCount: 6,
  power: { kills: 18, dmg: 16 },
  tamandua: { kills: 23, dmg: 24, boss: 45 },
  limao: { range: 1.25 },
  pipoqueira: { rate: 3.2, dmg: 2.2, splash: 0.35, flight: 0.75 }, // splash: fração do dano que respinga nas faixas do lado
  jujuba: { cd: 3.2, push: 2.2 },
  pacoca: { dmg: 5, stun: 2.2, rebuild: 11 },
  brigPacoca: { trail: 10, stun: 2.4 },
  spatula: 16,
  churros: { rate: 3.5, dmg: 3, speed: 4.2 },
  doceDeLeite: { len: 2, slow: 0.62, tick: 0.9 },
  bombom: { dmg: 16, r: 1.3 },
  colher: { kills: 26, stun: 3, dmg: 8 },
  swim: 0.75, // velocidade das formigas na calda
  // Mundo 4 (noite)
  vela: { r: 1.7 },
  estrela: { rate: 3.3, dmg: 2.8, flight: 0.9, light: 3, splash: 0.6 },
  pirulito: { range: 2.6, cd: 7.5, time: 2.4, n: 3 },
  suspiro: { every: 9, r: 1.45, sleep: 2.6 },
  lua: { kills: 25, time: 8, stun: 2.2, dmg: 6 },
  night: { cake: 2.4, dark: 15, moon: 6 },
  // Mundo 5 (gelo)
  ice: { speed: 1.5, push: 0.22 },
  blizzard: { every: 24, sweep: 3, freeze: 5 },
  chocolateQuente: { r: 1.6, every: 5, dmg: 1.5 },
  picole: { rate: 1.8, dmg: 1.6, slow: 0.5, slowTime: 2, freeze: 1.3, speed: 4.6 },
  casquinha: { scoops: 3, regrow: 9, dmg: 14, stun: 2.2 },
  napolitano: { first: 9, every: 15, value: 25 },
  sol: { kills: 26, time: 7, dmg: 10, slow: 4 },
  // Mundo 6 (vulcão)
  erupt: { warn: 2.4, stick: 8, dmg: 6, goo: 8, gooSlow: 0.5, aim: 0.8 }, // cada bolha respinga nas casas do lado
  balaPicante: { rate: 1.9, dmg: 3.2, splash: 0.9, splashDmg: 2.2, speed: 4.4 },
  peDeMoleque: { prick: 1.3 },
  quindim: { first: 5, every: 10, value: 25 },
  brasinha: { r: 0.9, stick: 4 },
  tatu: { roll: 0.8, armor: 0.4 },
  cupim: { chew: 7 },
  chuva: { kills: 26, time: 9, dmg: 9, slow: 3 },
  // Mundo 7 (vila)
  holes: { chance: 0.35, emerge: 0.9 },
  gengibre: { rate: 2.6, dmg: 1.3, reach: 4, speed: 4.2 },
  biscoitoSorte: { first: 6, every: 12, value: 25, dmg: 7, rush: 1.6 },
  macaron: { cd: 2.8, dmg: 9, reach: 1.0 },
  joaninha: { cd: 4, jump: 1.4 },
  caracol: { hide: 1.8, cd: 5, armor: 0.15 },
  pedreira: { wall: 8, build: 1.2 },
  trem: { kills: 28, dmg: 30, boss: 50 },
  // Mundo 8 (formigueiro)
  tunnel: { time: 1.2 },
  cajuzinho: { first: 5, every: 10, value: 25 },
  olhoSogra: { r: 3, stun: 2.4, every: 7, glance: 1.2, dmg: 3 },
  camafeu: { rate: 2.2, dmg: 2.4, split: 1.2, speed: 4.6 },
  paoDeLo: { lift: 2.5 },
  cavadora: { dive: 1.0, back: 1.4 },
  alada: { land: 4.5 },
  arroz: { kills: 28, dmg: 12, boss: 24, push: 1.5, stun: 0.8 },
  // Mundo Secreto I
  belt: { every: 8, speed: 1.3, carry: 0.75 },
  chiclete: { every: 8, r: 5, stun: 2.2, boss: 0.5, dmg: 1.2, speed: 3.6, pop: 4 },
  confete: { rate: 2.0, n: 3, gap: 0.13, dmg: 1.0, speed: 6.5 },
  mariaMole: { every: 3.4, push: 0.9, react: 1.2 },
  pudim: { rate: 3.4, dmg: 3.2, splash: 0.75, slow: 2.2, flight: 0.9 },
  robo: { go: 2.0, wind: 1.3 },
  chicleteira: { r: 2.4, cd: 6, stick: 3.5 },
  gafanhoto: { hop: 8, lever: 11 },
  // Mundo Secreto II
  cave: { warn: 2.4, bury: 5, dmg: 6, stun: 1.2, sugar: 25 },
  rapadura: { lift: 1.6 },
  balaDeCoco: { rate: 1.7, dmg: 1.9, speed: 5.5, pierce: 2 },
  pamonha: { first: 7, every: 14, value: 25 },
  quebraQueixo: { stun: 2.2, cd: 2.6, dmg: 1.5 },
  morcego: { screech: 6, r: 1.4, dizzy: 1.2 },
  rinoceronte: { push: 2 },
  minhoca: { lo: 3.5, hi: 7 },
  toupeira: { dig: 9, under: 1.6 },
  // Mundo Secreto III
  spin: { warn: 2 },
  trufa: { rate: 3.2, dmg: 7, speed: 9 },
  manjar: { every: 7, r: 4, slow: 3, dmg: 1 },
  sonho: { first: 8, every: 16, value: 50 },
  pave: { lift: 1.8 },
  garcom: { carry: 1.25 },
  escaravelho: { spin: 18, summon: 16 },
  // Modo Difícil
  normal: { hp: 1.35, boss: 1.25, mid: 1.12, late: 1.25, secret: 1.15, w21: 1.12, per: { '2-3': 1.25, '7-2': 1.2, '2-6': 0.78, '51-6': 1.015, '4-6': 0.88, '6-6': 1.25, '7-6': 1.12, '8-6': 1.5, '81-6': 1.5, '4-4': 0.82, '81-3': 1.2, '4-2': 1.2, '6-2': 1.2, '51-3': 1.25, '21-6': 1.2, '5-6': 1.7, '7-5': 1.15 } as Record<string, number> }, // Mundo 2 em diante, só no modo normal (mid: mundos 5-6, late: 7-8, secret: secretos)
  hard: { ease: { '1-1': 1.503, '1-2': 1.752, '1-3': 5.791, '1-4': 3.827, '1-5': 4.857, '1-6': 4.026, '2-1': 5.466, '2-2': 4.408, '2-3': 4.025, '2-4': 3.184, '2-5': 2.344, '2-6': 1.483, '3-1': 3.422, '3-2': 3.011, '3-3': 4.41, '3-4': 5.379, '3-5': 5.789, '3-6': 3.013, '4-1': 11.069, '4-2': 5.383, '4-3': 4.043, '4-4': 1.887, '4-5': 1.697, '4-6': 1.284, '5-1': 3.675, '5-2': 2.501, '5-3': 2.76, '5-4': 2.14, '5-5': 2.182, '5-6': 2.356, '6-1': 2.916, '6-2': 2.376, '6-3': 2.487, '6-4': 1.963, '6-5': 2.135, '6-6': 2.181, '7-1': 1.885, '7-2': 2.918, '7-3': 3.364, '7-4': 2.182, '7-5': 1.887, '7-6': 1.688, '8-1': 1.675, '8-2': 1.155, '8-3': 1.995, '8-4': 1.47, '8-5': 1.516, '8-6': 2.25, '21-1': 1.244, '21-2': 1.29, '21-3': 1.832, '21-4': 1.581, '21-5': 1.342, '21-6': 1.954, '51-1': 0.856, '51-2': 1.016, '51-3': 1.99, '51-4': 1.89, '51-5': 1.547, '51-6': 1.478, '81-1': 1.003, '81-2': 1.045, '81-3': 1.597, '81-4': 1.748, '81-5': 1.732, '81-6': 1.953 } as Record<string, number>, hp: 1.6, boss: 1.25, speed: 1.12, more: 1.35, sugar: 0.85, coins: 1.5 },
  cupcakeOuro: { rate: 1.3, dmg: 1.3, pierce: 2 },
  algodaoArcoIris: { first: 5, every: 9, value: 50 },
  boloDeRolo: { lift: 2.2, wrap: 1.5 },
  estrelaCadente: { every: 9, dmg: 18, splash: 0.8 },
};

export interface AntDef {
  id: AntKind;
  name: string;
  hp: number;
  cap?: number; // tampinha: escudo que absorve antes
  speed: number;
  desc: string;
  counter: string;
  boss?: boolean;
  /** quanto do dano de cada tipo de ataque passa (menos de 1 = resiste, mais de 1 = é fraco contra) */
  resist?: Partial<Record<Via, number>>;
}
/** os tipos de ataque: tiro reto (Cupcake, Churros, Beijinho…), por cima em arco (Pipoca, Estrela, Pudim) e explosão (Brigadeiro…) */
export type Via = 'granulado' | 'arco' | 'explosao' | 'frio' | 'fogo' | 'arremesso';
export const VIA_NAME: Record<Via, string> = { granulado: 'granulado', arco: 'ataques por cima', explosao: 'explosões', frio: 'frio', fogo: 'fogo', arremesso: 'arremessos' };
/** os doces de cada tipo de ataque (para escrever nos bichos a que doces eles resistem) */
export const VIA_SWEETS: Record<Via, SweetId[]> = {
  granulado: ['cupcake', 'confete', 'cupcakeOuro'],
  arco: ['pipoqueira', 'estrela', 'pudim'],
  explosao: ['brigadeiro', 'bombom', 'casadinho'],
  frio: ['picole'],
  fogo: ['balaPicante'],
  arremesso: ['beijinho', 'churros', 'gengibre', 'camafeu', 'chiclete', 'balaDeCoco', 'trufa'],
};
export const ANTS: Record<AntKind, AntDef> = {
  operaria: { id: 'operaria', name: 'Formiga Operária', hp: 7, speed: 0.3, desc: 'Anda, junta com as amigas e leva embora o que achar pela frente.', counter: 'O Cupcake dá conta. Derrube as carregadoras e o doce cai e volta para casa.' },
  tampinha: { id: 'tampinha', name: 'Formiga Tampinha', hp: 7, cap: 12, speed: 0.28, desc: 'Usa uma tampinha de garrafa de capacete. Aguenta bem mais.', counter: 'Quando a tampinha voa, ela fica igual a uma operária. O Brigadeiro tira a tampinha de uma vez.' },
  mineira: { id: 'mineira', name: 'Formiga Mineira', hp: 8, speed: 0.95, desc: 'Cava um túnel por baixo de tudo e sai bem na frente do bolo para roubar uma fatia.', counter: 'Ela volta pela faixa carregando a fatia: tenha atiradores na faixa para pegá-la de volta.' },
  sargento: { id: 'sargento', name: 'Sargento Colherada', hp: 260, speed: 0.13, boss: true, desc: 'Formiga soldado gigante com uma colher de escudo. Bate a colher na mesa e deixa os doces tontos.', counter: 'A colher segura os tiros de frente. Quando ele levanta a colher para bater, é a hora de acertar! Brigadeiro derruba ele por um tempo.' },
  batedora: { id: 'batedora', name: 'Formiga Batedora', hp: 5, speed: 0.62, desc: 'Corre na frente e deixa um cheirinho na faixa: as formigas que vêm atrás andam mais rápido.', counter: 'Rápida demais para a pipoca: derrube-a cedo com tiros retos. A Bala de Limão apaga a trilha de cheiro.' },
  sauva: { id: 'sauva', name: 'Saúva', hp: 8, cap: 14, speed: 0.27, desc: 'Carrega uma folha enorme na frente, que segura os tiros retos.', counter: 'A pipoca da Pipoqueira cai por cima da folha. O Brigadeiro arranca a folha de uma vez.' },
  soldado: { id: 'soldado', name: 'Formiga Soldado', hp: 16, speed: 0.25, desc: 'Fortona: em vez de carregar, empurra o doce da frente uma casa para trás.', counter: 'Capacete duro: a pipoca quica. Brigadeiro e explosões derrubam. Deixe espaço ocupado atrás dos doces para ela não empurrar.' },
  grilo: { id: 'grilo', name: 'Grilo', hp: 6, speed: 0.42, desc: 'Pula por cima do primeiro doce que encontra.', counter: 'Tenha atiradores mais atrás ou uma Paçoca esperando onde ele cai.' },
  vespa: { id: 'vespa', name: 'Vespa', hp: 6, speed: 0.55, desc: 'Voa por cima de todos os doces, vai direto no bolo e leva uma fatia voando.', counter: 'Tiros baixos passam por baixo dela. O Churros acerta em cheio; a pipoca é lenta e só pega de raspão.' },
  correicao: { id: 'correicao', name: 'Formiga-de-Correição', hp: 3, speed: 0.5, desc: 'Vêm em enxame de formiguinhas. Juntas carregam rápido: cada uma vale meia formiga.', counter: 'Ataques em área (Pipoqueira, Brigadeiro, Casadinho, poderes) limpam o enxame.' },
  besouro: { id: 'besouro', name: 'Besouro Rola-Bola', hp: 14, cap: 22, speed: 0.22, desc: 'Empurra uma bola de açúcar gigante que derruba os doces da frente como pinos de boliche.', counter: 'Quebre a bola antes que ela chegue (a pipoca cai por cima e acerta o besouro). Doces pesados seguram a bola.' },
  besourao: { id: 'besourao', name: 'Capitão Besourão', hp: 145, speed: 0.14, boss: true, desc: 'Navega na calda num barco de biscoito, atirando balas de açúcar nos seus doces. Quando o barco afunda, vem a pé.', counter: 'A casca segura tiro reto enquanto ele navega: use pipoca, churros e Brigadeiro. Sem o barco ele fica mais rápido, mas sem proteção.' },
  sombra: { id: 'sombra', name: 'Formiga-Sombra', hp: 8, speed: 0.55, desc: 'Escura como a noite: no escuro corre muito. Na luz fica assustada e anda devagarinho.', counter: 'Ilumine a faixa com Velas: com luz ela quase para.' },
  mariposa: { id: 'mariposa', name: 'Mariposa', hp: 5, speed: 0.5, desc: 'Não resiste a uma luz: voa até a vela mais próxima e apaga com as asas. Sem velas, vai no bolo.', counter: 'Ela voa e desvia da pipoca: use Churros e Bala Estrela. Proteja as velas com atiradores na faixa.' },
  aranhinha: { id: 'aranhinha', name: 'Aranhinha', hp: 6, speed: 0.3, desc: 'Desce do céu num fio de teia em cima de um doce e o enrola: o doce fica parado um tempinho.', counter: 'Enquanto ela está pendurada, os atiradores da faixa podem acertá-la (se tiver luz!).' },
  aranha: { id: 'aranha', name: 'Dona Aranha', hp: 200, speed: 0.12, boss: true, desc: 'A tecelã do bosque. Tece teias que seguram os tiros, solta aranhinhas e, ferida, sobe pelo fio e apaga a lua.', counter: 'A Bala Estrela passa por cima das teias. Mantenha velas acesas: quando a lua some, só elas iluminam.' },
  patinadora: { id: 'patinadora', name: 'Formiga-Patinadora', hp: 8, speed: 0.48, desc: 'De patins e cachecol: desliza trocando de faixa a cada pouco, fugindo dos tiros.', counter: 'Desliza antes da pipoca cair: tenha atiradores retos em várias faixas. A Casquinha e o Suspiro a seguram.' },
  pulga: { id: 'pulga', name: 'Pulga-da-Neve', hp: 4, speed: 0.22, desc: 'Pequenininha e saltitante: de tempos em tempos dá um pulo enorme para a frente.', counter: 'Pula antes da pipoca cair. Atiradores retos bem perto do bolo pegam a pulga.' },
  ieti: { id: 'ieti', name: 'Formiga-Iéti', hp: 34, speed: 0.19, desc: 'Peluda, enorme e fortíssima: carrega sozinha qualquer doce que não seja muito pesado.', counter: 'O pelo grosso amortece os tiros retos (o Picolé machuca pouco, mas ainda congela ela). A Casquinha derruba bolas na cabeça dela e as explosões acabam com ela.' },
  barao: { id: 'barao', name: 'Barão Gélido', hp: 180, speed: 0.15, boss: true, desc: 'Um louva-a-deus elegante de cartola e patins, com lâminas de gelo. Patina trocando de faixa e congela os doces com um sopro.', counter: 'Chocolate Quente protege do sopro gelado. Brigadeiro derruba o Barão; o Sol de Verão derrete a pose dele.' },
  brasinha: { id: 'brasinha', name: 'Formiga-Brasa', hp: 9, speed: 0.36, desc: 'Brilha como carvão em brasa. Quando cai, solta faíscas que grudam caramelo nos doces em volta.', counter: 'Derrube-a longe dos seus doces, ou proteja-os com o Guarda-Chuva.' },
  tatu: { id: 'tatu', name: 'Tatu-Bola', hp: 18, speed: 0.25, desc: 'Vem rolando enrolado como uma bolinha dura: os tiros quase não machucam. Bate no primeiro doce, deixa ele tonto e se desenrola.', counter: 'Enrolado, nem tiro nem pipoca machucam. Doces baratos na frente fazem ele se desenrolar; Brigadeiro e explosões acabam com ele.' },
  cupim: { id: 'cupim', name: 'Cupim', hp: 6, speed: 0.26, desc: 'Não carrega nada: come! Para na frente do doce e vai roendo até sumir com ele.', counter: 'Derrube-o rápido. O Pé de Moleque é duro de roer.' },
  escorpiao: { id: 'escorpiao', name: 'General Escorpião', hp: 195, speed: 0.13, boss: true, desc: 'O general do vulcão, de quepe e medalhas. Ferroa os doces com a cauda de caramelo e chama erupções.', counter: 'Guarda-Chuvas seguram as erupções. Brigadeiro derruba o General; a Chuva de Groselha esfria tudo.' },
  joaninha: { id: 'joaninha', name: 'Joaninha', hp: 8, speed: 0.34, desc: 'Abre as asinhas e voa por cima do doce da frente, de tempos em tempos.', counter: 'O casco segura os tiros retos. A pipoca cai nas asas quando ela abre! Atiradores mais atrás e o Macaron pegam ela quando pousa.' },
  caracol: { id: 'caracol', name: 'Caracol', hp: 24, speed: 0.17, desc: 'Devagar e sempre: quando leva um tiro, se esconde na concha e os tiros quase não machucam.', counter: 'Espere ele sair da concha. Explosões, o Brigadeiro e o Trem não ligam para a concha.' },
  pedreira: { id: 'pedreira', name: 'Formiga-Pedreira', hp: 12, speed: 0.28, desc: 'De capacete e colher de pedreiro: levanta um muro de biscoito na faixa que segura os tiros.', counter: 'O disco do Gengibre e a pipoca passam por cima do muro. Derrube-a antes que construa.' },
  centopeia: { id: 'centopeia', name: 'Madame Centopeia', hp: 205, speed: 0.135, boss: true, desc: 'A dona da vila, de chapéu de flores e cem tênis. Pisa forte, deixa os doces tontos e corre de faixa em faixa.', counter: 'Muralhas pesadas seguram a Madame. Brigadeiro derruba ela; o Trem de Biscoito atropela tudo na faixa.' },
  guarda: { id: 'guarda', name: 'Formiga-Guarda', hp: 9, cap: 9, speed: 0.22, desc: 'Da guarda real: escudo de casca de noz na frente e lança de palito. O escudo segura os tiros retos.', counter: 'Explosões, a pipoca e o espirro do Camafeu passam pelo escudo. O Brigadeiro derruba o escudo.' },
  cavadora: { id: 'cavadora', name: 'Formiga-Cavadora', hp: 8, speed: 0.3, desc: 'Quando chega num doce, cava por baixo dele e sai do outro lado.', counter: 'Tenha atiradores atrás dos seus doces da frente. O Olho de Sogra paralisa quem sai do buraco.' },
  alada: { id: 'alada', name: 'Formiga Alada', hp: 7, speed: 0.48, desc: 'Da família real: voa por cima dos doces da frente e pousa no meio do tabuleiro.', counter: 'No ar, o Churros pega em cheio (a pipoca só de raspão); depois que pousa, é uma formiga comum.' },
  robo: { id: 'robo', name: 'Formiga de Corda', hp: 11, speed: 0.42, desc: 'Uma formiga de lata com chave nas costas: dispara correndo, para, dá corda e dispara de novo.', counter: 'O granulado tilinta na lata. Explosões e pipoca funcionam melhor; o Chiclete de Bola prende ela parada.' },
  chicleteira: { id: 'chicleteira', name: 'Formiga Chicleteira', hp: 9, speed: 0.24, desc: 'Masca chiclete sem parar e cospe uma bola grudenta no doce da frente: ele fica colado, sem fazer nada.', counter: 'Derrube antes que chegue perto. O Pudim acerta por cima de tudo.' },
  empilhadeira: { id: 'empilhadeira', name: 'Formiga Empilhadeira', hp: 15, speed: 0.2, desc: 'Tem um garfo de empilhadeira: levanta sozinha qualquer doce, até os mais pesados.', counter: 'De metal: tiros retos tilintam. A Maria-Mole dá um BOING nela; explosões e pipoca machucam mais.' },
  gafanhoto: { id: 'gafanhoto', name: 'Doutor Gafanhoto', hp: 560, speed: 0.12, boss: true, desc: 'O dono da fábrica, de jaleco e óculos de proteção. Pula de faixa em faixa e puxa a alavanca que acelera todas as esteiras.', counter: 'Espalhe defesas por todas as faixas. Chiclete de Bola segura um pouco; Brigadeiro derruba o Doutor.' },
  morcego: { id: 'morcego', name: 'Morcego de Caramelo', hp: 6, speed: 0.3, desc: 'Voa pela caverna e dá gritinhos tão agudos que os doces perto ficam tontos.', counter: 'Só tiros que alcançam o alto pegam ele: Churros, Pudim e Bala Estrela (a pipoca só de raspão).' },
  rinoceronte: { id: 'rinoceronte', name: 'Besouro-Rinoceronte', hp: 16, cap: 8, speed: 0.2, desc: 'Tem um chifrão na testa: dá uma chifrada que joga o doce da frente duas casas para trás.', counter: 'A casca segura a pipoca. Doces pesados (Rapadura, Pão de Ló) quebram o chifre dele.' },
  minhoca: { id: 'minhoca', name: 'Minhoca Cavoucadora', hp: 9, speed: 0.6, desc: 'Vem por baixo da terra e brota no meio do tabuleiro, onde ninguém espera.', counter: 'Tenha atiradores olhando para o meio, não só para a frente.' },
  toupeira: { id: 'toupeira', name: 'Dona Toupeira', hp: 780, speed: 0.11, boss: true, desc: 'A dona da caverna, de óculos fundo de garrafa e capacete com lanterna. Cava por baixo, sai em outra faixa e faz o teto desmoronar.', counter: 'Rapadura aguenta os desmoronamentos. Brigadeiro derruba a Dona Toupeira.' },
  garcom: { id: 'garcom', name: 'Formiga-Garçom', hp: 11, speed: 0.27, desc: 'De gravatinha e bandeja: vale por uma formiga e meia na hora de levantar e sai servindo, rapidinho.', counter: 'A bandeja na cabeça segura a pipoca! Use tiros retos. Doces pesados (Pavê, Rapadura) ela não consegue servir.' },
  mosca: { id: 'mosca', name: 'Mosca Varejeira', hp: 6, speed: 0.36, desc: 'Voa zunindo e pousa nos torrões de açúcar que ninguém pegou: come tudo!', counter: 'Pegue os torrões rápido. No ar, desvia da pipoca: o Churros pega melhor.' },
  barata: { id: 'barata', name: 'Barata Cozinheira', hp: 10, cap: 8, speed: 0.5, desc: 'De touca de cozinheiro e casca dura. Corre muito!', counter: 'A casca segura a pipoca e os primeiros tiros. Explosões, Manjar e Chiclete seguram ela.' },
  escaravelho: { id: 'escaravelho', name: 'Rei Escaravelho', hp: 470, speed: 0.085, boss: true, desc: 'O dono do Banquete Proibido: dourado, de coroa e capa, gira a mesa quando quer e chama os garçons.', counter: 'Espalhe defesas por todas as faixas: a mesa gira! Brigadeiro derruba o Rei.' },
  rainha: { id: 'rainha', name: 'Rainha Formiga', hp: 320, speed: 0.11, boss: true, desc: 'A dona do formigueiro, de coroa e manto. Chama a guarda real, dá ordens que apressam as formigas e foge pelos túneis.', counter: 'A guarda real protege a Rainha dos tiros: derrube a guarda primeiro! Ela foge pelos túneis duas vezes. Brigadeiro derruba a Rainha; a Chuva de Arroz empurra a corte para trás.' },
  lagarta: { id: 'lagarta', name: 'Dona Lagarta', hp: 250, speed: 0.12, boss: true, desc: 'Gulosa e enfeitiçada: come os doces da faixa, vira casulo e sai como Borboleta-Rainha.', counter: 'Enquanto rasteja, segure-a com muralhas e Brigadeiros. Como borboleta, ela voa trocando de faixa: espalhe atiradores e Pipoqueiras.' },
};

/**
 * Resistências e pontos fracos: cada bicho resiste a um tipo de ataque e é fraco contra outro, combinando com
 * o jeito dele. Assim cada fase pede uma mistura diferente de doces. (R = resiste, F = ponto fraco)
 */
const R = 0.35, F = 1.5, RB = 0.6, FB = 1.3;
const RESIST: Partial<Record<AntKind, [Partial<Record<Via, number>>, string]>> = {
  tampinha: [{ arremesso: R, explosao: F }, 'A tampinha rebate o que é arremessado. O Brigadeiro tira a tampinha de uma vez; sem ela, o Cupcake derruba fácil.'],
  mineira: [{ explosao: R, granulado: F }, 'Cava por baixo de tudo: explosões quase não a pegam. Quando ela volta com a fatia, Cupcakes perto do bolo derrubam fácil.'],
  batedora: [{ arco: R, granulado: F }, 'Rápida demais para o que cai por cima. O Cupcake e o Brigadeiro derrubam ela cedo, antes que a trilha de cheiro apresse as outras.'],
  sauva: [{ granulado: R, arco: F }, 'A folha segura o granulado. A Pipoqueira acerta por cima da folha e o Brigadeiro arranca a folha de uma vez.'],
  soldado: [{ arco: R, explosao: F }, 'Capacete duro: o que cai por cima quica. O Brigadeiro derruba. Deixe espaço ocupado atrás dos doces para ela não empurrar.'],
  grilo: [{ arremesso: R, granulado: F }, 'Pula por cima do que é arremessado e do primeiro doce. O Cupcake pega ele no chão; o Brigadeiro também.'],
  vespa: [{ arco: R, arremesso: F }, 'Voa alto e desvia do que cai por cima. O Churros acerta em cheio no ar.'],
  correicao: [{ arremesso: R, explosao: F }, 'São muitas e pequenas. O Churros atravessa o enxame inteiro; o Brigadeiro e os poderes limpam de uma vez.'],
  besouro: [{ granulado: R, explosao: F }, 'A bola segura o granulado. A Pipoqueira acerta por cima e o Brigadeiro quebra a bola.'],
  sombra: [{ granulado: R, arco: F }, 'No escuro o granulado erra. Ilumine a faixa com Velas: na luz ela fica assustada e lenta. O que cai por cima (como a pipoca) acerta em cheio.'],
  mariposa: [{ arremesso: R, arco: F }, 'Voa desviando do que é arremessado. A Bala Estrela e a pipoca pegam ela de cima. Proteja as velas!'],
  aranhinha: [{ arco: R, granulado: F }, 'Balança no fio e escapa do que cai por cima. O Brigadeiro derruba ela quando desce (se tiver luz!).'],
  patinadora: [{ arremesso: R, granulado: F }, 'Desliza e escapa do que é arremessado. O Brigadeiro e o Bombom pegam ela de surpresa; o Suspiro faz ela cochilar.'],
  pulga: [{ arco: R, frio: F }, 'Pula antes do que cai por cima chegar. O Cupcake e o Picolé pegam ela no meio do pulo.'],
  ieti: [{ frio: R, granulado: 0.5, explosao: F }, 'O pelo grosso aguenta o frio e o granulado. A Casquinha derruba bolas na cabeça dela, e o Brigadeiro e as explosões acabam com ela.'],
  brasinha: [{ fogo: R, frio: F }, 'É feita de brasa: fogo não machuca. O Picolé apaga ela e o Cupcake também dá conta. Derrube-a longe dos seus doces.'],
  tatu: [{ granulado: R, arremesso: 0.5, explosao: F }, 'Enrolado, granulado e arremessos quicam. O Pé de Moleque espeta e a Casquinha derruba bolas nele quando ele bate nos doces.'],
  cupim: [{ arremesso: R, fogo: F }, 'Come biscoito e coco: arremessos quase não machucam. O Cupcake e a Pipoqueira derrubam ele antes de chegar; o Pé de Moleque é duro de roer.'],
  joaninha: [{ granulado: R, arco: F }, 'O casco segura o granulado. Quando ela abre as asas, a Pipoqueira e a Bala Estrela acertam em cheio!'],
  caracol: [{ arremesso: R, frio: F }, 'A concha segura arremessos. A Pipoqueira acerta por cima da concha e o Cupcake pega quando ele sai dela.'],
  pedreira: [{ arco: R, explosao: F }, 'Capacete de obra: o que cai por cima quica. O disco do Boneco de Gengibre passa por cima do muro e acerta ela.'],
  guarda: [{ granulado: R, fogo: F }, 'O escudo de casca de noz segura o granulado. A Pipoqueira e a Bala Estrela acertam por cima do escudo; o fogo da Bala Picante queima o escudo.'],
  cavadora: [{ explosao: R, arremesso: F }, 'Debaixo da terra as explosões não pegam. Quando sai do buraco, o Boneco de Gengibre e o Pé de Moleque pegam ela.'],
  alada: [{ arremesso: R, arco: F }, 'No ar desvia do que é arremessado. A Pipoqueira e a Bala Estrela pegam ela no voo; depois que pousa é uma formiga comum.'],
  robo: [{ granulado: R, explosao: F }, 'O granulado tilinta na lata. O disco do Boneco de Gengibre e o Beijinho acertam melhor; acerte quando ela para para dar corda.'],
  chicleteira: [{ arremesso: R, frio: F }, 'O chiclete gruda no que é arremessado. O frio endurece o chiclete: use o Picolé.'],
  empilhadeira: [{ arremesso: R, fogo: F }, 'O garfo de metal rebate arremessos. A Casquinha e a Pipoqueira dão conta dela; a Maria-Mole dá um BOING nela.'],
  morcego: [{ arco: R, arremesso: F }, 'Voa em zigue-zague e escapa do que cai por cima. O Churros pega ele no ar.'],
  rinoceronte: [{ arremesso: R, explosao: F }, 'O chifrão rebate arremessos. O Pé de Moleque espeta quando ele dá a chifrada e o Picolé deixa ele lento.'],
  minhoca: [{ explosao: R, granulado: F }, 'Debaixo da terra as explosões não pegam. Quando brota no meio do tabuleiro, o Pé de Moleque espeta e o Confete de Chocolate derruba.'],
  garcom: [{ arco: R, granulado: F }, 'A bandeja na cabeça segura o que cai por cima! O Confete de Chocolate e o Cupcake resolvem. Doces pesados ela não consegue servir.'],
  mosca: [{ arremesso: R, arco: F }, 'Zune desviando do que é arremessado. A Pipoqueira e o Pudim pegam ela de cima. Pegue os torrões rápido!'],
  barata: [{ granulado: R, frio: F }, 'A casca dura segura o granulado. O frio deixa ela lenta e sem casca: use o Picolé.'],
  // chefões: um pouco de resistência e um ponto fraco, sem atrapalhar o Brigadeiro
  sargento: [{ explosao: FB }, 'A colher segura os tiros de frente. Quando ele levanta a colher para bater, é a hora de acertar! O Brigadeiro derruba ele por um tempo.'],
  lagarta: [{ granulado: RB, arco: FB }, 'Enquanto rasteja, segure-a com muralhas e Brigadeiros. Como borboleta, ela voa trocando de faixa: o que cai por cima pega ela.'],
  aranha: [{ granulado: RB, arco: FB }, 'As teias seguram o granulado; a Bala Estrela passa por cima. Mantenha velas acesas: quando a lua some, só elas iluminam.'],
  barao: [{ frio: RB, explosao: FB }, 'O frio não machuca o Barão. O Chocolate Quente protege do sopro gelado e o Brigadeiro derruba ele; o Sol de Verão derrete a pose dele.'],
  escorpiao: [{ fogo: RB, frio: FB }, 'Vive no vulcão: fogo não machuca. O Brigadeiro derruba o General e o Picolé esfria; Guarda-Chuvas seguram as erupções.'],
  centopeia: [{ arremesso: RB, explosao: FB }, 'Cem tênis chutam o que é arremessado. A Casquinha derruba bolas na cabeça dela e o Brigadeiro derruba a Madame.'],
  gafanhoto: [{ arco: RB, granulado: FB }, 'Pula de faixa em faixa e escapa do que cai por cima. Espalhe granulado por todas as faixas; o Brigadeiro derruba o Doutor.'],
  toupeira: [{ arco: RB, granulado: FB }, 'O capacete segura o que cai por cima. Granulado (Confete, Cupcake) espalhado pelas faixas acerta quando ela sai do buraco; a Rapadura aguenta os desmoronamentos.'],
  escaravelho: [{ granulado: RB, fogo: FB }, 'A casca dourada segura o granulado. A Bala Picante esquenta a coroa e a Trufa acerta em cheio; espalhe defesas: a mesa gira!'],
  rainha: [{ granulado: RB, arremesso: FB }, 'O manto segura o granulado. A Casquinha derruba bolas nela e o Boneco de Gengibre acerta a corte; a Chuva de Arroz empurra todo mundo para trás.'],
};
for (const [k, [r, c]] of Object.entries(RESIST) as [AntKind, [Partial<Record<Via, number>>, string]][]) { ANTS[k].resist = r; ANTS[k].counter = c; }

// ───────────────────────── fases ─────────────────────────
export interface Spawn { t: number; kind: AntKind; row?: number; n?: number }
export interface Step { name: string; delay: number; spawns: Spawn[]; final?: boolean }
export interface Objective { id: 'noTheft' | 'algodoes3' | 'noLoss' | 'roll3' | 'weddings2' | 'brigBoss3' | 'dodge8' | 'leaves6' | 'boing10' | 'pacoca2' | 'tamandua2' | 'vespas6' | 'boias8' | 'bombom3' | 'weddings3' | 'colher2' | 'velas6' | 'mariposas5' | 'hypno8' | 'sleep10' | 'quentes4' | 'freeze8' | 'scoops8' | 'blocked5' | 'fire25' | 'pricks15' | 'quindim3' | 'sealed3' | 'discs30' | 'fortunes6' | 'chomps10' | 'glares8' | 'splits20' | 'cajus4' | 'bubbles6' | 'boings8' | 'pudins30' | 'shields5' | 'pamonhas3' | 'jaws10' | 'manjar12' | 'sonhos3' | 'trufas25'; text: string; /** noTheft/noLoss: quantos ainda valem a estrela */ max?: number }
export interface Turn { row: number; col: number; to: number }
export interface LevelDef {
  id: string; // '1-1'
  world: number;
  index: number;
  name: string;
  rows: number[]; // faixas abertas
  cards: SweetId[]; // receitas disponíveis
  startSugar: number;
  sky: boolean;
  steps: Step[];
  objective: Objective;
  unlock?: SweetId; // o que ganha ao vencer
  unlock2?: SweetId;
  turns?: Turn[]; // trilhas que fazem curva (a formiga troca de faixa ao passar)
  spatula?: boolean;
  power?: PowerKind;
  unlockTamandua?: boolean;
  unlockColher?: boolean;
  cine?: string; // cutscene antes da primeira fase do mundo
  liquid?: number[]; // faixas de calda (precisam de Rosquinha Boia)
  night?: boolean; // Mundo 4: escuro (só se vê na luz)
  ice?: number[]; // Mundo 5: pistas de gelo
  blizzard?: boolean; // Mundo 5: nevascas que congelam os doces
  unlockSol?: boolean;
  volcano?: { every: number; n: number }; // Mundo 6: erupções de caramelo
  unlockChuva?: boolean;
  holes?: [number, number][]; // Mundo 7: bueiros [faixa, coluna] de onde saem formigas
  unlockTrem?: boolean;
  tunnels?: [number, number, number, number][]; // Mundo 8: túneis [faixa, coluna de entrada, faixa de saída, coluna de saída]
  unlockArroz?: boolean;
  outro?: string; // cutscene depois de vencer (o final da história)
  belts?: number[]; // Mundo Secreto I: faixas de esteira (levam os doces para trás e apressam as formigas)
  beltEvery?: number;
  cave?: { every: number; n: number }; // Mundo Secreto II: desmoronamentos de rapadura
  spin?: { every: number }; // Mundo Secreto III: a mesa giratória (os doces trocam de faixa)
  endless?: boolean; // Modo Infinito
  daily?: string; // Desafio do Dia (a data)
  mods?: { speed?: number; power?: number; hp?: number; rule?: string }; // regras especiais
  unlockLua?: boolean;
  grant?: SweetId[]; // receitas dadas ao entrar na fase
  unlockPower?: boolean;
  boss?: AntKind;
  tutorial?: string;
  newAnts: AntKind[];
  coins: number;
}

const S = (t: number, kind: AntKind, row?: number, n?: number): Spawn => ({ t, kind, row, n });

const C8: SweetId[] = ['cupcake', 'algodao', 'paoDeMel', 'brigadeiro', 'beijinho', 'limao', 'pipoqueira', 'jujuba', 'pacoca', 'churros', 'doceDeLeite', 'bombom', 'vela', 'estrela', 'pirulito', 'suspiro', 'chocolateQuente', 'picole', 'casquinha', 'napolitano', 'guardaChuva', 'balaPicante', 'peDeMoleque', 'quindim', 'gengibre', 'wafer', 'biscoitoSorte', 'macaron', 'olhoSogra', 'camafeu', 'cajuzinho', 'paoDeLo'];
const C21: SweetId[] = [...C8, 'confete', 'chiclete', 'mariaMole', 'pudim'];
const C51: SweetId[] = [...C21, 'balaDeCoco', 'rapadura', 'pamonha', 'quebraQueixo'];
export const LEVELS: LevelDef[] = [
  {
    id: '1-1', world: 1, index: 1, name: 'A Primeira Fornada', rows: [2], cards: ['cupcake'], startSugar: 100, sky: true,
    tutorial: 'basics', newAnts: ['operaria'], unlock: 'algodao', coins: 120,
    objective: { id: 'noTheft', text: 'Não deixe nenhuma formiga chegar no bolo' },
    steps: [
      { name: 'Misturar', delay: 14, spawns: [S(0, 'operaria', 2), S(22, 'operaria', 2)] },
      { name: 'Untar', delay: 8, spawns: [S(0, 'operaria', 2), S(8, 'operaria', 2), S(14, 'operaria', 2, 2), S(22, 'operaria', 2)] },
      { name: 'Confeitar', delay: 6, final: true, spawns: [S(0, 'operaria', 2, 2), S(4, 'operaria', 2), S(8, 'operaria', 2, 2), S(13, 'operaria', 2, 3), S(18, 'operaria', 2, 2)] },
    ],
  },
  {
    id: '1-2', world: 1, index: 2, name: 'Nuvem de Açúcar', rows: [1, 2, 3], cards: ['cupcake', 'algodao'], startSugar: 50, sky: true,
    tutorial: 'algodao', newAnts: [], unlock: 'paoDeMel', coins: 140,
    objective: { id: 'algodoes3', text: 'Tenha 3 Algodões-Doces no tabuleiro ao mesmo tempo' },
    steps: [
      { name: 'Misturar', delay: 22, spawns: [S(0, 'operaria', 2, 2), S(16, 'operaria', 1, 2), S(28, 'operaria', 3, 2)] },
      { name: 'Untar', delay: 8, spawns: [S(0, 'operaria', undefined, 2), S(8, 'operaria', undefined, 2), S(14, 'operaria', 2, 3), S(24, 'operaria', undefined, 2), S(30, 'operaria', undefined, 2)] },
      { name: 'Assar', delay: 8, spawns: [S(0, 'operaria', 1, 3), S(10, 'operaria', 3, 3), S(18, 'operaria', undefined, 2), S(24, 'operaria', undefined, 2), S(28, 'operaria', undefined, 2)] },
      { name: 'Confeitar', delay: 8, final: true, spawns: [S(0, 'operaria', 1, 3), S(2, 'operaria', 2, 3), S(4, 'operaria', 3, 3), S(12, 'operaria', undefined, 2), S(15, 'operaria', undefined, 2), S(18, 'operaria', undefined, 2), S(22, 'operaria', 2, 3)] },
    ],
  },
  {
    id: '1-3', world: 1, index: 3, name: 'Teimoso como Pão de Mel', rows: [0, 1, 2, 3, 4], cards: ['cupcake', 'algodao', 'paoDeMel'], startSugar: 50, sky: true,
    tutorial: 'paoDeMel', newAnts: ['tampinha'], unlock: 'brigadeiro', unlockPower: true, coins: 160,
    objective: { id: 'noLoss', max: 1, text: 'Perca no máximo 1 doce (levado, comido ou derrubado)' },
    steps: [
      { name: 'Misturar', delay: 24, spawns: [S(0, 'operaria', undefined, 2), S(14, 'operaria', undefined, 2), S(24, 'operaria', undefined, 2), S(30, 'operaria', undefined, 3)] },
      { name: 'Untar', delay: 6, spawns: [S(0, 'operaria', undefined, 3), S(6, 'tampinha'), S(14, 'operaria', undefined, 2), S(20, 'operaria', undefined, 3), S(28, 'operaria', undefined, 2)] },
      { name: 'Assar', delay: 6, spawns: [S(0, 'tampinha'), S(5, 'operaria', undefined, 4), S(14, 'operaria', undefined, 2), S(18, 'tampinha'), S(26, 'operaria', undefined, 3), S(30, 'operaria', undefined, 2)] },
      { name: 'Confeitar', delay: 8, final: true, spawns: [S(0, 'operaria', 0, 3), S(1, 'operaria', 4, 3), S(4, 'tampinha', 2), S(8, 'operaria', undefined, 4), S(14, 'tampinha'), S(16, 'operaria', undefined, 3), S(22, 'tampinha'), S(24, 'operaria', undefined, 3)] },
    ],
  },
  {
    id: '1-4', world: 1, index: 4, name: 'Rola, Brigadeiro!', rows: [0, 1, 2, 3, 4], cards: ['cupcake', 'algodao', 'paoDeMel', 'brigadeiro'], startSugar: 50, sky: true,
    tutorial: 'brigadeiro', newAnts: ['mineira'], unlock: 'beijinho', coins: 180,
    objective: { id: 'roll3', text: 'Derrube 3 formigas com um único Brigadeiro' },
    steps: [
      { name: 'Misturar', delay: 22, spawns: [S(0, 'operaria', undefined, 2), S(10, 'operaria', undefined, 2), S(18, 'operaria', undefined, 3), S(26, 'tampinha'), S(32, 'operaria', undefined, 4)] },
      { name: 'Untar', delay: 6, spawns: [S(0, 'mineira', 2), S(6, 'operaria', undefined, 3), S(12, 'tampinha'), S(18, 'operaria', undefined, 4), S(26, 'operaria', undefined, 2), S(28, 'tampinha')] },
      { name: 'Assar', delay: 6, spawns: [S(0, 'operaria', undefined, 4), S(6, 'mineira'), S(10, 'tampinha'), S(14, 'operaria', undefined, 3), S(20, 'tampinha', undefined, 2), S(26, 'operaria', undefined, 4)] },
      { name: 'Confeitar', delay: 8, final: true, spawns: [S(0, 'operaria', undefined, 4), S(2, 'operaria', undefined, 4), S(5, 'tampinha'), S(7, 'tampinha'), S(10, 'mineira'), S(12, 'operaria', undefined, 4), S(18, 'tampinha', undefined, 2), S(20, 'mineira'), S(24, 'operaria', undefined, 4)] },
    ],
  },
  {
    id: '1-5', world: 1, index: 5, name: 'Sim, Aceito!', rows: [0, 1, 2, 3, 4], cards: ['cupcake', 'algodao', 'paoDeMel', 'brigadeiro', 'beijinho'], startSugar: 75, sky: true,
    tutorial: 'wedding', newAnts: [], coins: 200,
    objective: { id: 'weddings2', text: 'Faça 2 casamentos na mesma fase' },
    steps: [
      { name: 'Misturar', delay: 24, spawns: [S(0, 'operaria', undefined, 3), S(10, 'tampinha'), S(18, 'operaria', undefined, 3), S(26, 'operaria', undefined, 2), S(30, 'tampinha')] },
      { name: 'Untar', delay: 6, spawns: [S(0, 'operaria', undefined, 4), S(6, 'mineira'), S(10, 'tampinha', undefined, 2), S(18, 'operaria', undefined, 4), S(24, 'tampinha'), S(28, 'operaria', undefined, 3)] },
      { name: 'Assar', delay: 6, spawns: [S(0, 'tampinha', undefined, 2), S(4, 'operaria', undefined, 4), S(10, 'mineira'), S(14, 'operaria', undefined, 4), S(18, 'tampinha', undefined, 2), S(24, 'operaria', undefined, 4), S(28, 'mineira')] },
      { name: 'Confeitar', delay: 8, final: true, spawns: [S(0, 'operaria', 0, 4), S(0, 'operaria', 4, 4), S(4, 'tampinha', 1, 2), S(4, 'tampinha', 3, 2), S(9, 'mineira'), S(12, 'operaria', 2, 4), S(16, 'tampinha', undefined, 2), S(20, 'operaria', undefined, 4), S(22, 'mineira'), S(26, 'tampinha', undefined, 2), S(28, 'operaria', undefined, 4)] },
    ],
  },
  {
    id: '1-6', world: 1, index: 6, name: 'O Sargento Colherada', rows: [0, 1, 2, 3, 4], cards: ['cupcake', 'algodao', 'paoDeMel', 'brigadeiro', 'beijinho'], startSugar: 100, sky: true,
    newAnts: ['sargento'], boss: 'sargento', coins: 300,
    objective: { id: 'brigBoss3', text: 'Acerte o Sargento com 3 Brigadeiros' },
    steps: [
      { name: 'Misturar', delay: 26, spawns: [S(0, 'operaria', undefined, 3), S(8, 'tampinha'), S(16, 'operaria', undefined, 3), S(24, 'mineira'), S(28, 'tampinha', undefined, 2)] },
      { name: 'Untar', delay: 6, spawns: [S(0, 'operaria', undefined, 3), S(6, 'tampinha', undefined, 2), S(12, 'mineira'), S(16, 'operaria', undefined, 3), S(22, 'tampinha', undefined, 2), S(26, 'operaria', undefined, 3)] },
      { name: 'Chega o Sargento', delay: 8, final: true, spawns: [S(0, 'sargento', 2), S(10, 'operaria', undefined, 2), S(24, 'tampinha', undefined, 2), S(40, 'mineira'), S(50, 'operaria', undefined, 3)] },
    ],
  },
  // ─────────── Mundo 2 · Pomar Cristalizado ───────────
  {
    id: '2-1', world: 2, index: 1, name: 'A Trilha de Açúcar', rows: [0, 1, 2, 3, 4], cards: ['cupcake', 'algodao', 'paoDeMel', 'brigadeiro', 'beijinho'], startSugar: 75, sky: true,
    tutorial: 'turns', newAnts: ['batedora'], unlock: 'limao', coins: 220, cine: 'world2',
    turns: [{ row: 1, col: 5, to: 2 }, { row: 3, col: 3, to: 2 }],
    objective: { id: 'noTheft', text: 'Nenhuma formiga pode atravessar o tabuleiro até o bolo (as que saem de túnel do lado do bolo não contam)' },
    steps: [
      { name: 'Colher', delay: 22, spawns: [S(0, 'operaria', 1), S(8, 'operaria', 3), S(14, 'batedora', 2), S(20, 'operaria', undefined, 2), S(26, 'tampinha', 1), S(30, 'operaria', undefined, 2)] },
      { name: 'Descascar', delay: 6, spawns: [S(0, 'batedora', 1), S(1, 'operaria', 1, 3), S(8, 'tampinha', 3), S(12, 'batedora', 0), S(13, 'operaria', 0, 2), S(20, 'operaria', undefined, 3), S(26, 'tampinha', undefined, 2), S(30, 'mineira')] },
      { name: 'Cristalizar', delay: 6, spawns: [S(0, 'batedora', 3), S(1, 'operaria', 3, 3), S(6, 'tampinha', 1, 2), S(12, 'mineira'), S(14, 'operaria', undefined, 3), S(20, 'batedora', 4), S(21, 'operaria', 4, 2), S(26, 'tampinha', undefined, 2)] },
      { name: 'Servir', delay: 8, final: true, spawns: [S(0, 'batedora', 1), S(0, 'batedora', 3), S(2, 'operaria', 1, 3), S(2, 'operaria', 3, 3), S(8, 'tampinha', 2, 2), S(12, 'mineira'), S(14, 'operaria', undefined, 3), S(18, 'batedora', 0), S(19, 'tampinha', 0, 2), S(24, 'operaria', undefined, 3), S(26, 'mineira'), S(28, 'tampinha', undefined, 2)] },
    ],
  },
  {
    id: '2-2', world: 2, index: 2, name: 'Azedinho, Azedinho', rows: [0, 1, 2, 3, 4], cards: ['cupcake', 'algodao', 'paoDeMel', 'brigadeiro', 'beijinho', 'limao'], startSugar: 75, sky: true,
    tutorial: 'limao', newAnts: ['sauva'], unlock: 'pipoqueira', unlockTamandua: true, spatula: true, coins: 240,
    turns: [{ row: 0, col: 6, to: 1 }, { row: 4, col: 6, to: 3 }],
    objective: { id: 'dodge8', text: 'Faça 8 formigas desviarem de uma Bala de Limão' },
    steps: [
      { name: 'Colher', delay: 22, spawns: [S(0, 'operaria', 2), S(8, 'batedora', 1), S(12, 'operaria', 3, 2), S(18, 'sauva', 2), S(26, 'operaria', undefined, 3), S(30, 'tampinha')] },
      { name: 'Descascar', delay: 6, spawns: [S(0, 'sauva', 1), S(4, 'operaria', 1, 2), S(8, 'batedora', 0), S(9, 'operaria', 0, 3), S(16, 'sauva', 3), S(20, 'tampinha', undefined, 2), S(26, 'mineira'), S(28, 'operaria', undefined, 3)] },
      { name: 'Cristalizar', delay: 6, spawns: [S(0, 'sauva', 2), S(2, 'sauva', 4), S(6, 'operaria', undefined, 3), S(10, 'batedora', 3), S(11, 'tampinha', 3, 2), S(16, 'mineira'), S(18, 'sauva', 1), S(22, 'operaria', undefined, 3), S(28, 'tampinha', undefined, 2)] },
      { name: 'Servir', delay: 8, final: true, spawns: [S(0, 'batedora', 0), S(0, 'batedora', 4), S(1, 'operaria', 0, 3), S(1, 'operaria', 4, 3), S(6, 'sauva', 2, 2), S(10, 'mineira'), S(12, 'tampinha', undefined, 2), S(16, 'sauva', undefined, 2), S(20, 'operaria', undefined, 3), S(24, 'batedora', 2), S(25, 'operaria', 2, 3), S(30, 'sauva', undefined, 2)] },
    ],
  },
  {
    id: '2-3', world: 2, index: 3, name: 'Pipoca no Pomar', rows: [0, 1, 2, 3, 4], cards: ['cupcake', 'algodao', 'paoDeMel', 'brigadeiro', 'beijinho', 'limao', 'pipoqueira'], startSugar: 75, sky: true,
    tutorial: 'pipoqueira', newAnts: ['grilo'], unlock: 'jujuba', spatula: true, power: 'tamandua', coins: 260,
    turns: [{ row: 2, col: 6, to: 1 }, { row: 2, col: 2, to: 3 }],
    objective: { id: 'leaves6', text: 'Derrube 6 folhas de Saúva' },
    steps: [
      { name: 'Colher', delay: 24, spawns: [S(0, 'sauva', 2), S(10, 'operaria', undefined, 2), S(16, 'grilo', 1), S(22, 'sauva', 3), S(28, 'operaria', undefined, 3)] },
      { name: 'Descascar', delay: 6, spawns: [S(0, 'grilo', 0), S(2, 'sauva', 0), S(6, 'batedora', 4), S(7, 'operaria', 4, 3), S(12, 'sauva', 2, 2), S(18, 'grilo', 3), S(20, 'tampinha', undefined, 2), S(26, 'mineira'), S(28, 'sauva', undefined, 2)] },
      { name: 'Cristalizar', delay: 6, spawns: [S(0, 'sauva', 1, 2), S(0, 'sauva', 3, 2), S(6, 'grilo', undefined, 2), S(10, 'operaria', undefined, 3), S(14, 'batedora', 2), S(15, 'tampinha', 2, 2), S(20, 'mineira'), S(22, 'sauva', undefined, 2), S(28, 'grilo', undefined, 2)] },
      { name: 'Servir', delay: 8, final: true, spawns: [S(0, 'sauva', 0, 2), S(0, 'sauva', 4, 2), S(4, 'grilo', 2, 2), S(8, 'batedora', 1), S(9, 'operaria', 1, 3), S(12, 'tampinha', 3, 3), S(16, 'mineira'), S(18, 'sauva', undefined, 3), S(22, 'grilo', undefined, 2), S(26, 'operaria', undefined, 3), S(30, 'sauva', undefined, 2), S(32, 'mineira')] },
    ],
  },
  {
    id: '2-4', world: 2, index: 4, name: 'Pula, Jujuba!', rows: [0, 1, 2, 3, 4], cards: ['cupcake', 'algodao', 'paoDeMel', 'brigadeiro', 'beijinho', 'limao', 'pipoqueira', 'jujuba'], startSugar: 100, sky: true,
    tutorial: 'jujuba', newAnts: ['soldado'], unlock: 'pacoca', spatula: true, power: 'tamandua', coins: 280,
    turns: [{ row: 1, col: 4, to: 0 }, { row: 3, col: 4, to: 4 }, { row: 0, col: 7, to: 1 }, { row: 4, col: 7, to: 3 }],
    objective: { id: 'boing10', text: 'Arremesse 10 formigas com a Jujuba' },
    steps: [
      { name: 'Colher', delay: 24, spawns: [S(0, 'operaria', undefined, 2), S(8, 'soldado', 2), S(14, 'grilo', 1), S(20, 'sauva', 3), S(26, 'operaria', undefined, 3), S(30, 'soldado', 0)] },
      { name: 'Descascar', delay: 6, spawns: [S(0, 'soldado', 1), S(2, 'operaria', 1, 3), S(8, 'batedora', 3), S(9, 'tampinha', 3, 2), S(14, 'grilo', undefined, 2), S(18, 'sauva', 2, 2), S(22, 'mineira'), S(26, 'soldado', 4), S(28, 'operaria', undefined, 3)] },
      { name: 'Cristalizar', delay: 6, spawns: [S(0, 'soldado', 2), S(1, 'sauva', 2, 2), S(6, 'batedora', 0), S(7, 'operaria', 0, 3), S(12, 'grilo', undefined, 2), S(16, 'soldado', 3), S(18, 'tampinha', undefined, 2), S(22, 'mineira'), S(24, 'sauva', undefined, 2), S(28, 'operaria', undefined, 3)] },
      { name: 'Servir', delay: 8, final: true, spawns: [S(0, 'soldado', 1), S(0, 'soldado', 3), S(2, 'operaria', 1, 3), S(2, 'operaria', 3, 3), S(8, 'batedora', 2), S(9, 'sauva', 2, 2), S(12, 'grilo', undefined, 3), S(16, 'mineira'), S(18, 'soldado', undefined, 2), S(22, 'tampinha', undefined, 3), S(26, 'sauva', undefined, 2), S(28, 'mineira'), S(30, 'operaria', undefined, 3)] },
    ],
  },
  {
    id: '2-5', world: 2, index: 5, name: 'Paçoca com Brigadeiro', rows: [0, 1, 2, 3, 4], cards: ['cupcake', 'algodao', 'paoDeMel', 'brigadeiro', 'beijinho', 'limao', 'pipoqueira', 'jujuba', 'pacoca'], startSugar: 100, sky: true,
    tutorial: 'pacoca', newAnts: [], spatula: true, power: 'tamandua', coins: 300,
    turns: [{ row: 2, col: 7, to: 1 }, { row: 2, col: 7, to: 3 }, { row: 0, col: 3, to: 1 }, { row: 4, col: 3, to: 3 }],
    objective: { id: 'pacoca2', text: 'Faça 2 Brigadeiros de Paçoca (Paçoca em cima de Brigadeiro)' },
    steps: [
      { name: 'Colher', delay: 26, spawns: [S(0, 'operaria', undefined, 3), S(8, 'grilo', undefined, 2), S(14, 'soldado'), S(18, 'sauva', undefined, 2), S(24, 'batedora', 2), S(25, 'operaria', 2, 3), S(30, 'tampinha', undefined, 2)] },
      { name: 'Descascar', delay: 6, spawns: [S(0, 'soldado', undefined, 2), S(4, 'sauva', undefined, 2), S(8, 'grilo', undefined, 2), S(12, 'mineira'), S(14, 'batedora', 0), S(15, 'operaria', 0, 3), S(20, 'tampinha', undefined, 3), S(24, 'soldado'), S(28, 'sauva', undefined, 2), S(30, 'mineira')] },
      { name: 'Cristalizar', delay: 6, spawns: [S(0, 'batedora', 4), S(1, 'operaria', 4, 3), S(4, 'soldado', 2, 2), S(8, 'sauva', undefined, 3), S(12, 'grilo', undefined, 3), S(16, 'mineira'), S(18, 'tampinha', undefined, 3), S(24, 'soldado', undefined, 2), S(28, 'operaria', undefined, 3), S(30, 'mineira')] },
      { name: 'Servir', delay: 8, final: true, spawns: [S(0, 'batedora', 0), S(0, 'batedora', 2), S(0, 'batedora', 4), S(1, 'operaria', 0, 3), S(1, 'operaria', 2, 3), S(1, 'operaria', 4, 3), S(8, 'soldado', undefined, 2), S(10, 'sauva', undefined, 3), S(14, 'grilo', undefined, 3), S(18, 'mineira'), S(20, 'tampinha', undefined, 3), S(24, 'soldado', undefined, 2), S(26, 'mineira'), S(28, 'sauva', undefined, 3), S(32, 'operaria', undefined, 3)] },
    ],
  },
  {
    id: '2-6', world: 2, index: 6, name: 'A Dona Lagarta', rows: [0, 1, 2, 3, 4], cards: ['cupcake', 'algodao', 'paoDeMel', 'brigadeiro', 'beijinho', 'limao', 'pipoqueira', 'jujuba', 'pacoca'], startSugar: 125, sky: true,
    newAnts: ['lagarta'], boss: 'lagarta', spatula: true, power: 'tamandua', coins: 420,
    turns: [{ row: 0, col: 6, to: 1 }, { row: 4, col: 6, to: 3 }],
    objective: { id: 'noLoss', max: 7, text: 'Perca no máximo 7 doces (levados, comidos ou derrubados)' },
    steps: [
      { name: 'Colher', delay: 26, spawns: [S(0, 'operaria', undefined, 3), S(8, 'sauva', undefined, 2), S(14, 'grilo', undefined, 2), S(20, 'soldado'), S(24, 'batedora', 1), S(25, 'operaria', 1, 3), S(30, 'mineira')] },
      { name: 'Descascar', delay: 6, spawns: [S(0, 'soldado', undefined, 2), S(4, 'sauva', undefined, 3), S(10, 'grilo', undefined, 2), S(14, 'tampinha', undefined, 3), S(18, 'mineira'), S(20, 'batedora', 3), S(21, 'operaria', 3, 3), S(28, 'sauva', undefined, 2)] },
      { name: 'Chega a Dona Lagarta', delay: 10, final: true, spawns: [S(0, 'lagarta', 2), S(12, 'operaria', undefined, 3), S(26, 'sauva', undefined, 2), S(40, 'grilo', undefined, 2), S(52, 'soldado', undefined, 2), S(64, 'batedora', undefined, 2)] },
    ],
  },
  // ─────────── Mundo 3 · Lago de Chocolate ───────────
  {
    id: '3-1', world: 3, index: 1, name: 'Margens de Calda', rows: [0, 1, 2, 3, 4], liquid: [1, 3], grant: ['rosquinha'], cards: ['cupcake', 'algodao', 'paoDeMel', 'brigadeiro', 'beijinho', 'limao', 'pipoqueira', 'jujuba', 'pacoca', 'rosquinha'], startSugar: 100, sky: true,
    tutorial: 'calda', newAnts: ['correicao'], unlock: 'churros', spatula: true, power: 'tamandua', coins: 330, cine: 'world3',
    objective: { id: 'boias8', text: 'Ponha 8 Rosquinhas Boia na calda' },
    steps: [
      { name: 'Derreter', delay: 26, spawns: [S(0, 'operaria', 1), S(8, 'correicao', 3, 5), S(16, 'operaria', undefined, 2), S(22, 'sauva', 2), S(28, 'correicao', 1, 5)] },
      { name: 'Mexer', delay: 6, spawns: [S(0, 'soldado', 0), S(4, 'correicao', 2, 6), S(10, 'batedora', 4), S(11, 'operaria', 4, 3), S(16, 'tampinha', 1, 2), S(20, 'correicao', 3, 6), S(26, 'grilo', undefined, 2), S(30, 'mineira')] },
      { name: 'Temperar', delay: 6, spawns: [S(0, 'correicao', 1, 6), S(0, 'correicao', 3, 6), S(6, 'sauva', undefined, 2), S(10, 'soldado', 2), S(14, 'batedora', 0), S(15, 'operaria', 0, 3), S(20, 'mineira'), S(22, 'tampinha', undefined, 3), S(28, 'correicao', undefined, 6)] },
      { name: 'Banhar', delay: 8, final: true, spawns: [S(0, 'correicao', 0, 6), S(0, 'correicao', 4, 6), S(4, 'soldado', 2, 2), S(8, 'sauva', 1, 2), S(8, 'sauva', 3, 2), S(12, 'mineira'), S(14, 'grilo', undefined, 3), S(18, 'batedora', 2), S(19, 'operaria', 2, 3), S(24, 'correicao', undefined, 6), S(26, 'tampinha', undefined, 3), S(30, 'mineira'), S(32, 'correicao', undefined, 6)] },
    ],
  },
  {
    id: '3-2', world: 3, index: 2, name: 'Zum-Zum no Lago', rows: [0, 1, 2, 3, 4], liquid: [2], cards: ['cupcake', 'algodao', 'paoDeMel', 'brigadeiro', 'beijinho', 'limao', 'pipoqueira', 'jujuba', 'pacoca', 'rosquinha', 'churros'], startSugar: 100, sky: true,
    tutorial: 'vespa', newAnts: ['vespa'], unlock: 'doceDeLeite', unlockColher: true, spatula: true, power: 'tamandua', coins: 350,
    turns: [{ row: 0, col: 6, to: 1 }, { row: 4, col: 6, to: 3 }],
    objective: { id: 'vespas6', text: 'Derrube 6 Vespas' },
    steps: [
      { name: 'Derreter', delay: 26, spawns: [S(0, 'operaria', undefined, 2), S(10, 'vespa', 2), S(16, 'correicao', 1, 5), S(22, 'vespa', 3), S(28, 'sauva', undefined, 2)] },
      { name: 'Mexer', delay: 6, spawns: [S(0, 'vespa', 1), S(2, 'vespa', 3), S(6, 'soldado', 2), S(10, 'correicao', 0, 6), S(16, 'grilo', undefined, 2), S(20, 'vespa', undefined, 2), S(24, 'tampinha', undefined, 3), S(30, 'mineira')] },
      { name: 'Temperar', delay: 6, spawns: [S(0, 'correicao', 4, 6), S(4, 'vespa', undefined, 2), S(8, 'sauva', undefined, 2), S(12, 'batedora', 2), S(13, 'operaria', 2, 3), S(18, 'vespa', undefined, 3), S(22, 'soldado', undefined, 2), S(28, 'mineira'), S(30, 'correicao', undefined, 6)] },
      { name: 'Banhar', delay: 8, final: true, spawns: [S(0, 'vespa', 0), S(0, 'vespa', 4), S(2, 'correicao', 1, 6), S(2, 'correicao', 3, 6), S(8, 'soldado', 2, 2), S(12, 'vespa', undefined, 3), S(16, 'sauva', undefined, 3), S(20, 'mineira'), S(22, 'grilo', undefined, 3), S(26, 'vespa', undefined, 3), S(30, 'tampinha', undefined, 3), S(32, 'correicao', undefined, 6)] },
    ],
  },
  {
    id: '3-3', world: 3, index: 3, name: 'Doce de Leite Grudento', rows: [0, 1, 2, 3, 4], liquid: [1, 3], cards: ['cupcake', 'algodao', 'paoDeMel', 'brigadeiro', 'beijinho', 'limao', 'pipoqueira', 'jujuba', 'pacoca', 'rosquinha', 'churros', 'doceDeLeite'], startSugar: 100, sky: true,
    tutorial: 'doceDeLeite', newAnts: ['besouro'], unlock: 'bombom', spatula: true, power: 'colher', coins: 370,
    objective: { id: 'weddings3', text: 'Faça 3 casamentos com Doce de Leite' },
    steps: [
      { name: 'Derreter', delay: 26, spawns: [S(0, 'operaria', undefined, 2), S(8, 'besouro', 2), S(16, 'vespa', 1), S(20, 'correicao', 3, 6), S(28, 'sauva', undefined, 2)] },
      { name: 'Mexer', delay: 6, spawns: [S(0, 'besouro', 0), S(4, 'correicao', 4, 6), S(8, 'vespa', undefined, 2), S(12, 'soldado', 2), S(16, 'grilo', undefined, 2), S(20, 'besouro', 4), S(24, 'tampinha', undefined, 3), S(30, 'mineira')] },
      { name: 'Temperar', delay: 6, spawns: [S(0, 'besouro', 1), S(0, 'besouro', 3), S(6, 'vespa', undefined, 2), S(10, 'correicao', 2, 6), S(14, 'sauva', undefined, 3), S(18, 'soldado', undefined, 2), S(22, 'mineira'), S(24, 'batedora', 0), S(25, 'operaria', 0, 3), S(30, 'vespa', undefined, 2)] },
      { name: 'Banhar', delay: 8, final: true, spawns: [S(0, 'besouro', 2), S(2, 'correicao', 0, 6), S(2, 'correicao', 4, 6), S(6, 'vespa', undefined, 3), S(10, 'besouro', undefined, 2), S(14, 'soldado', undefined, 2), S(18, 'mineira'), S(20, 'sauva', undefined, 3), S(24, 'vespa', undefined, 3), S(28, 'grilo', undefined, 3), S(30, 'besouro'), S(32, 'correicao', undefined, 6)] },
    ],
  },
  {
    id: '3-4', world: 3, index: 4, name: 'Bombom Surpresa', rows: [0, 1, 2, 3, 4], liquid: [0, 4], cards: ['cupcake', 'algodao', 'paoDeMel', 'brigadeiro', 'beijinho', 'limao', 'pipoqueira', 'jujuba', 'pacoca', 'rosquinha', 'churros', 'doceDeLeite', 'bombom'], startSugar: 175, sky: true,
    tutorial: 'bombom', newAnts: [], spatula: true, power: 'colher', coins: 390,
    turns: [{ row: 2, col: 6, to: 1 }, { row: 2, col: 3, to: 3 }],
    objective: { id: 'bombom3', text: 'Exploda 3 Bombons Surpresa nas formigas' },
    steps: [
      { name: 'Derreter', delay: 26, spawns: [S(0, 'correicao', 2, 6), S(8, 'operaria', undefined, 3), S(14, 'vespa', undefined, 2), S(20, 'besouro'), S(26, 'soldado', undefined, 2)] },
      { name: 'Mexer', delay: 6, spawns: [S(0, 'correicao', 1, 6), S(0, 'correicao', 3, 6), S(6, 'sauva', undefined, 3), S(10, 'vespa', undefined, 2), S(14, 'besouro', undefined, 2), S(20, 'mineira'), S(22, 'tampinha', undefined, 3), S(28, 'grilo', undefined, 3)] },
      { name: 'Temperar', delay: 6, spawns: [S(0, 'soldado', undefined, 3), S(4, 'correicao', undefined, 6), S(8, 'vespa', undefined, 3), S(12, 'besouro', undefined, 2), S(16, 'batedora', 2), S(17, 'operaria', 2, 3), S(22, 'mineira'), S(24, 'sauva', undefined, 3), S(30, 'correicao', undefined, 6)] },
      { name: 'Banhar', delay: 8, final: true, spawns: [S(0, 'correicao', 0, 6), S(0, 'correicao', 2, 6), S(0, 'correicao', 4, 6), S(6, 'besouro', undefined, 2), S(8, 'vespa', undefined, 3), S(12, 'soldado', undefined, 3), S(16, 'mineira'), S(18, 'sauva', undefined, 3), S(22, 'vespa', undefined, 3), S(26, 'besouro', undefined, 2), S(28, 'mineira'), S(30, 'correicao', undefined, 6), S(32, 'tampinha', undefined, 3)] },
    ],
  },
  {
    id: '3-5', world: 3, index: 5, name: 'Casamento no Lago', rows: [0, 1, 2, 3, 4], liquid: [0, 2, 4], cards: ['cupcake', 'algodao', 'paoDeMel', 'brigadeiro', 'beijinho', 'limao', 'pipoqueira', 'jujuba', 'pacoca', 'rosquinha', 'churros', 'doceDeLeite', 'bombom'], startSugar: 275, sky: true,
    tutorial: 'boias', newAnts: [], spatula: true, power: 'colher', coins: 410,
    objective: { id: 'colher2', text: 'Use a Colher de Pau 2 vezes' },
    steps: [
      { name: 'Derreter', delay: 28, spawns: [S(0, 'operaria', undefined, 3), S(8, 'correicao', undefined, 5), S(16, 'vespa'), S(20, 'besouro', undefined, 2), S(26, 'sauva', undefined, 2), S(30, 'soldado')] },
      { name: 'Mexer', delay: 8, spawns: [S(0, 'vespa', undefined, 2), S(4, 'correicao', 1, 5), S(10, 'correicao', 3, 5), S(10, 'besouro', undefined, 2), S(14, 'soldado', undefined, 2), S(18, 'mineira'), S(20, 'grilo', undefined, 3), S(26, 'tampinha', undefined, 3), S(30, 'mineira')] },
      { name: 'Temperar', delay: 6, spawns: [S(0, 'besouro', undefined, 3), S(4, 'vespa', undefined, 3), S(8, 'correicao', undefined, 6), S(12, 'sauva', undefined, 3), S(16, 'soldado', undefined, 3), S(20, 'mineira'), S(22, 'batedora', 4), S(23, 'operaria', 4, 3), S(28, 'vespa', undefined, 3), S(30, 'correicao', undefined, 6)] },
      { name: 'Banhar', delay: 8, final: true, spawns: [S(0, 'vespa', undefined, 3), S(2, 'correicao', 0, 6), S(2, 'correicao', 4, 6), S(8, 'besouro', undefined, 2), S(12, 'soldado', undefined, 3), S(16, 'mineira'), S(18, 'sauva', undefined, 3), S(22, 'vespa', undefined, 3), S(26, 'mineira'), S(28, 'besouro'), S(30, 'grilo', undefined, 3), S(32, 'correicao', undefined, 6)] },
    ],
  },
  {
    id: '3-6', world: 3, index: 6, name: 'O Capitão Besourão', rows: [0, 1, 2, 3, 4], liquid: [1, 2, 3], cards: ['cupcake', 'algodao', 'paoDeMel', 'brigadeiro', 'beijinho', 'limao', 'pipoqueira', 'jujuba', 'pacoca', 'rosquinha', 'churros', 'doceDeLeite', 'bombom'], startSugar: 250, sky: true,
    newAnts: ['besourao'], boss: 'besourao', spatula: true, power: 'colher', coins: 560,
    objective: { id: 'noLoss', max: 11, text: 'Perca no máximo 11 doces (levados, comidos ou derrubados)' },
    steps: [
      { name: 'Derreter', delay: 28, spawns: [S(0, 'operaria', undefined, 3), S(8, 'correicao', undefined, 6), S(14, 'vespa'), S(20, 'besouro'), S(26, 'sauva', undefined, 2)] },
      { name: 'Mexer', delay: 6, spawns: [S(0, 'soldado', undefined, 2), S(4, 'vespa', undefined, 2), S(8, 'correicao', undefined, 6), S(14, 'besouro', undefined, 2), S(20, 'mineira'), S(22, 'grilo', undefined, 3), S(28, 'tampinha', undefined, 3)] },
      { name: 'Chega o Capitão', delay: 10, final: true, spawns: [S(0, 'besourao', 2), S(14, 'correicao', undefined, 6), S(28, 'vespa', undefined, 2), S(42, 'besouro', undefined, 2), S(54, 'sauva', undefined, 3), S(66, 'vespa', undefined, 3)] },
    ],
  },
  // ─────────── Mundo 4 · Bosque de Algodão-Doce (noite) ───────────
  {
    id: '4-1', world: 4, index: 1, name: 'Noite no Bosque', rows: [0, 1, 2, 3, 4], night: true, grant: ['vela'], cards: ['cupcake', 'algodao', 'paoDeMel', 'brigadeiro', 'beijinho', 'limao', 'pipoqueira', 'jujuba', 'pacoca', 'churros', 'doceDeLeite', 'bombom', 'vela'], startSugar: 125, sky: true,
    tutorial: 'night', newAnts: ['sombra'], unlock: 'estrela', spatula: true, power: 'colher', coins: 430, cine: 'world4',
    objective: { id: 'velas6', text: 'Acenda 6 Velas de Aniversário' },
    steps: [
      { name: 'Acender', delay: 26, spawns: [S(0, 'operaria', 2, 2), S(10, 'sombra', 1), S(16, 'operaria', undefined, 2), S(24, 'sombra', 3), S(30, 'tampinha', undefined, 2)] },
      { name: 'Sonhar', delay: 6, spawns: [S(0, 'sombra', undefined, 2), S(6, 'operaria', undefined, 3), S(12, 'correicao', undefined, 5), S(18, 'sombra', undefined, 2), S(24, 'soldado'), S(28, 'grilo', undefined, 2)] },
      { name: 'Contar Carneirinhos', delay: 6, spawns: [S(0, 'sombra', 0, 2), S(0, 'sombra', 4, 2), S(6, 'sauva', undefined, 2), S(12, 'operaria', undefined, 3), S(18, 'mineira'), S(22, 'sombra', undefined, 3), S(28, 'besouro')] },
      { name: 'Madrugada', delay: 8, final: true, spawns: [S(0, 'sombra', 1, 3), S(0, 'sombra', 3, 3), S(6, 'soldado', 2, 2), S(12, 'correicao', undefined, 6), S(16, 'sombra', undefined, 3), S(20, 'mineira'), S(24, 'tampinha', undefined, 3), S(28, 'sombra', undefined, 3)] },
    ],
  },
  {
    id: '4-2', world: 4, index: 2, name: 'Asas na Luz', rows: [0, 1, 2, 3, 4], night: true, cards: ['cupcake', 'algodao', 'paoDeMel', 'brigadeiro', 'beijinho', 'limao', 'pipoqueira', 'jujuba', 'pacoca', 'churros', 'doceDeLeite', 'bombom', 'vela', 'estrela'], startSugar: 125, sky: true,
    tutorial: 'estrela', newAnts: ['mariposa'], unlock: 'pirulito', spatula: true, power: 'colher', coins: 450,
    objective: { id: 'mariposas5', text: 'Derrube 5 Mariposas' },
    steps: [
      { name: 'Acender', delay: 26, spawns: [S(0, 'operaria', undefined, 2), S(10, 'mariposa'), S(16, 'sombra', undefined, 2), S(24, 'mariposa'), S(30, 'tampinha', undefined, 2)] },
      { name: 'Sonhar', delay: 6, spawns: [S(0, 'mariposa', undefined, 2), S(6, 'sombra', undefined, 3), S(12, 'vespa'), S(16, 'correicao', undefined, 6), S(22, 'mariposa'), S(26, 'soldado', undefined, 2), S(30, 'grilo', undefined, 2)] },
      { name: 'Contar Carneirinhos', delay: 6, spawns: [S(0, 'sombra', 2, 3), S(4, 'mariposa', undefined, 2), S(10, 'sauva', undefined, 2), S(14, 'operaria', undefined, 3), S(18, 'mineira'), S(22, 'mariposa', undefined, 2), S(26, 'besouro'), S(30, 'sombra', undefined, 3)] },
      { name: 'Madrugada', delay: 8, final: true, spawns: [S(0, 'mariposa', undefined, 3), S(2, 'sombra', 0, 3), S(2, 'sombra', 4, 3), S(8, 'soldado', undefined, 2), S(12, 'vespa', undefined, 2), S(16, 'mariposa', undefined, 2), S(20, 'correicao', undefined, 6), S(24, 'mineira'), S(28, 'sombra', undefined, 3), S(30, 'mariposa', undefined, 2)] },
    ],
  },
  {
    id: '4-3', world: 4, index: 3, name: 'Teia no Galho', rows: [0, 1, 2, 3, 4], night: true, cards: ['cupcake', 'algodao', 'paoDeMel', 'brigadeiro', 'beijinho', 'limao', 'pipoqueira', 'jujuba', 'pacoca', 'churros', 'doceDeLeite', 'bombom', 'vela', 'estrela', 'pirulito'], startSugar: 125, sky: true,
    tutorial: 'pirulito', newAnts: ['aranhinha'], unlock: 'suspiro', unlockLua: true, spatula: true, power: 'colher', coins: 470,
    objective: { id: 'hypno8', text: 'Hipnotize 8 formigas com o Pirulito' },
    steps: [
      { name: 'Acender', delay: 26, spawns: [S(0, 'sombra', undefined, 2), S(8, 'aranhinha'), S(14, 'operaria', undefined, 3), S(20, 'mariposa'), S(26, 'aranhinha'), S(30, 'tampinha', undefined, 2)] },
      { name: 'Sonhar', delay: 6, spawns: [S(0, 'sombra', undefined, 3), S(4, 'aranhinha'), S(10, 'soldado', undefined, 2), S(14, 'mariposa', undefined, 2), S(18, 'correicao', undefined, 6), S(24, 'aranhinha'), S(28, 'grilo', undefined, 3)] },
      { name: 'Contar Carneirinhos', delay: 6, spawns: [S(0, 'besouro', undefined, 2), S(4, 'aranhinha', undefined, 2), S(10, 'sombra', undefined, 3), S(14, 'sauva', undefined, 2), S(18, 'mariposa', undefined, 2), S(22, 'mineira'), S(26, 'operaria', undefined, 3), S(30, 'aranhinha')] },
      { name: 'Madrugada', delay: 8, final: true, spawns: [S(0, 'sombra', 1, 3), S(0, 'sombra', 3, 3), S(4, 'aranhinha', undefined, 2), S(8, 'soldado', undefined, 2), S(12, 'mariposa', undefined, 2), S(16, 'correicao', undefined, 6), S(20, 'besouro'), S(24, 'aranhinha', undefined, 2), S(28, 'sombra', undefined, 3), S(30, 'tampinha', undefined, 3)] },
    ],
  },
  {
    id: '4-4', world: 4, index: 4, name: 'Hora de Dormir', rows: [0, 1, 2, 3, 4], night: true, cards: ['cupcake', 'algodao', 'paoDeMel', 'brigadeiro', 'beijinho', 'limao', 'pipoqueira', 'jujuba', 'pacoca', 'churros', 'doceDeLeite', 'bombom', 'vela', 'estrela', 'pirulito', 'suspiro'], startSugar: 175, sky: true,
    tutorial: 'suspiro', newAnts: [], spatula: true, power: 'lua', coins: 490,
    objective: { id: 'sleep10', text: 'Faça 10 formigas cochilarem com o Suspiro' },
    steps: [
      { name: 'Acender', delay: 26, spawns: [S(0, 'correicao', undefined, 6), S(8, 'sombra', undefined, 2), S(14, 'mariposa', undefined, 2), S(20, 'aranhinha'), S(26, 'soldado', undefined, 2)] },
      { name: 'Sonhar', delay: 6, spawns: [S(0, 'sombra', 1, 3), S(0, 'sombra', 3, 3), S(6, 'aranhinha', undefined, 2), S(10, 'mariposa', undefined, 2), S(14, 'besouro', undefined, 2), S(20, 'mineira'), S(22, 'operaria', undefined, 3), S(28, 'grilo', undefined, 3)] },
      { name: 'Contar Carneirinhos', delay: 6, spawns: [S(0, 'soldado', undefined, 3), S(4, 'correicao', undefined, 6), S(8, 'mariposa', undefined, 2), S(12, 'aranhinha', undefined, 2), S(16, 'sombra', undefined, 3), S(20, 'vespa', undefined, 2), S(24, 'mineira'), S(28, 'sauva', undefined, 3)] },
      { name: 'Madrugada', delay: 8, final: true, spawns: [S(0, 'sombra', 0, 3), S(0, 'sombra', 2, 3), S(0, 'sombra', 4, 3), S(6, 'aranhinha', undefined, 2), S(10, 'mariposa', undefined, 3), S(14, 'soldado', undefined, 2), S(18, 'besouro', undefined, 2), S(22, 'correicao', undefined, 6), S(26, 'mineira'), S(28, 'sombra', undefined, 3)] },
    ],
  },
  {
    id: '4-5', world: 4, index: 5, name: 'Casamento ao Luar', rows: [0, 1, 2, 3, 4], night: true, cards: ['cupcake', 'algodao', 'paoDeMel', 'brigadeiro', 'beijinho', 'limao', 'pipoqueira', 'jujuba', 'pacoca', 'churros', 'doceDeLeite', 'bombom', 'vela', 'estrela', 'pirulito', 'suspiro'], startSugar: 175, sky: true,
    tutorial: 'weds4', newAnts: [], spatula: true, power: 'lua', coins: 510,
    objective: { id: 'weddings3', text: 'Faça 3 casamentos nesta fase' },
    steps: [
      { name: 'Acender', delay: 28, spawns: [S(0, 'sombra', undefined, 3), S(8, 'mariposa', undefined, 2), S(14, 'aranhinha'), S(20, 'correicao', undefined, 6), S(26, 'soldado', undefined, 2)] },
      { name: 'Sonhar', delay: 6, spawns: [S(0, 'besouro', undefined, 2), S(4, 'sombra', undefined, 3), S(10, 'aranhinha', undefined, 2), S(14, 'mariposa', undefined, 2), S(18, 'vespa', undefined, 2), S(22, 'mineira'), S(26, 'tampinha', undefined, 3), S(30, 'sombra', undefined, 3)] },
      { name: 'Contar Carneirinhos', delay: 6, spawns: [S(0, 'soldado', undefined, 3), S(4, 'correicao', undefined, 6), S(8, 'aranhinha', undefined, 2), S(12, 'mariposa', undefined, 3), S(16, 'sombra', undefined, 3), S(20, 'mineira'), S(24, 'sauva', undefined, 3), S(28, 'grilo', undefined, 3)] },
      { name: 'Madrugada', delay: 8, final: true, spawns: [S(0, 'sombra', 1, 3), S(0, 'sombra', 3, 3), S(4, 'mariposa', undefined, 3), S(8, 'aranhinha', undefined, 2), S(12, 'besouro', undefined, 2), S(16, 'soldado', undefined, 3), S(20, 'correicao', undefined, 6), S(24, 'vespa', undefined, 2), S(28, 'mineira'), S(30, 'sombra', undefined, 3)] },
    ],
  },
  {
    id: '4-6', world: 4, index: 6, name: 'A Dona Aranha', rows: [0, 1, 2, 3, 4], night: true, cards: ['cupcake', 'algodao', 'paoDeMel', 'brigadeiro', 'beijinho', 'limao', 'pipoqueira', 'jujuba', 'pacoca', 'churros', 'doceDeLeite', 'bombom', 'vela', 'estrela', 'pirulito', 'suspiro'], startSugar: 200, sky: true,
    newAnts: ['aranha'], boss: 'aranha', spatula: true, power: 'lua', coins: 640,
    objective: { id: 'noLoss', max: 20, text: 'Perca no máximo 20 doces (levados, comidos ou derrubados)' },
    steps: [
      { name: 'Acender', delay: 28, spawns: [S(0, 'sombra', undefined, 3), S(8, 'mariposa'), S(14, 'aranhinha'), S(20, 'correicao', undefined, 5), S(26, 'soldado')] },
      { name: 'Sonhar', delay: 6, spawns: [S(0, 'sombra', undefined, 2), S(4, 'mariposa'), S(8, 'besouro'), S(14, 'aranhinha'), S(20, 'mineira'), S(22, 'grilo', undefined, 2)] },
      { name: 'A Dona Aranha', delay: 10, final: true, spawns: [S(0, 'aranha', 2), S(16, 'sombra', undefined, 2), S(30, 'mariposa'), S(44, 'correicao', undefined, 5), S(56, 'sombra', undefined, 2), S(70, 'mariposa', undefined, 2)] },
    ],
  },
  // ─────────── Mundo 5 · Picos de Sorvete (gelo e nevasca) ───────────
  {
    id: '5-1', world: 5, index: 1, name: 'Pé da Montanha', rows: [0, 1, 2, 3, 4], ice: [2], blizzard: true, grant: ['chocolateQuente'], cards: ['cupcake', 'algodao', 'paoDeMel', 'brigadeiro', 'beijinho', 'limao', 'pipoqueira', 'jujuba', 'pacoca', 'churros', 'doceDeLeite', 'bombom', 'vela', 'estrela', 'pirulito', 'suspiro', 'chocolateQuente'], startSugar: 125, sky: true,
    tutorial: 'ice', newAnts: ['patinadora'], unlock: 'picole', spatula: true, power: 'lua', coins: 540, cine: 'world5',
    objective: { id: 'quentes4', text: 'Tenha 4 Chocolates Quentes no tabuleiro' },
    steps: [
      { name: 'Bater', delay: 26, spawns: [S(0, 'operaria', 2, 2), S(10, 'patinadora'), S(16, 'sombra', undefined, 2), S(24, 'patinadora'), S(30, 'tampinha', undefined, 2)] },
      { name: 'Gelar', delay: 6, spawns: [S(0, 'patinadora', undefined, 2), S(6, 'soldado', undefined, 2), S(12, 'correicao', undefined, 6), S(16, 'mariposa'), S(20, 'patinadora', undefined, 2), S(26, 'besouro'), S(30, 'grilo', undefined, 2)] },
      { name: 'Rechear', delay: 6, spawns: [S(0, 'patinadora', 1, 2), S(0, 'patinadora', 3, 2), S(6, 'sauva', undefined, 2), S(12, 'vespa', undefined, 2), S(16, 'mineira'), S(20, 'soldado', undefined, 2), S(24, 'patinadora', undefined, 3), S(30, 'aranhinha')] },
      { name: 'Cobertura', delay: 8, final: true, spawns: [S(0, 'patinadora', 0, 3), S(0, 'patinadora', 4, 3), S(6, 'soldado', 2, 2), S(10, 'correicao', undefined, 6), S(14, 'besouro', undefined, 2), S(18, 'mineira'), S(22, 'patinadora', undefined, 3), S(26, 'tampinha', undefined, 3), S(30, 'vespa', undefined, 2)] },
    ],
  },
  {
    id: '5-2', world: 5, index: 2, name: 'Pista de Patinação', rows: [0, 1, 2, 3, 4], ice: [1, 3], blizzard: true, cards: ['cupcake', 'algodao', 'paoDeMel', 'brigadeiro', 'beijinho', 'limao', 'pipoqueira', 'jujuba', 'pacoca', 'churros', 'doceDeLeite', 'bombom', 'vela', 'estrela', 'pirulito', 'suspiro', 'chocolateQuente', 'picole'], startSugar: 125, sky: true,
    tutorial: 'picole', newAnts: ['pulga'], unlock: 'casquinha', spatula: true, power: 'lua', coins: 560,
    objective: { id: 'freeze8', text: 'Congele 8 formigas com o Picolé' },
    steps: [
      { name: 'Bater', delay: 26, spawns: [S(0, 'patinadora', undefined, 2), S(8, 'pulga', undefined, 2), S(16, 'operaria', undefined, 3), S(22, 'pulga', undefined, 2), S(30, 'soldado')] },
      { name: 'Gelar', delay: 6, spawns: [S(0, 'pulga', undefined, 3), S(6, 'patinadora', undefined, 3), S(12, 'besouro'), S(16, 'correicao', undefined, 6), S(20, 'pulga', undefined, 2), S(26, 'vespa', undefined, 2), S(30, 'mineira')] },
      { name: 'Rechear', delay: 6, spawns: [S(0, 'soldado', undefined, 2), S(4, 'pulga', 1, 3), S(4, 'pulga', 3, 3), S(10, 'patinadora', undefined, 3), S(16, 'sauva', undefined, 2), S(20, 'aranhinha'), S(24, 'mineira'), S(28, 'patinadora', undefined, 3)] },
      { name: 'Cobertura', delay: 8, final: true, spawns: [S(0, 'pulga', undefined, 4), S(4, 'patinadora', 0, 3), S(4, 'patinadora', 4, 3), S(10, 'soldado', undefined, 2), S(14, 'besouro', undefined, 2), S(18, 'correicao', undefined, 6), S(22, 'pulga', undefined, 3), S(26, 'mineira'), S(30, 'patinadora', undefined, 3)] },
    ],
  },
  {
    id: '5-3', world: 5, index: 3, name: 'Casquinha no Pico', rows: [0, 1, 2, 3, 4], ice: [0, 4], blizzard: true, cards: ['cupcake', 'algodao', 'paoDeMel', 'brigadeiro', 'beijinho', 'limao', 'pipoqueira', 'jujuba', 'pacoca', 'churros', 'doceDeLeite', 'bombom', 'vela', 'estrela', 'pirulito', 'suspiro', 'chocolateQuente', 'picole', 'casquinha'], startSugar: 150, sky: true,
    tutorial: 'casquinha', newAnts: ['ieti'], unlock: 'napolitano', unlockSol: true, spatula: true, power: 'lua', coins: 580,
    objective: { id: 'scoops8', text: 'Derrube 8 bolas de sorvete nas formigas' },
    steps: [
      { name: 'Bater', delay: 26, spawns: [S(0, 'operaria', undefined, 3), S(8, 'ieti', 2), S(16, 'patinadora', undefined, 2), S(22, 'pulga', undefined, 2), S(30, 'tampinha', undefined, 2)] },
      { name: 'Gelar', delay: 6, spawns: [S(0, 'ieti'), S(6, 'pulga', undefined, 3), S(10, 'patinadora', undefined, 3), S(14, 'correicao', undefined, 6), S(20, 'soldado', undefined, 2), S(24, 'ieti'), S(30, 'vespa', undefined, 2)] },
      { name: 'Rechear', delay: 6, spawns: [S(0, 'ieti', 1), S(0, 'ieti', 3), S(6, 'pulga', undefined, 3), S(10, 'besouro'), S(14, 'patinadora', undefined, 3), S(20, 'mineira'), S(22, 'sauva', undefined, 2), S(28, 'aranhinha', undefined, 2)] },
      { name: 'Cobertura', delay: 8, final: true, spawns: [S(0, 'ieti', 0), S(0, 'ieti', 4), S(4, 'patinadora', undefined, 3), S(8, 'pulga', undefined, 4), S(12, 'soldado', undefined, 2), S(16, 'ieti', 2), S(20, 'correicao', undefined, 6), S(24, 'mineira'), S(28, 'patinadora', undefined, 3)] },
    ],
  },
  {
    id: '5-4', world: 5, index: 4, name: 'Avalanche de Flocos', rows: [0, 1, 2, 3, 4], ice: [1, 2, 3], blizzard: true, cards: ['cupcake', 'algodao', 'paoDeMel', 'brigadeiro', 'beijinho', 'limao', 'pipoqueira', 'jujuba', 'pacoca', 'churros', 'doceDeLeite', 'bombom', 'vela', 'estrela', 'pirulito', 'suspiro', 'chocolateQuente', 'picole', 'casquinha', 'napolitano'], startSugar: 175, sky: true,
    tutorial: 'napolitano', newAnts: [], spatula: true, power: 'sol', coins: 600,
    objective: { id: 'noTheft', max: 9, text: 'No máximo 9 formigas podem atravessar o tabuleiro até o bolo (as que saem de túnel do lado do bolo não contam)' },
    steps: [
      { name: 'Bater', delay: 26, spawns: [S(0, 'patinadora', undefined, 3), S(8, 'pulga', undefined, 3), S(14, 'ieti'), S(20, 'correicao', undefined, 6), S(26, 'soldado', undefined, 2)] },
      { name: 'Gelar', delay: 6, spawns: [S(0, 'ieti', undefined, 2), S(6, 'patinadora', undefined, 3), S(10, 'vespa', undefined, 2), S(14, 'pulga', undefined, 4), S(20, 'besouro', undefined, 2), S(24, 'mineira'), S(28, 'patinadora', undefined, 3)] },
      { name: 'Rechear', delay: 6, spawns: [S(0, 'soldado', undefined, 3), S(4, 'ieti', undefined, 2), S(8, 'pulga', undefined, 4), S(12, 'patinadora', undefined, 3), S(16, 'correicao', undefined, 6), S(20, 'aranhinha', undefined, 2), S(24, 'mineira'), S(28, 'sauva', undefined, 3)] },
      { name: 'Cobertura', delay: 8, final: true, spawns: [S(0, 'ieti', 0), S(0, 'ieti', 2), S(0, 'ieti', 4), S(6, 'patinadora', undefined, 4), S(10, 'pulga', undefined, 4), S(14, 'soldado', undefined, 3), S(18, 'besouro', undefined, 2), S(22, 'correicao', undefined, 6), S(26, 'mineira'), S(28, 'vespa', undefined, 3)] },
    ],
  },
  {
    id: '5-5', world: 5, index: 5, name: 'Casamento na Neve', rows: [0, 1, 2, 3, 4], ice: [0, 2, 4], blizzard: true, cards: ['cupcake', 'algodao', 'paoDeMel', 'brigadeiro', 'beijinho', 'limao', 'pipoqueira', 'jujuba', 'pacoca', 'churros', 'doceDeLeite', 'bombom', 'vela', 'estrela', 'pirulito', 'suspiro', 'chocolateQuente', 'picole', 'casquinha', 'napolitano'], startSugar: 200, sky: true,
    tutorial: 'weds5', newAnts: [], spatula: true, power: 'sol', coins: 620,
    objective: { id: 'weddings3', text: 'Faça 3 casamentos nesta fase' },
    steps: [
      { name: 'Bater', delay: 28, spawns: [S(0, 'patinadora', undefined, 3), S(8, 'ieti'), S(14, 'pulga', undefined, 3), S(20, 'correicao', undefined, 6), S(26, 'soldado', undefined, 2)] },
      { name: 'Gelar', delay: 6, spawns: [S(0, 'ieti', undefined, 2), S(4, 'pulga', undefined, 4), S(10, 'patinadora', undefined, 3), S(14, 'vespa', undefined, 2), S(18, 'besouro', undefined, 2), S(22, 'mineira'), S(26, 'sombra', undefined, 3), S(30, 'patinadora', undefined, 3)] },
      { name: 'Rechear', delay: 6, spawns: [S(0, 'soldado', undefined, 3), S(4, 'correicao', undefined, 6), S(8, 'ieti', undefined, 2), S(12, 'pulga', undefined, 4), S(16, 'patinadora', undefined, 3), S(20, 'mineira'), S(24, 'sauva', undefined, 3), S(28, 'aranhinha', undefined, 2)] },
      { name: 'Cobertura', delay: 8, final: true, spawns: [S(0, 'ieti', 1), S(0, 'ieti', 3), S(4, 'patinadora', undefined, 4), S(8, 'pulga', undefined, 4), S(12, 'besouro', undefined, 2), S(16, 'soldado', undefined, 3), S(20, 'correicao', undefined, 6), S(24, 'vespa', undefined, 2), S(28, 'mineira'), S(30, 'ieti', 2)] },
    ],
  },
  {
    id: '5-6', world: 5, index: 6, name: 'O Barão Gélido', rows: [0, 1, 2, 3, 4], ice: [1, 3], blizzard: true, cards: ['cupcake', 'algodao', 'paoDeMel', 'brigadeiro', 'beijinho', 'limao', 'pipoqueira', 'jujuba', 'pacoca', 'churros', 'doceDeLeite', 'bombom', 'vela', 'estrela', 'pirulito', 'suspiro', 'chocolateQuente', 'picole', 'casquinha', 'napolitano'], startSugar: 300, sky: true,
    newAnts: ['barao'], boss: 'barao', spatula: true, power: 'sol', coins: 760,
    objective: { id: 'noLoss', max: 20, text: 'Perca no máximo 20 doces (levados, comidos ou derrubados)' },
    steps: [
      { name: 'Bater', delay: 28, spawns: [S(0, 'patinadora', undefined, 3), S(8, 'pulga', undefined, 2), S(14, 'ieti'), S(20, 'correicao', undefined, 5), S(26, 'soldado')] },
      { name: 'Gelar', delay: 6, spawns: [S(0, 'patinadora', undefined, 2), S(4, 'pulga', undefined, 2), S(8, 'ieti'), S(14, 'besouro'), S(20, 'mineira'), S(22, 'grilo', undefined, 2)] },
      { name: 'O Barão Gélido', delay: 10, final: true, spawns: [S(0, 'barao', 2), S(16, 'patinadora', undefined, 2), S(30, 'pulga', undefined, 2), S(44, 'correicao', undefined, 5), S(56, 'ieti'), S(70, 'patinadora', undefined, 2)] },
    ],
  },
  {
    id: '6-1', world: 6, index: 1, name: 'Encosta Quentinha', rows: [0, 1, 2, 3, 4], volcano: { every: 18, n: 6 }, grant: ['guardaChuva'], cards: ['cupcake', 'algodao', 'paoDeMel', 'brigadeiro', 'beijinho', 'limao', 'pipoqueira', 'jujuba', 'pacoca', 'churros', 'doceDeLeite', 'bombom', 'vela', 'estrela', 'pirulito', 'suspiro', 'chocolateQuente', 'picole', 'casquinha', 'napolitano', 'guardaChuva'], startSugar: 150, sky: true,
    tutorial: 'volcano', newAnts: ['brasinha'], unlock: 'balaPicante', spatula: true, power: 'sol', coins: 640, cine: 'world6',
    objective: { id: 'blocked5', text: 'Segure 5 bolhas de caramelo com o Guarda-Chuva' },
    steps: [
      { name: 'Aquecer', delay: 26, spawns: [S(0, 'operaria', 2, 3), S(8, 'brasinha'), S(14, 'patinadora', undefined, 2), S(20, 'brasinha', undefined, 2), S(28, 'tampinha', undefined, 2)] },
      { name: 'Derreter', delay: 6, spawns: [S(0, 'brasinha', undefined, 2), S(6, 'soldado', undefined, 2), S(10, 'correicao', undefined, 6), S(14, 'ieti'), S(20, 'brasinha', undefined, 3), S(24, 'vespa', undefined, 2), S(30, 'grilo', undefined, 2)] },
      { name: 'Borbulhar', delay: 6, spawns: [S(0, 'brasinha', 1, 2), S(0, 'brasinha', 3, 2), S(6, 'sauva', undefined, 2), S(10, 'pulga', undefined, 3), S(16, 'mineira'), S(20, 'soldado', undefined, 2), S(24, 'brasinha', undefined, 3), S(30, 'besouro')] },
      { name: 'Caramelizar', delay: 8, final: true, spawns: [S(0, 'brasinha', 0, 3), S(0, 'brasinha', 4, 3), S(6, 'ieti', 2), S(10, 'correicao', undefined, 6), S(14, 'besouro', undefined, 2), S(18, 'mineira'), S(22, 'brasinha', undefined, 3), S(26, 'tampinha', undefined, 3), S(30, 'vespa', undefined, 2)] },
    ],
  },
  {
    id: '6-2', world: 6, index: 2, name: 'Rio de Caramelo', rows: [0, 1, 2, 3, 4], volcano: { every: 15, n: 7 }, cards: ['cupcake', 'algodao', 'paoDeMel', 'brigadeiro', 'beijinho', 'limao', 'pipoqueira', 'jujuba', 'pacoca', 'churros', 'doceDeLeite', 'bombom', 'vela', 'estrela', 'pirulito', 'suspiro', 'chocolateQuente', 'picole', 'casquinha', 'napolitano', 'guardaChuva', 'balaPicante'], startSugar: 150, sky: true,
    tutorial: 'balaPicante', newAnts: ['tatu'], unlock: 'peDeMoleque', spatula: true, power: 'sol', coins: 660,
    objective: { id: 'fire25', text: 'Acerte 25 formigas com as explosões da Bala Picante' },
    steps: [
      { name: 'Aquecer', delay: 26, spawns: [S(0, 'brasinha', undefined, 2), S(8, 'tatu', 2), S(16, 'operaria', undefined, 3), S(22, 'tatu'), S(30, 'soldado')] },
      { name: 'Derreter', delay: 6, spawns: [S(0, 'tatu', undefined, 2), S(6, 'brasinha', undefined, 3), S(12, 'besouro'), S(16, 'correicao', undefined, 6), S(20, 'tatu'), S(26, 'vespa', undefined, 2), S(30, 'mineira')] },
      { name: 'Borbulhar', delay: 6, spawns: [S(0, 'soldado', undefined, 2), S(4, 'tatu', 1), S(4, 'tatu', 3), S(10, 'brasinha', undefined, 3), S(16, 'sauva', undefined, 2), S(20, 'ieti'), S(24, 'mineira'), S(28, 'brasinha', undefined, 3)] },
      { name: 'Caramelizar', delay: 8, final: true, spawns: [S(0, 'tatu', undefined, 3), S(4, 'brasinha', 0, 3), S(4, 'brasinha', 4, 3), S(10, 'soldado', undefined, 2), S(14, 'besouro', undefined, 2), S(18, 'correicao', undefined, 6), S(22, 'tatu', undefined, 2), S(26, 'mineira'), S(30, 'ieti')] },
    ],
  },
  {
    id: '6-3', world: 6, index: 3, name: 'Cupinzeiro', rows: [0, 1, 2, 3, 4], volcano: { every: 15, n: 7 }, cards: ['cupcake', 'algodao', 'paoDeMel', 'brigadeiro', 'beijinho', 'limao', 'pipoqueira', 'jujuba', 'pacoca', 'churros', 'doceDeLeite', 'bombom', 'vela', 'estrela', 'pirulito', 'suspiro', 'chocolateQuente', 'picole', 'casquinha', 'napolitano', 'guardaChuva', 'balaPicante', 'peDeMoleque'], startSugar: 225, sky: true,
    tutorial: 'peDeMoleque', newAnts: ['cupim'], unlock: 'quindim', unlockChuva: true, spatula: true, power: 'sol', coins: 680,
    objective: { id: 'pricks15', text: 'Espete 15 formigas no Pé de Moleque' },
    steps: [
      { name: 'Aquecer', delay: 26, spawns: [S(0, 'operaria', undefined, 3), S(8, 'cupim', 2, 2), S(16, 'tatu'), S(22, 'brasinha', undefined, 2), S(30, 'cupim', undefined, 2)] },
      { name: 'Derreter', delay: 6, spawns: [S(0, 'cupim', undefined, 2), S(6, 'brasinha', undefined, 3), S(10, 'tatu', undefined, 2), S(14, 'correicao', undefined, 6), S(20, 'soldado', undefined, 2), S(24, 'cupim', undefined, 3), S(30, 'vespa', undefined, 2)] },
      { name: 'Borbulhar', delay: 6, spawns: [S(0, 'cupim', 1, 2), S(0, 'cupim', 3, 2), S(6, 'ieti'), S(10, 'besouro'), S(14, 'brasinha', undefined, 3), S(20, 'mineira'), S(22, 'tatu', undefined, 2), S(28, 'aranhinha', undefined, 2)] },
      { name: 'Caramelizar', delay: 8, final: true, spawns: [S(0, 'cupim', 0, 3), S(0, 'cupim', 4, 3), S(4, 'tatu', undefined, 3), S(8, 'brasinha', undefined, 4), S(12, 'soldado', undefined, 2), S(16, 'ieti', 2), S(20, 'correicao', undefined, 6), S(24, 'mineira'), S(28, 'cupim', undefined, 3)] },
    ],
  },
  {
    id: '6-4', world: 6, index: 4, name: 'Chuva de Lava', rows: [0, 1, 2, 3, 4], volcano: { every: 13, n: 7 }, cards: ['cupcake', 'algodao', 'paoDeMel', 'brigadeiro', 'beijinho', 'limao', 'pipoqueira', 'jujuba', 'pacoca', 'churros', 'doceDeLeite', 'bombom', 'vela', 'estrela', 'pirulito', 'suspiro', 'chocolateQuente', 'picole', 'casquinha', 'napolitano', 'guardaChuva', 'balaPicante', 'peDeMoleque', 'quindim'], startSugar: 175, sky: true,
    tutorial: 'quindim', newAnts: [], spatula: true, power: 'chuva', coins: 700,
    objective: { id: 'quindim3', text: 'Deixe 3 bolhas de caramelo caírem num Quindim' },
    steps: [
      { name: 'Aquecer', delay: 26, spawns: [S(0, 'brasinha', undefined, 3), S(8, 'tatu', undefined, 2), S(14, 'cupim', undefined, 2), S(20, 'correicao', undefined, 6), S(26, 'soldado', undefined, 2)] },
      { name: 'Derreter', delay: 6, spawns: [S(0, 'tatu', undefined, 2), S(6, 'cupim', undefined, 3), S(10, 'vespa', undefined, 2), S(14, 'brasinha', undefined, 4), S(20, 'besouro', undefined, 2), S(24, 'mineira'), S(28, 'ieti')] },
      { name: 'Borbulhar', delay: 6, spawns: [S(0, 'soldado', undefined, 3), S(4, 'tatu', undefined, 2), S(8, 'cupim', undefined, 4), S(12, 'brasinha', undefined, 3), S(16, 'correicao', undefined, 6), S(20, 'aranhinha', undefined, 2), S(24, 'mineira'), S(28, 'sauva', undefined, 3)] },
      { name: 'Caramelizar', delay: 8, final: true, spawns: [S(0, 'tatu', 0), S(0, 'tatu', 2), S(0, 'tatu', 4), S(6, 'brasinha', undefined, 4), S(10, 'cupim', undefined, 4), S(14, 'soldado', undefined, 3), S(18, 'besouro', undefined, 2), S(22, 'correicao', undefined, 6), S(26, 'ieti'), S(28, 'vespa', undefined, 3)] },
    ],
  },
  {
    id: '6-5', world: 6, index: 5, name: 'Casamento no Vulcão', rows: [0, 1, 2, 3, 4], volcano: { every: 12, n: 8 }, cards: ['cupcake', 'algodao', 'paoDeMel', 'brigadeiro', 'beijinho', 'limao', 'pipoqueira', 'jujuba', 'pacoca', 'churros', 'doceDeLeite', 'bombom', 'vela', 'estrela', 'pirulito', 'suspiro', 'chocolateQuente', 'picole', 'casquinha', 'napolitano', 'guardaChuva', 'balaPicante', 'peDeMoleque', 'quindim'], startSugar: 200, sky: true,
    tutorial: 'weds6', newAnts: [], spatula: true, power: 'chuva', coins: 720,
    objective: { id: 'weddings3', text: 'Faça 3 casamentos' },
    steps: [
      { name: 'Aquecer', delay: 28, spawns: [S(0, 'brasinha', undefined, 3), S(8, 'ieti'), S(14, 'cupim', undefined, 3), S(20, 'correicao', undefined, 6), S(26, 'tatu', undefined, 2)] },
      { name: 'Derreter', delay: 6, spawns: [S(0, 'tatu', undefined, 2), S(4, 'cupim', undefined, 4), S(10, 'brasinha', undefined, 3), S(14, 'vespa', undefined, 2), S(18, 'besouro', undefined, 2), S(22, 'mineira'), S(26, 'patinadora', undefined, 3), S(30, 'ieti')] },
      { name: 'Borbulhar', delay: 6, spawns: [S(0, 'soldado', undefined, 3), S(4, 'correicao', undefined, 6), S(8, 'tatu', undefined, 3), S(12, 'cupim', undefined, 4), S(16, 'brasinha', undefined, 4), S(20, 'mineira'), S(24, 'sauva', undefined, 3), S(28, 'aranhinha', undefined, 2)] },
      { name: 'Caramelizar', delay: 8, final: true, spawns: [S(0, 'ieti', 1), S(0, 'ieti', 3), S(4, 'tatu', undefined, 3), S(8, 'cupim', undefined, 4), S(12, 'besouro', undefined, 2), S(16, 'brasinha', undefined, 4), S(20, 'correicao', undefined, 6), S(24, 'vespa', undefined, 2), S(28, 'mineira'), S(30, 'tatu', 2, 2)] },
    ],
  },
  {
    id: '6-6', world: 6, index: 6, name: 'O General Escorpião', rows: [0, 1, 2, 3, 4], volcano: { every: 14, n: 7 }, cards: ['cupcake', 'algodao', 'paoDeMel', 'brigadeiro', 'beijinho', 'limao', 'pipoqueira', 'jujuba', 'pacoca', 'churros', 'doceDeLeite', 'bombom', 'vela', 'estrela', 'pirulito', 'suspiro', 'chocolateQuente', 'picole', 'casquinha', 'napolitano', 'guardaChuva', 'balaPicante', 'peDeMoleque', 'quindim'], startSugar: 225, sky: true,
    newAnts: ['escorpiao'], boss: 'escorpiao', spatula: true, power: 'chuva', coins: 820,
    objective: { id: 'noLoss', max: 18, text: 'Perca no máximo 18 doces (levados, comidos ou derrubados)' },
    steps: [
      { name: 'Aquecer', delay: 28, spawns: [S(0, 'brasinha', undefined, 3), S(8, 'tatu', undefined, 2), S(14, 'cupim', undefined, 2), S(20, 'correicao', undefined, 5), S(26, 'soldado')] },
      { name: 'Derreter', delay: 6, spawns: [S(0, 'tatu', undefined, 2), S(4, 'brasinha', undefined, 2), S(8, 'ieti'), S(14, 'besouro'), S(20, 'mineira'), S(22, 'cupim', undefined, 2)] },
      { name: 'O General Escorpião', delay: 10, final: true, spawns: [S(0, 'escorpiao', 2), S(16, 'brasinha', undefined, 2), S(30, 'tatu', undefined, 2), S(44, 'correicao', undefined, 5), S(56, 'cupim', undefined, 2), S(70, 'brasinha', undefined, 2)] },
    ],
  },
  {
    id: '7-1', world: 7, index: 1, name: 'Rua do Biscoito', rows: [0, 1, 2, 3, 4], holes: [[1, 5], [3, 4]], grant: ['wafer'], cards: ['cupcake', 'algodao', 'paoDeMel', 'brigadeiro', 'beijinho', 'limao', 'pipoqueira', 'jujuba', 'pacoca', 'churros', 'doceDeLeite', 'bombom', 'vela', 'estrela', 'pirulito', 'suspiro', 'chocolateQuente', 'picole', 'casquinha', 'napolitano', 'guardaChuva', 'balaPicante', 'peDeMoleque', 'quindim', 'wafer'], startSugar: 150, sky: true,
    tutorial: 'holes', newAnts: ['joaninha'], unlock: 'gengibre', spatula: true, power: 'chuva', coins: 700, cine: 'world7',
    objective: { id: 'sealed3', text: 'Tampe 3 formigas no bueiro com o Wafer' },
    steps: [
      { name: 'Amassar', delay: 26, spawns: [S(0, 'operaria', 2, 3), S(8, 'joaninha'), S(14, 'tatu', undefined, 2), S(20, 'joaninha', undefined, 2), S(28, 'tampinha', undefined, 3)] },
      { name: 'Assar', delay: 6, spawns: [S(0, 'joaninha', undefined, 2), S(6, 'soldado', undefined, 2), S(10, 'correicao', undefined, 6), S(14, 'ieti'), S(20, 'brasinha', undefined, 3), S(24, 'vespa', undefined, 2), S(30, 'joaninha', undefined, 3)] },
      { name: 'Decorar', delay: 6, spawns: [S(0, 'joaninha', 1, 2), S(0, 'joaninha', 3, 2), S(6, 'sauva', undefined, 3), S(10, 'cupim', undefined, 3), S(16, 'mineira'), S(20, 'soldado', undefined, 2), S(24, 'tatu', undefined, 2), S(30, 'besouro')] },
      { name: 'Servir', delay: 8, final: true, spawns: [S(0, 'joaninha', 0, 3), S(0, 'joaninha', 4, 3), S(6, 'ieti', 2), S(10, 'correicao', undefined, 6), S(14, 'besouro', undefined, 2), S(18, 'mineira'), S(22, 'brasinha', undefined, 3), S(26, 'tampinha', undefined, 3), S(30, 'vespa', undefined, 3)] },
    ],
  },
  {
    id: '7-2', world: 7, index: 2, name: 'Praça do Coreto', rows: [0, 1, 2, 3, 4], holes: [[0, 5], [2, 4], [4, 5], [1, 6]], cards: ['cupcake', 'algodao', 'paoDeMel', 'brigadeiro', 'beijinho', 'limao', 'pipoqueira', 'jujuba', 'pacoca', 'churros', 'doceDeLeite', 'bombom', 'vela', 'estrela', 'pirulito', 'suspiro', 'chocolateQuente', 'picole', 'casquinha', 'napolitano', 'guardaChuva', 'balaPicante', 'peDeMoleque', 'quindim', 'wafer', 'gengibre'], startSugar: 125, sky: true,
    tutorial: 'gengibre', newAnts: ['caracol'], unlock: 'biscoitoSorte', spatula: true, power: 'chuva', coins: 720,
    objective: { id: 'discs30', text: 'Acerte 30 vezes com os discos do Gengibre' },
    steps: [
      { name: 'Amassar', delay: 26, spawns: [S(0, 'joaninha', undefined, 2), S(8, 'caracol', 2), S(16, 'operaria', undefined, 3), S(22, 'caracol'), S(30, 'soldado', undefined, 2)] },
      { name: 'Assar', delay: 6, spawns: [S(0, 'caracol', undefined, 2), S(4, 'brasinha', undefined, 3), S(6, 'joaninha', undefined, 3), S(12, 'besouro', undefined, 2), S(16, 'correicao', undefined, 6), S(20, 'caracol'), S(26, 'vespa', undefined, 2), S(30, 'mineira')] },
      { name: 'Decorar', delay: 6, spawns: [S(0, 'soldado', undefined, 2), S(4, 'caracol', 1), S(4, 'caracol', 3), S(10, 'joaninha', undefined, 3), S(16, 'sauva', undefined, 3), S(20, 'ieti'), S(24, 'mineira'), S(28, 'brasinha', undefined, 3)] },
      { name: 'Servir', delay: 8, final: true, spawns: [S(0, 'caracol', undefined, 3), S(4, 'joaninha', 0, 3), S(4, 'joaninha', 4, 3), S(10, 'soldado', undefined, 3), S(14, 'besouro', undefined, 2), S(18, 'correicao', undefined, 6), S(22, 'caracol', undefined, 2), S(26, 'mineira'), S(30, 'ieti')] },
    ],
  },
  {
    id: '7-3', world: 7, index: 3, name: 'Obra na Vila', rows: [0, 1, 2, 3, 4], holes: [[1, 4], [2, 6], [3, 4]], cards: ['cupcake', 'algodao', 'paoDeMel', 'brigadeiro', 'beijinho', 'limao', 'pipoqueira', 'jujuba', 'pacoca', 'churros', 'doceDeLeite', 'bombom', 'vela', 'estrela', 'pirulito', 'suspiro', 'chocolateQuente', 'picole', 'casquinha', 'napolitano', 'guardaChuva', 'balaPicante', 'peDeMoleque', 'quindim', 'wafer', 'gengibre', 'biscoitoSorte'], startSugar: 150, sky: true,
    tutorial: 'biscoitoSorte', newAnts: ['pedreira'], unlock: 'macaron', unlockTrem: true, spatula: true, power: 'chuva', coins: 740,
    objective: { id: 'fortunes6', text: 'Abra 6 Biscoitos da Sorte' },
    steps: [
      { name: 'Amassar', delay: 26, spawns: [S(0, 'operaria', undefined, 3), S(8, 'pedreira', 2), S(16, 'caracol'), S(22, 'joaninha', undefined, 2), S(30, 'pedreira', undefined, 2)] },
      { name: 'Assar', delay: 6, spawns: [S(0, 'pedreira', undefined, 2), S(4, 'tatu', undefined, 2), S(6, 'joaninha', undefined, 3), S(10, 'caracol', undefined, 2), S(14, 'correicao', undefined, 6), S(20, 'soldado', undefined, 2), S(24, 'pedreira', undefined, 2), S(30, 'vespa', undefined, 2)] },
      { name: 'Decorar', delay: 6, spawns: [S(0, 'pedreira', 1, 2), S(0, 'pedreira', 3, 2), S(6, 'ieti'), S(10, 'besouro'), S(14, 'joaninha', undefined, 3), S(20, 'mineira'), S(22, 'caracol', undefined, 2), S(28, 'cupim', undefined, 2)] },
      { name: 'Servir', delay: 8, final: true, spawns: [S(0, 'pedreira', 0, 2), S(0, 'pedreira', 4, 2), S(4, 'caracol', undefined, 3), S(8, 'joaninha', undefined, 4), S(12, 'soldado', undefined, 2), S(16, 'ieti', 2), S(20, 'correicao', undefined, 6), S(24, 'mineira'), S(28, 'pedreira', undefined, 2), S(30, 'soldado', undefined, 3)] },
    ],
  },
  {
    id: '7-4', world: 7, index: 4, name: 'Feira de Domingo', rows: [0, 1, 2, 3, 4], holes: [[0, 4], [1, 6], [3, 6], [4, 4]], cards: ['cupcake', 'algodao', 'paoDeMel', 'brigadeiro', 'beijinho', 'limao', 'pipoqueira', 'jujuba', 'pacoca', 'churros', 'doceDeLeite', 'bombom', 'vela', 'estrela', 'pirulito', 'suspiro', 'chocolateQuente', 'picole', 'casquinha', 'napolitano', 'guardaChuva', 'balaPicante', 'peDeMoleque', 'quindim', 'wafer', 'gengibre', 'biscoitoSorte', 'macaron'], startSugar: 175, sky: true,
    tutorial: 'macaron', newAnts: [], spatula: true, power: 'trem', coins: 760,
    objective: { id: 'chomps10', text: 'Dê 10 mordidas de Macaron' },
    steps: [
      { name: 'Amassar', delay: 26, spawns: [S(0, 'joaninha', undefined, 3), S(8, 'caracol', undefined, 2), S(14, 'pedreira', undefined, 2), S(20, 'correicao', undefined, 6), S(26, 'soldado', undefined, 2)] },
      { name: 'Assar', delay: 6, spawns: [S(0, 'caracol', undefined, 2), S(6, 'pedreira', undefined, 3), S(10, 'vespa', undefined, 2), S(14, 'joaninha', undefined, 4), S(20, 'besouro', undefined, 2), S(24, 'mineira'), S(28, 'ieti')] },
      { name: 'Decorar', delay: 6, spawns: [S(0, 'soldado', undefined, 3), S(4, 'caracol', undefined, 2), S(8, 'pedreira', undefined, 3), S(12, 'joaninha', undefined, 3), S(16, 'correicao', undefined, 6), S(20, 'aranhinha', undefined, 2), S(24, 'mineira'), S(28, 'cupim', undefined, 3)] },
      { name: 'Servir', delay: 8, final: true, spawns: [S(0, 'caracol', 0), S(0, 'caracol', 2), S(0, 'caracol', 4), S(6, 'joaninha', undefined, 4), S(10, 'pedreira', undefined, 3), S(14, 'soldado', undefined, 3), S(18, 'besouro', undefined, 2), S(22, 'correicao', undefined, 6), S(26, 'ieti'), S(28, 'vespa', undefined, 3)] },
    ],
  },
  {
    id: '7-5', world: 7, index: 5, name: 'Casamento na Vila', rows: [0, 1, 2, 3, 4], holes: [[0, 5], [1, 3], [3, 3], [4, 5]], cards: ['cupcake', 'algodao', 'paoDeMel', 'brigadeiro', 'beijinho', 'limao', 'pipoqueira', 'jujuba', 'pacoca', 'churros', 'doceDeLeite', 'bombom', 'vela', 'estrela', 'pirulito', 'suspiro', 'chocolateQuente', 'picole', 'casquinha', 'napolitano', 'guardaChuva', 'balaPicante', 'peDeMoleque', 'quindim', 'wafer', 'gengibre', 'biscoitoSorte', 'macaron'], startSugar: 200, sky: true,
    tutorial: 'weds7', newAnts: [], spatula: true, power: 'trem', coins: 780,
    objective: { id: 'weddings3', text: 'Faça 3 casamentos' },
    steps: [
      { name: 'Amassar', delay: 28, spawns: [S(0, 'joaninha', undefined, 3), S(8, 'ieti'), S(14, 'pedreira', undefined, 3), S(20, 'correicao', undefined, 6), S(26, 'caracol', undefined, 2)] },
      { name: 'Assar', delay: 6, spawns: [S(0, 'caracol', undefined, 2), S(4, 'pedreira', undefined, 3), S(10, 'joaninha', undefined, 4), S(14, 'vespa', undefined, 2), S(18, 'besouro', undefined, 2), S(22, 'mineira'), S(26, 'tatu', undefined, 3), S(30, 'ieti')] },
      { name: 'Decorar', delay: 6, spawns: [S(0, 'soldado', undefined, 3), S(4, 'correicao', undefined, 6), S(8, 'caracol', undefined, 3), S(12, 'pedreira', undefined, 3), S(16, 'joaninha', undefined, 4), S(20, 'mineira'), S(24, 'sauva', undefined, 3), S(28, 'cupim', undefined, 3)] },
      { name: 'Servir', delay: 8, final: true, spawns: [S(0, 'ieti', 1), S(0, 'ieti', 3), S(4, 'caracol', undefined, 3), S(8, 'pedreira', undefined, 3), S(12, 'besouro', undefined, 2), S(16, 'joaninha', undefined, 4), S(20, 'correicao', undefined, 6), S(24, 'vespa', undefined, 3), S(28, 'mineira'), S(30, 'caracol', 2, 2)] },
    ],
  },
  {
    id: '7-6', world: 7, index: 6, name: 'A Madame Centopeia', rows: [0, 1, 2, 3, 4], holes: [[1, 5], [3, 5]], cards: ['cupcake', 'algodao', 'paoDeMel', 'brigadeiro', 'beijinho', 'limao', 'pipoqueira', 'jujuba', 'pacoca', 'churros', 'doceDeLeite', 'bombom', 'vela', 'estrela', 'pirulito', 'suspiro', 'chocolateQuente', 'picole', 'casquinha', 'napolitano', 'guardaChuva', 'balaPicante', 'peDeMoleque', 'quindim', 'wafer', 'gengibre', 'biscoitoSorte', 'macaron'], startSugar: 225, sky: true,
    newAnts: ['centopeia'], boss: 'centopeia', spatula: true, power: 'trem', coins: 880,
    objective: { id: 'noLoss', max: 30, text: 'Perca no máximo 30 doces (levados, comidos ou derrubados)' },
    steps: [
      { name: 'Amassar', delay: 28, spawns: [S(0, 'joaninha', undefined, 3), S(8, 'caracol', undefined, 2), S(14, 'pedreira', undefined, 2), S(20, 'correicao', undefined, 5), S(26, 'soldado')] },
      { name: 'Assar', delay: 6, spawns: [S(0, 'caracol', undefined, 2), S(4, 'joaninha', undefined, 2), S(8, 'ieti'), S(14, 'besouro'), S(20, 'mineira'), S(22, 'pedreira', undefined, 2)] },
      { name: 'A Madame Centopeia', delay: 10, final: true, spawns: [S(0, 'centopeia', 2), S(16, 'joaninha', undefined, 2), S(30, 'caracol', undefined, 2), S(44, 'correicao', undefined, 5), S(56, 'pedreira', undefined, 2), S(70, 'joaninha', undefined, 2)] },
    ],
  },
  {
    id: '8-1', world: 8, index: 1, name: 'Portão do Formigueiro', rows: [0, 1, 2, 3, 4], tunnels: [[1, 7, 3, 4], [3, 7, 1, 4]], grant: ['olhoSogra'], cards: ['cupcake', 'algodao', 'paoDeMel', 'brigadeiro', 'beijinho', 'limao', 'pipoqueira', 'jujuba', 'pacoca', 'churros', 'doceDeLeite', 'bombom', 'vela', 'estrela', 'pirulito', 'suspiro', 'chocolateQuente', 'picole', 'casquinha', 'napolitano', 'guardaChuva', 'balaPicante', 'peDeMoleque', 'quindim', 'gengibre', 'wafer', 'biscoitoSorte', 'macaron', 'olhoSogra'], startSugar: 225, sky: true,
    tutorial: 'tunnels', newAnts: ['guarda'], unlock: 'camafeu', spatula: true, power: 'trem', coins: 760, cine: 'world8',
    objective: { id: 'glares8', text: 'Paralise 8 formigas com o Olho de Sogra' },
    steps: [
      { name: 'Entrada', delay: 26, spawns: [S(0, 'operaria', 1, 3), S(8, 'guarda'), S(14, 'joaninha', undefined, 2), S(20, 'guarda', undefined, 2), S(28, 'tampinha', undefined, 2)] },
      { name: 'Corredores', delay: 6, spawns: [S(0, 'guarda', undefined, 2), S(6, 'soldado', undefined, 2), S(10, 'correicao', undefined, 4), S(14, 'caracol'), S(20, 'brasinha', undefined, 2), S(24, 'vespa', undefined, 2), S(30, 'guarda', 3, 2)] },
      { name: 'Salão', delay: 6, spawns: [S(0, 'guarda', 1, 2), S(0, 'guarda', 3, 2), S(6, 'sauva', undefined, 2), S(10, 'cupim', undefined, 2), S(16, 'mineira', undefined, 2), S(20, 'soldado', undefined, 2), S(24, 'tatu', undefined, 2), S(30, 'ieti')] },
      { name: 'Trono', delay: 8, final: true, spawns: [S(0, 'guarda', 0, 2), S(0, 'guarda', 4, 2), S(6, 'ieti', 2), S(10, 'correicao', undefined, 4), S(14, 'besouro', undefined, 2), S(18, 'mineira', undefined, 2), S(22, 'pedreira', undefined, 2), S(26, 'joaninha', undefined, 2), S(30, 'vespa', undefined, 2)] },
    ],
  },
  {
    id: '8-2', world: 8, index: 2, name: 'Galerias Escuras', rows: [0, 1, 2, 3, 4], tunnels: [[0, 7, 2, 4], [4, 7, 2, 5], [2, 8, 0, 3]], cards: ['cupcake', 'algodao', 'paoDeMel', 'brigadeiro', 'beijinho', 'limao', 'pipoqueira', 'jujuba', 'pacoca', 'churros', 'doceDeLeite', 'bombom', 'vela', 'estrela', 'pirulito', 'suspiro', 'chocolateQuente', 'picole', 'casquinha', 'napolitano', 'guardaChuva', 'balaPicante', 'peDeMoleque', 'quindim', 'gengibre', 'wafer', 'biscoitoSorte', 'macaron', 'olhoSogra', 'camafeu'], startSugar: 225, sky: true,
    tutorial: 'camafeu', newAnts: ['cavadora'], unlock: 'cajuzinho', spatula: true, power: 'trem', coins: 780,
    objective: { id: 'splits20', text: 'Acerte 20 formigas com os espirros do Camafeu' },
    steps: [
      { name: 'Entrada', delay: 26, spawns: [S(0, 'guarda', undefined, 2), S(8, 'cavadora', 2), S(16, 'operaria', undefined, 3), S(22, 'cavadora', undefined, 2), S(30, 'soldado', undefined, 2)] },
      { name: 'Corredores', delay: 6, spawns: [S(0, 'cavadora', undefined, 2), S(4, 'brasinha', undefined, 2), S(6, 'guarda', undefined, 2), S(12, 'besouro', undefined, 2), S(16, 'correicao', undefined, 4), S(20, 'cavadora', undefined, 2), S(26, 'vespa', undefined, 2), S(30, 'mineira', undefined, 2)] },
      { name: 'Salão', delay: 6, spawns: [S(0, 'soldado', undefined, 2), S(4, 'cavadora', 1, 2), S(4, 'cavadora', 3, 2), S(10, 'guarda', undefined, 2), S(16, 'sauva', undefined, 2), S(20, 'ieti'), S(24, 'mineira', undefined, 2), S(28, 'caracol', undefined, 2)] },
      { name: 'Trono', delay: 8, final: true, spawns: [S(0, 'cavadora', undefined, 2), S(4, 'guarda', 0, 2), S(4, 'guarda', 4, 2), S(10, 'soldado', undefined, 2), S(14, 'besouro', undefined, 2), S(18, 'correicao', undefined, 4), S(22, 'cavadora', undefined, 2), S(26, 'mineira', undefined, 2), S(30, 'ieti')] },
    ],
  },
  {
    id: '8-3', world: 8, index: 3, name: 'Ninho das Aladas', rows: [0, 1, 2, 3, 4], tunnels: [[1, 7, 4, 4], [3, 7, 0, 4], [2, 8, 2, 4]], cards: ['cupcake', 'algodao', 'paoDeMel', 'brigadeiro', 'beijinho', 'limao', 'pipoqueira', 'jujuba', 'pacoca', 'churros', 'doceDeLeite', 'bombom', 'vela', 'estrela', 'pirulito', 'suspiro', 'chocolateQuente', 'picole', 'casquinha', 'napolitano', 'guardaChuva', 'balaPicante', 'peDeMoleque', 'quindim', 'gengibre', 'wafer', 'biscoitoSorte', 'macaron', 'olhoSogra', 'camafeu', 'cajuzinho'], startSugar: 175, sky: true,
    tutorial: 'cajuzinho', newAnts: ['alada'], unlock: 'paoDeLo', unlockArroz: true, spatula: true, power: 'trem', coins: 800,
    objective: { id: 'cajus4', text: 'Tenha 4 Cajuzinhos no tabuleiro' },
    steps: [
      { name: 'Entrada', delay: 26, spawns: [S(0, 'operaria', undefined, 3), S(8, 'alada', 2, 2), S(16, 'guarda', undefined, 2), S(22, 'cavadora', undefined, 2), S(30, 'alada', undefined, 2)] },
      { name: 'Corredores', delay: 6, spawns: [S(0, 'alada', undefined, 2), S(6, 'guarda', undefined, 2), S(10, 'cavadora', undefined, 2), S(14, 'correicao', undefined, 4), S(20, 'soldado', undefined, 2), S(24, 'alada', undefined, 2), S(30, 'vespa', undefined, 2)] },
      { name: 'Salão', delay: 6, spawns: [S(0, 'alada', 1, 2), S(0, 'alada', 3, 2), S(6, 'ieti'), S(10, 'besouro', undefined, 2), S(14, 'guarda', undefined, 2), S(20, 'mineira', undefined, 2), S(22, 'cavadora', undefined, 2), S(28, 'pedreira', undefined, 2)] },
      { name: 'Trono', delay: 8, final: true, spawns: [S(0, 'alada', 0, 2), S(0, 'alada', 4, 2), S(4, 'guarda', undefined, 2), S(8, 'cavadora', undefined, 3), S(12, 'soldado', undefined, 2), S(16, 'ieti', 2), S(20, 'correicao', undefined, 4), S(24, 'mineira', undefined, 2), S(28, 'alada', undefined, 3), S(30, 'soldado', undefined, 2)] },
    ],
  },
  {
    id: '8-4', world: 8, index: 4, name: 'Despensa Real', rows: [0, 1, 2, 3, 4], tunnels: [[0, 7, 3, 3], [4, 7, 1, 3], [1, 8, 4, 5], [3, 8, 0, 5]], cards: ['cupcake', 'algodao', 'paoDeMel', 'brigadeiro', 'beijinho', 'limao', 'pipoqueira', 'jujuba', 'pacoca', 'churros', 'doceDeLeite', 'bombom', 'vela', 'estrela', 'pirulito', 'suspiro', 'chocolateQuente', 'picole', 'casquinha', 'napolitano', 'guardaChuva', 'balaPicante', 'peDeMoleque', 'quindim', 'gengibre', 'wafer', 'biscoitoSorte', 'macaron', 'olhoSogra', 'camafeu', 'cajuzinho', 'paoDeLo'], startSugar: 200, sky: true,
    tutorial: 'paoDeLo', newAnts: [], spatula: true, power: 'arroz', coins: 820,
    objective: { id: 'noTheft', max: 4, text: 'No máximo 4 formigas podem atravessar o tabuleiro até o bolo (as que saem de túnel do lado do bolo não contam)' },
    steps: [
      { name: 'Entrada', delay: 26, spawns: [S(0, 'alada', undefined, 2), S(8, 'guarda', undefined, 2), S(14, 'cavadora', undefined, 2), S(20, 'correicao', undefined, 4), S(26, 'soldado', undefined, 2)] },
      { name: 'Corredores', delay: 6, spawns: [S(0, 'guarda', undefined, 2), S(6, 'cavadora', undefined, 2), S(10, 'vespa', undefined, 2), S(14, 'alada', undefined, 3), S(20, 'besouro', undefined, 2), S(24, 'mineira', undefined, 2), S(28, 'ieti')] },
      { name: 'Salão', delay: 6, spawns: [S(0, 'soldado', undefined, 2), S(4, 'guarda', undefined, 2), S(8, 'cavadora', undefined, 2), S(12, 'alada', undefined, 3), S(16, 'correicao', undefined, 4), S(20, 'caracol', undefined, 2), S(24, 'mineira', undefined, 2), S(28, 'cupim', undefined, 2)] },
      { name: 'Trono', delay: 8, final: true, spawns: [S(0, 'guarda', 0, 2), S(0, 'guarda', 2, 2), S(0, 'guarda', 4, 2), S(6, 'alada', undefined, 3), S(10, 'cavadora', undefined, 3), S(14, 'soldado', undefined, 2), S(18, 'besouro', undefined, 2), S(22, 'correicao', undefined, 4), S(26, 'ieti'), S(28, 'vespa', undefined, 2)] },
    ],
  },
  {
    id: '8-5', world: 8, index: 5, name: 'Salão de Festas', rows: [0, 1, 2, 3, 4], tunnels: [[0, 8, 4, 4], [4, 8, 0, 4], [1, 7, 3, 3], [3, 7, 1, 3]], cards: ['cupcake', 'algodao', 'paoDeMel', 'brigadeiro', 'beijinho', 'limao', 'pipoqueira', 'jujuba', 'pacoca', 'churros', 'doceDeLeite', 'bombom', 'vela', 'estrela', 'pirulito', 'suspiro', 'chocolateQuente', 'picole', 'casquinha', 'napolitano', 'guardaChuva', 'balaPicante', 'peDeMoleque', 'quindim', 'gengibre', 'wafer', 'biscoitoSorte', 'macaron', 'olhoSogra', 'camafeu', 'cajuzinho', 'paoDeLo'], startSugar: 200, sky: true,
    tutorial: 'weds8', newAnts: [], spatula: true, power: 'arroz', coins: 840,
    objective: { id: 'weddings3', text: 'Faça 3 casamentos' },
    steps: [
      { name: 'Entrada', delay: 28, spawns: [S(0, 'alada', undefined, 2), S(8, 'ieti'), S(14, 'guarda', undefined, 2), S(20, 'correicao', undefined, 4), S(26, 'cavadora', undefined, 2)] },
      { name: 'Corredores', delay: 6, spawns: [S(0, 'cavadora', undefined, 2), S(4, 'guarda', undefined, 2), S(10, 'alada', undefined, 3), S(14, 'vespa', undefined, 2), S(18, 'besouro', undefined, 2), S(22, 'mineira', undefined, 2), S(26, 'tatu', undefined, 2), S(30, 'ieti')] },
      { name: 'Salão', delay: 6, spawns: [S(0, 'soldado', undefined, 2), S(4, 'correicao', undefined, 4), S(8, 'guarda', undefined, 2), S(12, 'cavadora', undefined, 2), S(16, 'alada', undefined, 3), S(20, 'mineira', undefined, 2), S(24, 'sauva', undefined, 2), S(28, 'cupim', undefined, 2)] },
      { name: 'Trono', delay: 8, final: true, spawns: [S(0, 'ieti', 1), S(0, 'ieti', 3), S(4, 'guarda', undefined, 2), S(8, 'cavadora', undefined, 2), S(12, 'besouro', undefined, 2), S(16, 'alada', undefined, 3), S(20, 'correicao', undefined, 4), S(24, 'vespa', undefined, 2), S(28, 'mineira', undefined, 2), S(30, 'guarda', 2, 2)] },
    ],
  },
  {
    id: '8-6', world: 8, index: 6, name: 'A Rainha Formiga', rows: [0, 1, 2, 3, 4], tunnels: [[1, 7, 3, 4], [3, 7, 1, 4]], cards: ['cupcake', 'algodao', 'paoDeMel', 'brigadeiro', 'beijinho', 'limao', 'pipoqueira', 'jujuba', 'pacoca', 'churros', 'doceDeLeite', 'bombom', 'vela', 'estrela', 'pirulito', 'suspiro', 'chocolateQuente', 'picole', 'casquinha', 'napolitano', 'guardaChuva', 'balaPicante', 'peDeMoleque', 'quindim', 'gengibre', 'wafer', 'biscoitoSorte', 'macaron', 'olhoSogra', 'camafeu', 'cajuzinho', 'paoDeLo'], startSugar: 250, sky: true,
    newAnts: ['rainha'], boss: 'rainha', spatula: true, power: 'arroz', coins: 1000, outro: 'final',
    objective: { id: 'noLoss', max: 10, text: 'Perca no máximo 10 doces (levados, comidos ou derrubados)' },
    steps: [
      { name: 'Entrada', delay: 28, spawns: [S(0, 'guarda', undefined, 3), S(8, 'alada', undefined, 2), S(14, 'cavadora', undefined, 2), S(20, 'correicao', undefined, 5), S(26, 'soldado', undefined, 2)] },
      { name: 'Corredores', delay: 6, spawns: [S(0, 'cavadora', undefined, 2), S(4, 'guarda', undefined, 2), S(8, 'ieti'), S(14, 'besouro'), S(20, 'mineira'), S(22, 'alada', undefined, 2)] },
      { name: 'A Rainha Formiga', delay: 10, final: true, spawns: [S(0, 'rainha', 2), S(18, 'alada', undefined, 2), S(32, 'cavadora', undefined, 2), S(46, 'correicao', undefined, 5), S(58, 'guarda', undefined, 2), S(72, 'alada', undefined, 2)] },
    ],
  },
  // ═══════════════ Mundo Secreto I · Fábrica de Chiclete (esteiras) ═══════════════
  {
    id: '21-1', world: 21, index: 1, name: 'Linha de Montagem', rows: [0, 1, 2, 3, 4], belts: [1, 3], cards: [...C8, 'confete'], startSugar: 250, sky: true,
    tutorial: 'belts', newAnts: ['robo'], grant: ['confete'], unlock: 'chiclete', spatula: true, power: 'arroz', coins: 1100, cine: 'world21',
    objective: { id: 'noTheft', max: 2, text: 'No máximo 2 formigas podem atravessar o tabuleiro até o bolo (as que saem de túnel do lado do bolo não contam)' },
    steps: [
      { name: 'Ligar as máquinas', delay: 26, spawns: [S(0, 'robo', 1, 2), S(8, 'soldado', undefined, 3), S(14, 'robo', 3, 2), S(20, 'guarda', undefined, 2), S(28, 'joaninha', undefined, 2)] },
      { name: 'Esteira', delay: 6, spawns: [S(0, 'robo', undefined, 3), S(6, 'soldado', undefined, 2), S(10, 'correicao', undefined, 4), S(16, 'cavadora', undefined, 2), S(22, 'robo', undefined, 3), S(28, 'tatu', undefined, 2), S(32, 'ieti')] },
      { name: 'Embalagem', delay: 6, spawns: [S(0, 'robo', 1, 2), S(0, 'robo', 3, 2), S(6, 'alada', undefined, 2), S(12, 'guarda', undefined, 3), S(18, 'besouro', undefined, 2), S(24, 'mineira', undefined, 2), S(30, 'ieti')] },
      { name: 'Expedição', delay: 8, final: true, spawns: [S(0, 'robo', undefined, 4), S(4, 'soldado', undefined, 3), S(10, 'correicao', undefined, 5), S(14, 'caracol', undefined, 2), S(20, 'robo', undefined, 4), S(26, 'vespa', undefined, 2), S(30, 'ieti'), S(34, 'cupim', undefined, 2), S(38, 'guarda', undefined, 3), S(42, 'robo', undefined, 4)] },
    ],
  },
  {
    id: '21-2', world: 21, index: 2, name: 'Sala das Bolhas', rows: [0, 1, 2, 3, 4], belts: [0, 2, 4], cards: [...C8, 'confete', 'chiclete'], startSugar: 250, sky: true,
    tutorial: 'chiclete', newAnts: ['chicleteira'], unlock: 'mariaMole', spatula: true, power: 'arroz', coins: 1120,
    objective: { id: 'bubbles6', text: 'Prenda 6 formigas em bolhas de chiclete' },
    steps: [
      { name: 'Mascar', delay: 26, spawns: [S(0, 'chicleteira', 2), S(8, 'robo', undefined, 3), S(14, 'chicleteira', undefined, 2), S(20, 'soldado', undefined, 2), S(26, 'operaria', undefined, 4)] },
      { name: 'Soprar', delay: 6, spawns: [S(0, 'chicleteira', undefined, 2), S(6, 'guarda', undefined, 3), S(10, 'robo', undefined, 3), S(16, 'besouro', undefined, 2), S(22, 'alada', undefined, 3), S(28, 'chicleteira', undefined, 2)] },
      { name: 'Estourar', delay: 6, spawns: [S(0, 'sauva', undefined, 3), S(4, 'chicleteira', undefined, 3), S(10, 'robo', undefined, 4), S(16, 'mineira', undefined, 2), S(20, 'pedreira', undefined, 2), S(26, 'ieti'), S(32, 'cupim', undefined, 2)] },
      { name: 'Grudar', delay: 8, final: true, spawns: [S(0, 'chicleteira', undefined, 4), S(4, 'robo', undefined, 4), S(10, 'correicao', undefined, 6), S(14, 'soldado', undefined, 3), S(20, 'cavadora', undefined, 3), S(26, 'tatu', undefined, 2), S(30, 'ieti'), S(34, 'vespa', undefined, 3)] },
    ],
  },
  {
    id: '21-3', world: 21, index: 3, name: 'O Depósito', rows: [0, 1, 2, 3, 4], belts: [1, 2, 3], cards: [...C8, 'confete', 'chiclete', 'mariaMole'], startSugar: 250, sky: true,
    tutorial: 'mariaMole', newAnts: ['empilhadeira'], unlock: 'pudim', spatula: true, power: 'arroz', coins: 1140,
    objective: { id: 'boings8', text: 'A Maria-Mole tem que dar 8 BOINGs' },
    steps: [
      { name: 'Caixas', delay: 26, spawns: [S(0, 'empilhadeira', 2), S(8, 'robo', undefined, 3), S(14, 'chicleteira', undefined, 2), S(20, 'empilhadeira', undefined, 2), S(28, 'operaria', undefined, 4)] },
      { name: 'Prateleiras', delay: 6, spawns: [S(0, 'empilhadeira', undefined, 2), S(6, 'guarda', undefined, 3), S(10, 'robo', undefined, 4), S(16, 'chicleteira', undefined, 2), S(22, 'besouro', undefined, 2), S(28, 'ieti')] },
      { name: 'Empilhar', delay: 6, spawns: [S(0, 'empilhadeira', 1, 2), S(0, 'empilhadeira', 3, 2), S(6, 'alada', undefined, 3), S(12, 'soldado', undefined, 3), S(18, 'caracol', undefined, 2), S(24, 'robo', undefined, 4), S(30, 'cupim', undefined, 2)] },
      { name: 'Carregar', delay: 8, final: true, spawns: [S(0, 'empilhadeira', undefined, 3), S(4, 'chicleteira', undefined, 3), S(10, 'robo', undefined, 5), S(14, 'correicao', undefined, 6), S(20, 'mineira', undefined, 3), S(26, 'ieti', undefined, 2), S(32, 'empilhadeira', undefined, 2)] },
    ],
  },
  {
    id: '21-4', world: 21, index: 4, name: 'Caldeirão de Goma', rows: [0, 1, 2, 3, 4], belts: [0, 1, 3, 4], cards: [...C8, 'confete', 'chiclete', 'mariaMole', 'pudim'], startSugar: 250, sky: true,
    tutorial: 'pudim', newAnts: [], spatula: true, power: 'arroz', coins: 1160,
    objective: { id: 'pudins30', text: 'Acerte 30 formigas com o Pudim' },
    steps: [
      { name: 'Aquecer', delay: 26, spawns: [S(0, 'guarda', undefined, 3), S(8, 'robo', undefined, 3), S(14, 'chicleteira', undefined, 2), S(20, 'empilhadeira', undefined, 2), S(26, 'alada', undefined, 2)] },
      { name: 'Misturar', delay: 6, spawns: [S(0, 'robo', undefined, 4), S(6, 'pedreira', undefined, 2), S(10, 'guarda', undefined, 3), S(16, 'chicleteira', undefined, 3), S(22, 'tatu', undefined, 2), S(28, 'ieti')] },
      { name: 'Ferver', delay: 6, spawns: [S(0, 'empilhadeira', undefined, 3), S(4, 'correicao', undefined, 6), S(10, 'soldado', undefined, 3), S(16, 'robo', undefined, 4), S(22, 'besouro', undefined, 2), S(28, 'cupim', undefined, 2), S(32, 'vespa', undefined, 3)] },
      { name: 'Moldar', delay: 8, final: true, spawns: [S(0, 'guarda', undefined, 4), S(4, 'chicleteira', undefined, 3), S(10, 'robo', undefined, 5), S(14, 'empilhadeira', undefined, 3), S(20, 'cavadora', undefined, 3), S(26, 'ieti', undefined, 2), S(32, 'alada', undefined, 3)] },
    ],
  },
  {
    id: '21-5', world: 21, index: 5, name: 'Esteira Expressa', rows: [0, 1, 2, 3, 4], belts: [0, 1, 2, 3, 4], beltEvery: 6.5, cards: [...C8, 'confete', 'chiclete', 'mariaMole', 'pudim'], startSugar: 275, sky: true,
    tutorial: 'belts5', newAnts: [], spatula: true, power: 'arroz', coins: 1180,
    objective: { id: 'weddings3', text: 'Faça 3 casamentos' },
    steps: [
      { name: 'Turno da manhã', delay: 28, spawns: [S(0, 'robo', undefined, 4), S(8, 'chicleteira', undefined, 2), S(14, 'empilhadeira', undefined, 2), S(20, 'correicao', undefined, 5), S(26, 'alada', undefined, 2)] },
      { name: 'Turno da tarde', delay: 6, spawns: [S(0, 'robo', undefined, 4), S(6, 'guarda', undefined, 3), S(10, 'empilhadeira', undefined, 2), S(16, 'soldado', undefined, 3), S(22, 'chicleteira', undefined, 3), S(28, 'ieti'), S(32, 'mineira', undefined, 2)] },
      { name: 'Hora extra', delay: 6, spawns: [S(0, 'sauva', undefined, 3), S(4, 'robo', undefined, 5), S(10, 'besouro', undefined, 2), S(16, 'empilhadeira', undefined, 3), S(22, 'tatu', undefined, 2), S(26, 'vespa', undefined, 3), S(32, 'cupim', undefined, 2)] },
      { name: 'Fechar a fábrica', delay: 8, final: true, spawns: [S(0, 'robo', undefined, 5), S(4, 'chicleteira', undefined, 4), S(10, 'guarda', undefined, 4), S(14, 'empilhadeira', undefined, 3), S(20, 'correicao', undefined, 6), S(26, 'ieti', undefined, 2), S(32, 'alada', undefined, 3)] },
    ],
  },
  {
    id: '21-6', world: 21, index: 6, name: 'Doutor Gafanhoto', rows: [0, 1, 2, 3, 4], belts: [0, 2, 4], cards: [...C8, 'confete', 'chiclete', 'mariaMole', 'pudim'], startSugar: 275, sky: true,
    newAnts: ['gafanhoto'], boss: 'gafanhoto', spatula: true, power: 'arroz', coins: 1300,
    objective: { id: 'noTheft', text: 'Não deixe nenhuma formiga chegar no bolo' },
    steps: [
      { name: 'Portaria', delay: 28, spawns: [S(0, 'robo', undefined, 4), S(8, 'chicleteira', undefined, 2), S(14, 'empilhadeira', undefined, 2), S(20, 'guarda', undefined, 3), S(26, 'alada', undefined, 2)] },
      { name: 'Laboratório', delay: 6, spawns: [S(0, 'empilhadeira', undefined, 2), S(4, 'robo', undefined, 4), S(8, 'ieti'), S(14, 'besouro', undefined, 2), S(20, 'chicleteira', undefined, 2), S(24, 'correicao', undefined, 5)] },
      { name: 'Doutor Gafanhoto', delay: 10, final: true, spawns: [S(0, 'gafanhoto', 2), S(16, 'robo', undefined, 3), S(30, 'chicleteira', undefined, 2), S(44, 'empilhadeira', undefined, 2), S(56, 'robo', undefined, 4), S(70, 'alada', undefined, 2)] },
    ],
  },
  // ═══════════════ Mundo Secreto II · Caverna de Rapadura (desmoronamentos) ═══════════════
  {
    id: '51-1', world: 51, index: 1, name: 'Boca da Caverna', rows: [0, 1, 2, 3, 4], cave: { every: 14, n: 2 }, cards: [...C21, 'balaDeCoco'], startSugar: 325, sky: true,
    tutorial: 'cave', newAnts: ['minhoca'], grant: ['balaDeCoco'], unlock: 'rapadura', spatula: true, power: 'arroz', coins: 1350, cine: 'world51',
    objective: { id: 'noTheft', max: 3, text: 'No máximo 3 formigas podem chegar no bolo' },
    steps: [
      { name: 'Lanterna acesa', delay: 26, spawns: [S(0, 'minhoca', 2, 2), S(8, 'robo', undefined, 3), S(14, 'minhoca', undefined, 2), S(20, 'guarda', undefined, 3), S(28, 'soldado', undefined, 2)] },
      { name: 'Galeria', delay: 6, spawns: [S(0, 'minhoca', undefined, 3), S(6, 'chicleteira', undefined, 2), S(10, 'correicao', undefined, 5), S(16, 'empilhadeira', undefined, 2), S(22, 'minhoca', undefined, 3), S(28, 'tatu', undefined, 2), S(32, 'ieti')] },
      { name: 'Veio de açúcar', delay: 6, spawns: [S(0, 'minhoca', 1, 2), S(0, 'minhoca', 3, 2), S(6, 'alada', undefined, 3), S(12, 'guarda', undefined, 3), S(18, 'besouro', undefined, 2), S(24, 'robo', undefined, 4), S(30, 'ieti')] },
      { name: 'Fundo do poço', delay: 8, final: true, spawns: [S(0, 'minhoca', undefined, 4), S(4, 'soldado', undefined, 3), S(10, 'correicao', undefined, 6), S(14, 'empilhadeira', undefined, 2), S(20, 'robo', undefined, 4), S(26, 'vespa', undefined, 3), S(30, 'ieti'), S(36, 'cupim', undefined, 2), S(40, 'minhoca', undefined, 3)] },
    ],
  },
  {
    id: '51-2', world: 51, index: 2, name: 'Ninho dos Morcegos', rows: [0, 1, 2, 3, 4], cave: { every: 14, n: 2 }, cards: [...C21, 'balaDeCoco', 'rapadura'], startSugar: 250, sky: true,
    tutorial: 'rapadura', newAnts: ['morcego'], unlock: 'pamonha', spatula: true, power: 'arroz', coins: 1370,
    objective: { id: 'shields5', text: 'A Rapadura tem que segurar 5 desmoronamentos' },
    steps: [
      { name: 'Asas no escuro', delay: 26, spawns: [S(0, 'morcego', 2, 2), S(8, 'minhoca', undefined, 3), S(14, 'morcego', undefined, 2), S(20, 'soldado', undefined, 2), S(26, 'guarda', undefined, 3)] },
      { name: 'Eco', delay: 6, spawns: [S(0, 'morcego', undefined, 3), S(6, 'robo', undefined, 3), S(10, 'minhoca', undefined, 3), S(16, 'besouro', undefined, 2), S(22, 'alada', undefined, 3), S(28, 'morcego', undefined, 2)] },
      { name: 'Revoada', delay: 6, spawns: [S(0, 'sauva', undefined, 3), S(4, 'morcego', undefined, 3), S(10, 'empilhadeira', undefined, 2), S(16, 'mineira', undefined, 2), S(20, 'chicleteira', undefined, 2), S(26, 'ieti'), S(32, 'cupim', undefined, 2)] },
      { name: 'Teto baixo', delay: 8, final: true, spawns: [S(0, 'morcego', undefined, 4), S(4, 'minhoca', undefined, 4), S(10, 'correicao', undefined, 6), S(14, 'soldado', undefined, 3), S(20, 'robo', undefined, 4), S(26, 'tatu', undefined, 2), S(30, 'ieti'), S(34, 'vespa', undefined, 3)] },
    ],
  },
  {
    id: '51-3', world: 51, index: 3, name: 'Trilho da Mina', rows: [0, 1, 2, 3, 4], cave: { every: 12, n: 3 }, cards: [...C21, 'balaDeCoco', 'rapadura', 'pamonha'], startSugar: 250, sky: true,
    tutorial: 'pamonha', newAnts: ['rinoceronte'], unlock: 'quebraQueixo', spatula: true, power: 'arroz', coins: 1390,
    objective: { id: 'pamonhas3', text: 'Tenha 3 Pamonhas no tabuleiro' },
    steps: [
      { name: 'Vagonetes', delay: 26, spawns: [S(0, 'rinoceronte', 2), S(8, 'minhoca', undefined, 3), S(14, 'morcego', undefined, 2), S(20, 'rinoceronte', undefined, 2), S(28, 'operaria', undefined, 4)] },
      { name: 'Trilhos', delay: 6, spawns: [S(0, 'rinoceronte', undefined, 2), S(6, 'guarda', undefined, 3), S(10, 'minhoca', undefined, 4), S(16, 'morcego', undefined, 2), S(22, 'empilhadeira', undefined, 2), S(28, 'ieti')] },
      { name: 'Picareta', delay: 6, spawns: [S(0, 'rinoceronte', 1, 2), S(0, 'rinoceronte', 3, 2), S(6, 'alada', undefined, 3), S(12, 'soldado', undefined, 3), S(18, 'caracol', undefined, 2), S(24, 'robo', undefined, 4), S(30, 'cupim', undefined, 2)] },
      { name: 'Vagão cheio', delay: 8, final: true, spawns: [S(0, 'rinoceronte', undefined, 3), S(4, 'morcego', undefined, 3), S(10, 'minhoca', undefined, 5), S(14, 'correicao', undefined, 6), S(20, 'chicleteira', undefined, 3), S(26, 'ieti', undefined, 2), S(32, 'rinoceronte', undefined, 2)] },
    ],
  },
  {
    id: '51-4', world: 51, index: 4, name: 'Lago Subterrâneo', rows: [0, 1, 2, 3, 4], cave: { every: 11, n: 4 }, cards: [...C21, 'balaDeCoco', 'rapadura', 'pamonha', 'quebraQueixo'], startSugar: 250, sky: true,
    tutorial: 'quebraQueixo', newAnts: [], spatula: true, power: 'arroz', coins: 1410,
    objective: { id: 'jaws10', text: 'O Quebra-Queixo tem que quebrar 10 queixos' },
    steps: [
      { name: 'Margem', delay: 26, spawns: [S(0, 'guarda', undefined, 3), S(8, 'minhoca', undefined, 3), S(14, 'morcego', undefined, 2), S(20, 'rinoceronte', undefined, 2), S(26, 'alada', undefined, 2)] },
      { name: 'Ponte de pedra', delay: 6, spawns: [S(0, 'robo', undefined, 4), S(6, 'pedreira', undefined, 2), S(10, 'rinoceronte', undefined, 2), S(16, 'morcego', undefined, 3), S(22, 'tatu', undefined, 2), S(28, 'ieti')] },
      { name: 'Estalactites', delay: 6, spawns: [S(0, 'empilhadeira', undefined, 3), S(4, 'correicao', undefined, 6), S(10, 'minhoca', undefined, 4), S(16, 'robo', undefined, 4), S(22, 'besouro', undefined, 2), S(28, 'cupim', undefined, 2), S(32, 'vespa', undefined, 3)] },
      { name: 'Água escura', delay: 8, final: true, spawns: [S(0, 'guarda', undefined, 4), S(4, 'morcego', undefined, 4), S(10, 'rinoceronte', undefined, 3), S(14, 'minhoca', undefined, 4), S(20, 'cavadora', undefined, 3), S(26, 'ieti', undefined, 2), S(32, 'alada', undefined, 3)] },
    ],
  },
  {
    id: '51-5', world: 51, index: 5, name: 'Salão de Cristais', rows: [0, 1, 2, 3, 4], cave: { every: 9, n: 4 }, cards: [...C21, 'balaDeCoco', 'rapadura', 'pamonha', 'quebraQueixo'], startSugar: 275, sky: true,
    tutorial: 'cave5', newAnts: [], spatula: true, power: 'arroz', coins: 1430,
    objective: { id: 'weddings3', text: 'Faça 3 casamentos' },
    steps: [
      { name: 'Brilho', delay: 28, spawns: [S(0, 'minhoca', undefined, 4), S(8, 'morcego', undefined, 2), S(14, 'rinoceronte', undefined, 2), S(20, 'correicao', undefined, 5), S(26, 'alada', undefined, 2)] },
      { name: 'Reflexo', delay: 6, spawns: [S(0, 'robo', undefined, 4), S(6, 'guarda', undefined, 3), S(10, 'rinoceronte', undefined, 2), S(16, 'soldado', undefined, 3), S(22, 'morcego', undefined, 3), S(28, 'ieti'), S(32, 'mineira', undefined, 2)] },
      { name: 'Facetas', delay: 6, spawns: [S(0, 'sauva', undefined, 3), S(4, 'minhoca', undefined, 5), S(10, 'besouro', undefined, 2), S(16, 'empilhadeira', undefined, 3), S(22, 'tatu', undefined, 2), S(26, 'vespa', undefined, 3), S(32, 'cupim', undefined, 2)] },
      { name: 'O coração da pedra', delay: 8, final: true, spawns: [S(0, 'rinoceronte', undefined, 3), S(4, 'morcego', undefined, 4), S(10, 'guarda', undefined, 4), S(14, 'minhoca', undefined, 4), S(20, 'correicao', undefined, 6), S(26, 'ieti', undefined, 2), S(32, 'alada', undefined, 3)] },
    ],
  },
  {
    id: '51-6', world: 51, index: 6, name: 'Dona Toupeira', rows: [0, 1, 2, 3, 4], cave: { every: 14, n: 3 }, cards: [...C21, 'balaDeCoco', 'rapadura', 'pamonha', 'quebraQueixo'], startSugar: 275, sky: true,
    newAnts: ['toupeira'], boss: 'toupeira', spatula: true, power: 'arroz', coins: 1550,
    objective: { id: 'noTheft', max: 15, text: 'No máximo 15 formigas podem chegar no bolo' },
    steps: [
      { name: 'Túnel', delay: 28, spawns: [S(0, 'minhoca', undefined, 4), S(8, 'morcego', undefined, 2), S(14, 'rinoceronte', undefined, 2), S(20, 'guarda', undefined, 3), S(26, 'alada', undefined, 2)] },
      { name: 'Toca', delay: 6, spawns: [S(0, 'rinoceronte', undefined, 2), S(4, 'robo', undefined, 4), S(8, 'ieti'), S(14, 'morcego', undefined, 3), S(20, 'chicleteira', undefined, 2), S(24, 'correicao', undefined, 5)] },
      { name: 'Dona Toupeira', delay: 10, final: true, spawns: [S(0, 'toupeira', 2), S(16, 'minhoca', undefined, 3), S(30, 'morcego', undefined, 2), S(44, 'rinoceronte', undefined, 2), S(56, 'minhoca', undefined, 4), S(70, 'alada', undefined, 2)] },
    ],
  },
  // ═══════════════ Mundo Secreto III · O Banquete Proibido (mesa giratória) ═══════════════
  {
    id: '81-1', world: 81, index: 1, name: 'A Mesa Posta', rows: [0, 1, 2, 3, 4], spin: { every: 20 }, cards: [...C51, 'trufa'], startSugar: 275, sky: true,
    tutorial: 'spin', newAnts: ['garcom'], grant: ['trufa'], unlock: 'manjar', spatula: true, power: 'arroz', coins: 1600, cine: 'world81',
    objective: { id: 'noTheft', max: 4, text: 'No máximo 4 formigas podem chegar no bolo' },
    steps: [
      { name: 'Entrada', delay: 26, spawns: [S(0, 'garcom', 2, 2), S(8, 'robo', undefined, 3), S(14, 'garcom', undefined, 2), S(20, 'minhoca', undefined, 3), S(28, 'guarda', undefined, 3)] },
      { name: 'Primeiro prato', delay: 6, spawns: [S(0, 'garcom', undefined, 3), S(6, 'rinoceronte', undefined, 2), S(10, 'correicao', undefined, 4), S(16, 'chicleteira', undefined, 2), S(22, 'garcom', undefined, 2), S(28, 'morcego', undefined, 2), S(32, 'ieti')] },
      { name: 'Prato principal', delay: 6, spawns: [S(0, 'garcom', 1, 2), S(0, 'garcom', 3, 2), S(6, 'alada', undefined, 3), S(12, 'empilhadeira', undefined, 2), S(18, 'besouro', undefined, 2), S(24, 'robo', undefined, 3), S(30, 'ieti')] },
      { name: 'Sobremesa', delay: 8, final: true, spawns: [S(0, 'garcom', undefined, 4), S(4, 'soldado', undefined, 3), S(10, 'correicao', undefined, 6), S(14, 'rinoceronte', undefined, 2), S(20, 'robo', undefined, 4), S(26, 'morcego', undefined, 3), S(30, 'ieti'), S(36, 'cupim', undefined, 2)] },
    ],
  },
  {
    id: '81-2', world: 81, index: 2, name: 'Moscas no Doce', rows: [0, 1, 2, 3, 4], spin: { every: 20 }, cards: [...C51, 'trufa', 'manjar'], startSugar: 325, sky: true,
    tutorial: 'manjar', newAnts: ['mosca'], unlock: 'sonho', spatula: true, power: 'arroz', coins: 1620,
    objective: { id: 'manjar12', text: 'Deixe 12 formigas lentas com as ondas do Manjar' },
    steps: [
      { name: 'Zum-zum', delay: 26, spawns: [S(0, 'mosca', 2, 1), S(8, 'garcom', undefined, 3), S(14, 'mosca', undefined, 2), S(20, 'soldado', undefined, 3), S(26, 'guarda', undefined, 3)] },
      { name: 'Enxame', delay: 6, spawns: [S(0, 'mosca', undefined, 2), S(6, 'robo', undefined, 3), S(10, 'minhoca', undefined, 2), S(16, 'besouro', undefined, 2), S(22, 'alada', undefined, 3), S(28, 'mosca', undefined, 3)] },
      { name: 'Banquete', delay: 6, spawns: [S(0, 'sauva', undefined, 3), S(4, 'garcom', undefined, 3), S(10, 'empilhadeira', undefined, 2), S(16, 'mosca', undefined, 3), S(20, 'chicleteira', undefined, 2), S(26, 'ieti'), S(32, 'cupim', undefined, 2)] },
      { name: 'Mesa farta', delay: 8, final: true, spawns: [S(0, 'mosca', undefined, 3), S(4, 'garcom', undefined, 4), S(10, 'correicao', undefined, 6), S(14, 'rinoceronte', undefined, 3), S(20, 'robo', undefined, 4), S(26, 'tatu', undefined, 2), S(30, 'ieti', undefined, 2), S(34, 'morcego', undefined, 3)] },
    ],
  },
  {
    id: '81-3', world: 81, index: 3, name: 'A Cozinha', rows: [0, 1, 2, 3, 4], spin: { every: 15 }, cards: [...C51, 'trufa', 'manjar', 'sonho'], startSugar: 275, sky: true,
    tutorial: 'sonho', newAnts: ['barata'], unlock: 'pave', spatula: true, power: 'arroz', coins: 1640,
    objective: { id: 'sonhos3', text: 'Tenha 3 Sonhos no tabuleiro' },
    steps: [
      { name: 'Panelas', delay: 26, spawns: [S(0, 'barata', 2, 2), S(8, 'garcom', undefined, 3), S(14, 'mosca', undefined, 2), S(20, 'barata', undefined, 2), S(28, 'operaria', undefined, 4)] },
      { name: 'Fogão', delay: 6, spawns: [S(0, 'barata', undefined, 3), S(6, 'guarda', undefined, 3), S(10, 'garcom', undefined, 3), S(16, 'mosca', undefined, 2), S(22, 'empilhadeira', undefined, 2), S(28, 'ieti')] },
      { name: 'Forno', delay: 6, spawns: [S(0, 'barata', 1, 2), S(0, 'barata', 3, 2), S(6, 'alada', undefined, 3), S(12, 'soldado', undefined, 3), S(18, 'rinoceronte', undefined, 2), S(24, 'robo', undefined, 4), S(30, 'cupim', undefined, 2)] },
      { name: 'Pia cheia', delay: 8, final: true, spawns: [S(0, 'barata', undefined, 4), S(4, 'mosca', undefined, 3), S(10, 'garcom', undefined, 4), S(14, 'correicao', undefined, 6), S(20, 'chicleteira', undefined, 3), S(26, 'ieti', undefined, 2), S(32, 'minhoca', undefined, 4)] },
    ],
  },
  {
    id: '81-4', world: 81, index: 4, name: 'Salão de Gala', rows: [0, 1, 2, 3, 4], spin: { every: 14 }, cards: [...C51, 'trufa', 'manjar', 'sonho', 'pave'], startSugar: 275, sky: true,
    tutorial: 'pave', newAnts: [], spatula: true, power: 'arroz', coins: 1660,
    objective: { id: 'trufas25', text: 'Acerte 25 tiros de Trufa' },
    steps: [
      { name: 'Valsa', delay: 26, spawns: [S(0, 'guarda', undefined, 3), S(8, 'barata', undefined, 3), S(14, 'mosca', undefined, 2), S(20, 'garcom', undefined, 3), S(26, 'alada', undefined, 2)] },
      { name: 'Brinde', delay: 6, spawns: [S(0, 'robo', undefined, 4), S(6, 'pedreira', undefined, 2), S(10, 'rinoceronte', undefined, 2), S(16, 'mosca', undefined, 3), S(22, 'barata', undefined, 3), S(28, 'ieti')] },
      { name: 'Lustres', delay: 6, spawns: [S(0, 'empilhadeira', undefined, 3), S(4, 'correicao', undefined, 6), S(10, 'garcom', undefined, 4), S(16, 'robo', undefined, 4), S(22, 'besouro', undefined, 2), S(28, 'cupim', undefined, 2), S(32, 'morcego', undefined, 3)] },
      { name: 'Grande baile', delay: 8, final: true, spawns: [S(0, 'guarda', undefined, 4), S(4, 'barata', undefined, 4), S(10, 'rinoceronte', undefined, 3), S(14, 'garcom', undefined, 4), S(20, 'minhoca', undefined, 4), S(26, 'ieti', undefined, 2), S(32, 'mosca', undefined, 4)] },
    ],
  },
  {
    id: '81-5', world: 81, index: 5, name: 'A Mesa Gira', rows: [0, 1, 2, 3, 4], spin: { every: 12 }, cards: [...C51, 'trufa', 'manjar', 'sonho', 'pave'], startSugar: 300, sky: true,
    tutorial: 'spin5', newAnts: [], spatula: true, power: 'arroz', coins: 1700,
    objective: { id: 'weddings3', text: 'Faça 3 casamentos' },
    steps: [
      { name: 'Roda, roda', delay: 28, spawns: [S(0, 'garcom', undefined, 4), S(8, 'mosca', undefined, 3), S(14, 'barata', undefined, 3), S(20, 'correicao', undefined, 6), S(26, 'alada', undefined, 2)] },
      { name: 'Gira, gira', delay: 6, spawns: [S(0, 'robo', undefined, 4), S(6, 'guarda', undefined, 3), S(10, 'rinoceronte', undefined, 2), S(16, 'soldado', undefined, 3), S(22, 'mosca', undefined, 3), S(28, 'ieti'), S(32, 'minhoca', undefined, 3)] },
      { name: 'Ciranda', delay: 6, spawns: [S(0, 'sauva', undefined, 3), S(4, 'garcom', undefined, 5), S(10, 'besouro', undefined, 2), S(16, 'empilhadeira', undefined, 3), S(22, 'barata', undefined, 3), S(26, 'morcego', undefined, 3), S(32, 'cupim', undefined, 2)] },
      { name: 'Tontura', delay: 8, final: true, spawns: [S(0, 'barata', undefined, 4), S(4, 'mosca', undefined, 4), S(10, 'guarda', undefined, 4), S(14, 'garcom', undefined, 4), S(20, 'correicao', undefined, 6), S(26, 'ieti', undefined, 2), S(32, 'alada', undefined, 3)] },
    ],
  },
  {
    id: '81-6', world: 81, index: 6, name: 'O Rei Escaravelho', rows: [0, 1, 2, 3, 4], spin: { every: 18 }, cards: [...C51, 'trufa', 'manjar', 'sonho', 'pave'], startSugar: 350, sky: true,
    newAnts: ['escaravelho'], boss: 'escaravelho', spatula: true, power: 'arroz', coins: 2000,
    objective: { id: 'noTheft', max: 5, text: 'No máximo 5 formigas podem chegar no bolo' },
    steps: [
      { name: 'O convite', delay: 28, spawns: [S(0, 'garcom', undefined, 4), S(8, 'mosca', undefined, 2), S(14, 'barata', undefined, 3), S(20, 'guarda', undefined, 3), S(26, 'alada', undefined, 2)] },
      { name: 'A corte', delay: 6, spawns: [S(0, 'rinoceronte', undefined, 2), S(4, 'robo', undefined, 4), S(8, 'ieti'), S(14, 'mosca', undefined, 3), S(20, 'chicleteira', undefined, 2), S(24, 'correicao', undefined, 5)] },
      { name: 'O Rei Escaravelho', delay: 10, final: true, spawns: [S(0, 'escaravelho', 2), S(16, 'garcom', undefined, 3), S(30, 'mosca', undefined, 3), S(44, 'barata', undefined, 3), S(60, 'garcom', undefined, 2), S(74, 'alada', undefined, 2)] },
    ],
  },
];

/**
 * Bichos resistentes nas últimas ondas: em cada fase (a partir da 2ª de cada mundo, chefões incluídos), as duas últimas ondas
 * ganham um grupinho de um bicho que resiste à pipoca e outro que resiste a tiro reto, escolhidos entre os
 * que o jogador já conheceu. Assim nenhuma fase se vence com um doce só: é preciso misturar.
 */
(function addCounters() {
  const met = new Set<AntKind>();
  const byWorld = new Map<number, Set<AntKind>>();
  let prevW = 0;
  for (const L of LEVELS) {
    if (!byWorld.has(L.world)) { byWorld.set(L.world, new Set()); if (L.world <= 8) prevW = L.world - 1; }
    const here = new Set<AntKind>();
    for (const st of L.steps) for (const sp of st.spawns) here.add(sp.kind);
    if (L.world >= 2 && L.world <= 8 && L.index >= 2 && L.steps.length >= 2) {
      // primeiro os bichos deste mundo; se não houver, os do mundo anterior (sempre já conhecidos)
      // bichos que resistem a alguma coisa: primeiro os deste mundo; se não houver, os do mundo anterior
      const ok = (k: AntKind) => met.has(k) && !ANTS[k].boss && Object.values(ANTS[k].resist ?? {}).some((v) => v! < 0.5);
      const mine = [...byWorld.get(L.world)!, ...here].filter((k, i, a) => a.indexOf(k) === i && ok(k));
      const all = mine.length >= 2 ? mine : [...mine, ...[...(byWorld.get(prevW) ?? [])].filter((k) => ok(k) && !mine.includes(k))];
      const res = (k: AntKind) => (Object.keys(ANTS[k].resist ?? {}) as Via[]).find((v) => ANTS[k].resist![v]! < 0.5);
      const pickPair = (n: number): [AntKind | undefined, AntKind | undefined] => {
        if (!all.length) return [undefined, undefined];
        const a = all[(n * 7 + L.index * 3) % all.length];
        const b = all.find((k, i) => i >= (n * 5 + L.index) % all.length && res(k) !== res(a)) ?? all.find((k) => res(k) !== res(a));
        return [a, b];
      };
      L.steps.slice(-2).forEach((st, i) => {
        const last = Math.max(0, ...st.spawns.map((x) => x.t));
        // no chefão vem mais gente junto: o chefe sozinho não tem graça
        const big = (L.world >= 4 ? 4 : 3) + (L.boss ? 1 : 0);
        const [a, r] = pickPair(i + L.world);
        if (a) st.spawns.push(S(Math.round(last * 0.5 + 4), a, undefined, big));
        if (r) st.spawns.push(S(Math.round(last * 0.75 + 6), r, undefined, r === 'ieti' ? 1 : Math.max(1, big - 1)));
      });
    }
    for (const k of here) { met.add(k); byWorld.get(L.world)!.add(k); }
  }
})();
export const LEVEL_BY_ID = new Map(LEVELS.map((l) => [l.id, l]));

export interface WorldDef { n: number; name: string; board: string; open: boolean; secret?: boolean; color: [string, string] }
export const WORLDS: WorldDef[] = [
  { n: 1, name: 'Confeitaria da Vovó', board: 'Waffle no balcão', open: true, color: ['#ffb8d0', '#c07a34'] },
  { n: 2, name: 'Pomar Cristalizado', board: 'Tábua de frutas', open: true, color: ['#ffd36b', '#e8613a'] },
  { n: 3, name: 'Lago de Chocolate', board: 'Barra de chocolate', open: true, color: ['#c88a5a', '#4a2414'] },
  { n: 4, name: 'Bosque de Algodão-Doce', board: 'Nuvem à noite', open: true, color: ['#c8a8ff', '#4a3a8a'] },
  { n: 5, name: 'Picos de Sorvete', board: 'Degraus de sorvete', open: true, color: ['#a8f0ff', '#4a9ac8'] },
  { n: 6, name: 'Vulcão de Caramelo', board: 'Caramelo quente', open: true, color: ['#ffb84a', '#c8401a'] },
  { n: 7, name: 'Vila dos Biscoitos', board: 'Biscoitos', open: true, color: ['#f0c890', '#a8703a'] },
  { n: 8, name: 'Formigueiro Real', board: 'Túneis', open: true, color: ['#d86a5a', '#5a1a1a'] },
  { n: 21, name: 'Fábrica de Chiclete', board: 'Esteira', open: true, secret: true, color: ['#ff9ad8', '#9a4ad8'] },
  { n: 51, name: 'Caverna de Rapadura', board: 'Desmoronamentos', open: true, secret: true, color: ['#d8a85a', '#6a4a1a'] },
  { n: 81, name: 'O Banquete Proibido', board: 'Mesa giratória', open: true, secret: true, color: ['#ffd36b', '#8a1a4a'] },
];

/** mundos secretos: quantas estrelas pedem e qual fase precisa estar vencida */
export const SECRET: Record<number, { need: number; after: string; num: string }> = {
  21: { need: 60, after: '8-6', num: 'I' },
  51: { need: 90, after: '21-6', num: 'II' },
  81: { need: 120, after: '51-6', num: 'III' },
};
export function secretOpen(levels: Record<string, { stars: number } | undefined>, n: number, total: number): boolean {
  const s = SECRET[n];
  return !s || (total >= s.need && (levels[s.after]?.stars ?? 0) > 0);
}

// ───────────────────────── loja ─────────────────────────
export type ShopId =
  | `tier:${SweetId}`
  | 'auto' | 'sugar1' | 'sugar2' | 'power1' | 'power2' | 'slot7' | 'slot8'
  | 'hat:cupcake' | 'hat:paoDeMel' | 'hat:algodao' | 'hat:brigadeiro';
export interface ShopItem { id: ShopId; tab: 'doces' | 'cozinha' | 'enfeites'; name: string; desc: string; prices: number[]; needs?: SweetId; needsPower?: boolean }
export const TIER_PRICES = [250, 650, 1300];
export const SHOP: ShopItem[] = [
  ...CARD_ORDER.map((id): ShopItem => ({ id: `tier:${id}`, tab: 'doces', name: SWEETS[id].name, desc: '', prices: TIER_PRICES, needs: id })),
  { id: 'auto', tab: 'cozinha', name: 'Pegador de Torrões', desc: 'Os torrões de açúcar voam sozinhos para o pote depois de um instante.', prices: [700] },
  { id: 'sugar1', tab: 'cozinha', name: 'Pote Cheio', desc: 'Começa toda fase com +25 de açúcar.', prices: [450] },
  { id: 'sugar2', tab: 'cozinha', name: 'Pote Transbordando', desc: 'Começa toda fase com mais +25 de açúcar.', prices: [1100] },
  { id: 'slot7', tab: 'cozinha', name: 'Bandeja Maior', desc: 'Leve 7 receitas para cada fase em vez de 6.', prices: [900] },
  { id: 'slot8', tab: 'cozinha', name: 'Bandeja de Festa', desc: 'Leve 8 receitas para cada fase.', prices: [2200] },
  { id: 'power1', tab: 'cozinha', name: 'Poder Turbinado', desc: 'Os poderes (Chuva de Granulado e Tamanduá) carregam 25% mais rápido.', prices: [600], needsPower: true },
  { id: 'power2', tab: 'cozinha', name: 'Poder Caprichado', desc: 'Os poderes ficam mais fortes: a Chuva de Granulado cobre mais área e o Tamanduá lambe com mais força.', prices: [1400], needsPower: true },
  { id: 'hat:cupcake', tab: 'enfeites', name: 'Laço de Fita', desc: 'Um laço rosa para os Cupcakes. Só beleza.', prices: [300], needs: 'cupcake' },
  { id: 'hat:algodao', tab: 'enfeites', name: 'Coroa de Flores', desc: 'Florzinhas no Algodão-Doce. Só beleza.', prices: [300], needs: 'algodao' },
  { id: 'hat:paoDeMel', tab: 'enfeites', name: 'Chapéu de Chef', desc: 'O Pão de Mel vira chef. Só beleza.', prices: [400], needs: 'paoDeMel' },
  { id: 'hat:brigadeiro', tab: 'enfeites', name: 'Gravatinha', desc: 'Uma gravata-borboleta dourada para o Brigadeiro. Só beleza.', prices: [400], needs: 'brigadeiro' },
];

export const COINS = { firstClear: 1, star: 40, replay: 0.3 };
