# Contexto fixo — Jujutsu Career

Projeto: Jujutsu Career, simulador de carreira em texto, inspirado em
Fenômeno e GOAT, no universo de Jujutsu Kaisen. Web, mobile-first.

## Decisões fechadas

Não altere estas decisões sem pedir:

- Stack: TypeScript, React, Vite, Zustand, Tailwind, Framer Motion, i18next,
  Vitest, Testing Library, Playwright e k6. Backend gerenciado (Supabase) só
  para salvar o progresso, sem integração com IA.
- O motor (`/src/engine`) é TypeScript puro, sem importar React.
- Todo conteúdo (eventos, NPCs, técnicas, origens, finais) fica em
  `/src/content` como dados. Adicionar conteúdo nunca exige mexer no motor.
- Todo texto visível usa chaves de tradução (pt e en). Nunca escreva texto
  direto no componente ou no evento.
- Tom sombrio. Unidade de tempo: mês. 5 eventos por mês.
- Permadeath total, sem checkpoint. Carreira morta nunca volta a ficar viva.
- Salvamento: local a cada evento; no banco só em morte ou final, saída do
  jogo, 15 min de inatividade e a cada 3 meses de jogo. O motor nunca importa
  nada de persistência.
- Atributos: Energia Amaldiçoada, Controle, Força Física, Inteligência,
  Carisma. Grau de feiticeiro: 4, 3, 2, 1, Especial.
- Nomes canônicos de Jujutsu Kaisen são permitidos. Nenhuma imagem, arte ou
  trecho de texto do mangá ou do anime.
- Arte: só texto e interface. Visual simples, fundo escuro (`#141414`),
  destaque vermelho (`#C8453B`), fontes Oswald (títulos) e Inter (texto).
- Todo sorteio usa gerador com seed. Todas as constantes de balanceamento ficam
  em `/src/engine/config.ts`.

## Testes obrigatórios

- Para tudo que você criar, entregue testes unitários, de integração,
  funcionais e de carga, nas pastas `/tests/unit`, `/tests/integration`,
  `/tests/e2e` e `/tests/load`. Quando um tipo não se aplica, diga o motivo.
- Cobertura mínima: 90% das linhas no motor, 70% na interface, 100% das
  fórmulas de `config.ts`.
- Testes usam seeds fixas e não dependem de relógio, rede ou ordem.
- Todo bug corrigido ganha um teste que o reproduz.
- O trabalho só está pronto quando `npm run test:all` e `npm run lint` passam.

## Regras de trabalho

- Faça só o que o prompt pede.
- Mantenha funções pequenas e tipadas.
- Explique em 3 linhas o que mudou e quais testes foram criados.
