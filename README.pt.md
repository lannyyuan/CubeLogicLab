<img src="assets/logo.png" alt="Cube Logic Lab" width="96">

# Cube Logic Lab

**Play. Reason. Discover.** — Brinque. Raciocine. Descubra.

[English](README.md) · [简体中文](README.zh-CN.md) · [繁體中文](README.zh-TW.md) · [日本語](README.ja.md) · [한국어](README.ko.md) · [Français](README.fr.md) · [Deutsch](README.de.md) · [Español](README.es.md) · **Português** · [Italiano](README.it.md) · [Русский](README.ru.md)

Um laboratório interativo para explorar a lógica do cubo e o raciocínio espacial através do jogo. Entenda como diferentes caminhos podem chegar ao mesmo estado resolvido, em vez de apenas seguir movimentos.

[Experimentar online](https://cube-logic-lab.lanny-aistudio.chatgpt.site/) · [CubeLogicLab-v0.6.11.html](CubeLogicLab-v0.6.11.html)

![Cube Logic Lab V0.6.10](assets/lab.png)

## Início rápido

Baixe o arquivo HTML único e abra-o em um navegador Chromium atualizado. As funções de aprendizado e resolução offline testadas não exigem instalação nem internet. A interface está em inglês e chinês simplificado. Para desenvolvimento modular, sirva `dist/` com Python 3.

O idioma inicial é o inglês; a escolha é preservada quando o armazenamento do navegador está disponível.

```sh
python3 -m http.server 8000 --directory dist
```

http://localhost:8000/

## Recursos

Explore as vistas sincronizadas de nove anéis e do cubo 3D; girar a câmera não altera o estado do cubo. Volte a estados anteriores, crie ramificações, reproduza movimentos, compare LBL, CFOP e a busca pelo caminho mais curto com a mesma métrica HTM, e aprenda a partir do estado atual. O exemplo integrado resulta em 124 / 57 / 4 HTM; é um caso verificado, não uma garantia geral. Insira cores manualmente ou revise a reconstrução a partir de duas fotos de cantos opostos, processadas localmente. Importe e exporte casos. Dispositivos GAN compatíveis podem usar Web Bluetooth em beta.

![Capturas: laboratório, guia de teclado, comparação de caminhos, aprendizado.](assets/routes.png)

## Controles

Abra o guia !; cada tecla faz um quarto de volta e o apóstrofo indica o movimento inverso. As setas navegam pelo histórico e pelas ramificações; Page Up / Page Down alternam capítulos quando aplicável; Escape fecha o guia.

| Tecla | Movimento |
|---|---|
| Q / W | F' / F |
| A / S | S' / S |
| Z / X | B / B' |
| E / R | U' / U |
| D / F | E / E' |
| C / V | D / D' |
| T / Y | R' / R |
| G / H | M / M' |
| B / N | L / L' |

![18 keys · 9 layers](assets/keyboard.png)

## Aprendizado

Escolha Learn ou inicie uma lição a partir de um estado experimental compatível. Compare o cubo esperado com o atual, pratique movimentos e siga os pontos de verificação.

![Cube Logic Lab · Learn](assets/learning.png)

## Arquitetura e limites

O modelo e a interface executam no navegador; os solucionadores usam workers. O HTML único contém todos os recursos de execução, incluindo tabelas de poda. O HUD distingue resultados comprovadamente ótimos de estimativas. Não há garantia de otimalidade global para estados arbitrários. A versão modular 0.6.10 passou em 38 suítes de regressão; o pacote offline tem testes Chromium separados. O proprietário verificou o hardware GAN na versão modular; o arquivo único não tem certificação independente de hardware. Web Bluetooth requer navegador, dispositivo e contexto seguro compatíveis. Safari/iOS nativo e o desempenho em dispositivos modestos não são certificados; há uma limitação conhecida de foco do teclado em orientação paisagem.

## Desenvolvimento e compilação

O código modular está em `dist/`. Consulte o guia para dependências fixadas, geração do arquivo único e testes básicos.

[Guia de compilação](docs/BUILD.md)

## Créditos e licenças

Agradecemos aos mantenedores e colaboradores dos seguintes projetos:

- [neichen/cube-solver](https://github.com/neichen/cube-solver) — base do modelo e da vista de nove anéis.
- [cubejs](https://github.com/ldez/cubejs) — solucionador e tabelas de poda.
- [ductm54/rubik_solver](https://github.com/ductm54/rubik_solver) — adaptadores LBL e CFOP.
- [gan-web-bluetooth](https://github.com/afedotov/gan-web-bluetooth) — comunicação com cubos inteligentes.

Os avisos originais de autoria são preservados. As dependências incluídas mantêm suas respectivas licenças; consulte os avisos de terceiros para origem e condições.

[LICENSE](LICENSE) · [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md)
