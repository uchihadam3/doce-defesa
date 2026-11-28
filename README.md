# DOCE DEFESA

**Até que a formiga nos separe.**

*Uma produção Uchihadam Production.*

Doce Defesa é um tower defense em 3D. À meia-noite, numa confeitaria antiga, os doces ganham vida e os
noivinhos do topo de um bolo de casamento, **Cravo e Canela**, se veem pela primeira vez. Aí as formigas
da **Rainha Formigona** invadem, levam a Cereja de Ouro e levam a Canela junto. O Cravo junta os doces e
vai atrás dela.

## Jogar

**Instalar (computador, Android e iPhone):** abra **https://uchihadam3.github.io/doce-defesa/** e escolha
**Instalar** no menu. No Chrome e no Edge aparece o pedido de instalação; no iPhone, pelo Safari, toque em
Compartilhar e depois em *Adicionar à Tela de Início*. Instalado, o jogo abre em tela cheia, funciona sem
internet e **se atualiza sozinho**: cada envio para `main` publica uma versão nova, e o jogo instalado a
baixa na próxima vez que for aberto com internet. O progresso nunca se perde numa atualização.

**Offline, sem instalar nada:** `npm run offline` gera `jogar/DOCE-DEFESA.html`, o jogo inteiro num arquivo só.

**Publicação:** o GitHub Pages precisa estar ligado uma vez (*Settings → Pages → Source: GitHub Actions*).
Depois disso, cada envio para `main` testa, gera e publica o jogo automaticamente.

## Como se joga

- **Formiga não come, carrega.** As formigas se juntam para levantar os seus doces e levar embora.
  Doce pesado precisa de mais formigas (o Pão de Mel precisa de 3). Derrube as carregadoras e o doce
  cai e volta pulando para casa.
- **O bolo em fatias é a sua vida.** Formiga que chega no bolo leva uma fatia, e dá para recuperar antes
  que ela saia da mesa. Acabaram as fatias, acabou a fase.
- **O forno.** Pegue os torrões de açúcar (toque neles), escolha uma receita e toque numa casa do tabuleiro
  (ou arraste a carta até lá). Cada receita volta a assar depois de usada.
- **Casamentos.** Ponha um doce em cima do par dele e eles se casam: Brigadeiro + Beijinho = Casadinho.
- **Receita (ondas).** Cada fase tem passos: Misturar, Untar, Assar, Confeitar. Perdeu? Dá para voltar do
  último passo.
- **Estrelas.** Vencer (1), terminar com o bolo inteiro (2) e cumprir o pedido da encomenda (3).
- **Loja da Dona Cocada.** Moedas compram treino para os doces (Bronze, Prata, Ouro), o Pegador de Torrões,
  açúcar extra e enfeites.

## Mundo 1 · Confeitaria da Vovó

| Fase | Nome | Novidade |
|---|---|---|
| 1-1 | A Primeira Fornada | Uma faixa, o Cupcake e o açúcar |
| 1-2 | Nuvem de Açúcar | Três faixas e o Algodão-Doce |
| 1-3 | Teimoso como Pão de Mel | Cinco faixas, o Pão de Mel e a Formiga Tampinha |
| 1-4 | Rola, Brigadeiro! | O Brigadeiro, a Formiga Mineira e a Chuva de Granulado |
| 1-5 | Sim, Aceito! | O Beijinho e o primeiro casamento |
| 1-6 | O Sargento Colherada | O chefe do mundo |

## Desenvolvimento

```bash
npm install
npm run dev        # http://localhost:5173
npm test           # robôs jogam todas as fases e conferem a dificuldade
npm run build      # dist/index.html (um arquivo só) + sw.js
```

Atalhos: `?skip` pula as aberturas, `?play=1-4` entra direto numa fase, `?map` abre o mapa,
`?cine=intro` mostra a cutscene, `?ui=shop` mostra uma tela, `?audiolab` toca as músicas e os sons.

- `src/sim/` regras da batalha (sem desenho, testáveis)
- `src/data/` doces, bichos, fases e loja
- `src/view/` o 3D: modelos, animações, efeitos, palco
- `src/game/` fluxo do jogo, HUD, batalha e cutscenes
- `src/ui/` telas e menus
- `src/audio/` músicas e sons, sintetizados ao vivo
