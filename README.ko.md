<img src="assets/logo.png" alt="Cube Logic Lab" width="96">

# Cube Logic Lab

**Play. Reason. Discover.** — 놀고, 추론하고, 발견하세요.

[English](README.md) · [简体中文](README.zh-CN.md) · [繁體中文](README.zh-TW.md) · [日本語](README.ja.md) · **한국어** · [Français](README.fr.md) · [Deutsch](README.de.md) · [Español](README.es.md) · [Português](README.pt.md) · [Italiano](README.it.md) · [Русский](README.ru.md)

놀이를 통해 큐브 논리와 공간 추론을 탐구하는 대화형 실험실입니다. 단순히 순서를 따라 하는 대신 서로 다른 경로가 같은 완성 상태에 도달하는 이유를 이해하세요.

[온라인 체험](https://cube-logic-lab.lanny-aistudio.chatgpt.site/) · [CubeLogicLab-v0.6.11.html](CubeLogicLab-v0.6.11.html)

![Cube Logic Lab V0.6.10](assets/lab.png)

## 빠른 시작

단일 HTML 파일을 내려받아 최신 Chromium 브라우저에서 여세요. 검증된 오프라인 학습 및 풀이 기능에는 설치나 인터넷 연결이 필요하지 않습니다. UI는 영어와 중국어 간체를 지원합니다. 모듈 개발 시 Python 3으로 `dist/`를 제공하세요.

첫 실행의 기본 언어는 영어이며 브라우저 저장소를 사용할 수 있으면 언어 선택을 유지합니다.

```sh
python3 -m http.server 8000 --directory dist
```

http://localhost:8000/

## 주요 기능

동기화된 9개 고리 뷰와 3D 큐브를 탐색합니다. 시점 회전은 큐브 상태를 바꾸지 않습니다. 이전 상태로 돌아가 분기를 만들고 이동을 재생하며, 같은 HTM 기준으로 LBL, CFOP, 최단 경로 탐색을 비교하고 현재 상태에서 학습합니다. 내장 예제는 124 / 57 / 4 HTM이며, 검증된 한 사례이지 보편적 보장은 아닙니다. 색상을 직접 입력하거나 대각선 모서리 사진 두 장으로 상태를 재구성하고 검토할 수 있습니다. 사진은 로컬에서 처리됩니다. 사례를 가져오고 내보낼 수 있으며 호환 GAN 장치는 베타 Web Bluetooth를 사용할 수 있습니다.

![화면: 실험실, 키보드 안내, 경로 비교, 학습.](assets/routes.png)

## 조작

!로 키보드 안내를 엽니다. 각 키는 90도 회전하며 작은따옴표는 역회전을 뜻합니다. 방향키로 기록과 분기를 이동하고 해당 화면에서 Page Up / Page Down으로 장을 이동합니다. Escape로 안내를 닫습니다.

| 키 | 회전 |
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

## 학습

Learn을 선택하거나 지원되는 실험 상태에서 수업을 시작하세요. 예상 큐브와 현재 큐브를 비교하고 이동을 연습하며 체크포인트를 확인합니다.

![Cube Logic Lab · Learn](assets/learning.png)

## 구조와 제한

모델과 UI는 브라우저에서, 풀이는 Worker에서 실행됩니다. 단일 HTML에 가지치기 테이블을 포함한 모든 실행 자원이 들어 있습니다. HUD는 증명된 최적 결과와 추정치를 구분하며 임의 상태에서 전역 최적해를 보장하지 않습니다. 0.6.10 모듈 버전은 38개 회귀 테스트 스위트를 통과했고 오프라인 패키지는 별도의 Chromium 테스트를 거쳤습니다. GAN 실기기는 소유자가 모듈 버전에서 확인했으며 단일 파일은 독립적인 하드웨어 인증을 받지 않았습니다. Web Bluetooth는 지원되는 브라우저, 장치, 보안 컨텍스트가 필요합니다. 기본 Safari/iOS와 저사양 장치 성능은 미인증이며 가로 화면의 키보드 포커스에 알려진 제한이 있습니다.

## 개발과 빌드

모듈 소스는 `dist/`에 있습니다. 고정된 의존성, 단일 파일 패키징 및 스모크 테스트는 빌드 가이드를 참조하세요.

[빌드 가이드](docs/BUILD.md)

## 감사 및 라이선스

다음 프로젝트의 유지 관리자와 기여자에게 감사드립니다.

- [neichen/cube-solver](https://github.com/neichen/cube-solver) — 큐브 모델과 9개 고리 뷰 기반.
- [cubejs](https://github.com/ldez/cubejs) — 풀이 및 가지치기 테이블.
- [ductm54/rubik_solver](https://github.com/ductm54/rubik_solver) — LBL 및 CFOP 풀이 어댑터.
- [gan-web-bluetooth](https://github.com/afedotov/gan-web-bluetooth) — 스마트 큐브 통신.

원래의 업스트림 저작권 표시를 유지하며 포함된 의존성에는 각각의 라이선스가 적용됩니다. 출처 및 조건은 타사 고지를 참조하세요.

[LICENSE](LICENSE) · [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md)
