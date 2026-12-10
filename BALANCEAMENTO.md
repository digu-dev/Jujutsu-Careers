# Balanceamento

Data da rodada: 2026-12-10.

## Escopo respeitado

Foram alterados somente números de `frontend/src/engine/config.ts` e pesos
dos eventos em `frontend/src/content/events`. Nenhuma regra do motor, efeito,
condição ou escolha foi alterada.

## Ajustes aplicados

| Ajuste | Antes | Depois | Motivo |
| --- | ---: | ---: | --- |
| Peso de eventos de combate restantes | 1 | 0.0001 | Reduzir a frequência de eventos de crise letais, especialmente nos sorteios de desafio. |
| Peso de eventos não-combate restantes | 2 | 4 | Aumentar variedade fora de combate e diluir eventos de história. |
| Peso de missões restantes | 2 | 1 | Reduzir a exposição a escolhas com risco de morte. |
| Peso de `C01` | 1 | 0.0001 | Reduzir a frequência do combate inicial letal. |
| Peso de `M01` | 2 | 0.5 | Reduzir uma missão inicial com risco elevado. |
| Peso de `S04` | 1 | 4 | Oferecer uma alternativa social nos sorteios de desafio. |

## Experimentos rejeitados

Foram testados `CHALLENGE_DRAW_INTERVAL = 6`,
`COMBAT_POSTURE_ADVANTAGE = 20`, `TECHNIQUE_NO_ENERGY_PENALTY = 0` e
`COMBAT_ROUND_DAMAGE = 2`. Esses valores foram revertidos porque quebraram
testes unitários existentes que fixam o contrato do motor; portanto, não fazem
parte do balanceamento final.

## Resultado da simulação

`npm run simulate` executou 30.000 carreiras, com 10.000 por perfil.

Com os valores de configuração preservados pelo contrato dos testes, a rodada
final de pesos reduziu as mortes de combate, mas ainda não atingiu a meta de
15%--35% de mortes no primeiro ano:

- agressivo: 74,85% (`death` + `death-in-service`);
- cauteloso: 73,00%;
- social: 78,41%.

`survivor` ficou entre 19,45% e 24,77%; `death-in-service` ficou entre 12,91%
e 24,78%; `legend` ficou entre 2,14% e 2,70%. Os finais `cursed` e `deserter`
ficaram em 0%.

## Metas bloqueadas pelo escopo

- `cursed` exige três traumas e `decisionProfile.dark >= 60`, mas nenhum
  evento do catálogo usado pelo simulador altera o eixo `dark` ou fornece
  traumas suficientes.
- `deserter` exige `flags.deserter === true`, mas nenhum evento usado define
  essa flag.
- Eventos agendados são priorizados isoladamente. Quando `T10`, `H05` ou outro
  evento encadeado é o único agendado, o peso não pode impedir sua seleção;
  por isso o limite de 30% por evento não é garantível apenas com pesos.
- A redução necessária dos pesos de crise para controlar mortes faz a categoria
  crise ficar ausente por mais de três meses em algumas carreiras.

Para atingir 100% das metas será necessário autorizar alterações de conteúdo
ou da lógica de seleção/encadeamento, além dos números de configuração e pesos.
