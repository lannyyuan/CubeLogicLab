<img src="assets/logo.png" alt="Cube Logic Lab" width="96">

# Cube Logic Lab

**Play. Reason. Discover.** — Jouez. Raisonnez. Découvrez.

[English](README.md) · [简体中文](README.zh-CN.md) · [繁體中文](README.zh-TW.md) · [日本語](README.ja.md) · [한국어](README.ko.md) · **Français** · [Deutsch](README.de.md) · [Español](README.es.md) · [Português](README.pt.md) · [Italiano](README.it.md) · [Русский](README.ru.md)

Un laboratoire interactif pour explorer la logique du cube et le raisonnement spatial par le jeu. Comprenez comment des chemins différents peuvent conduire au même état résolu, au lieu de simplement suivre des mouvements.

[Essayer en ligne](https://cube-logic-lab.lanny-aistudio.chatgpt.site/) · [CubeLogicLab-v0.6.11.html](CubeLogicLab-v0.6.11.html)

![Cube Logic Lab V0.6.10](assets/lab.png)

## Démarrage rapide

Téléchargez le fichier HTML unique et ouvrez-le dans un navigateur Chromium récent. Les fonctions d’apprentissage et de résolution hors ligne testées ne nécessitent ni installation ni connexion. L’interface existe en anglais et en chinois simplifié. Pour le développement modulaire, servez `dist/` avec Python 3.

L’anglais est la langue par défaut au premier lancement ; le choix est conservé si le stockage du navigateur est disponible.

```sh
python3 -m http.server 8000 --directory dist
```

http://localhost:8000/

## Fonctionnalités

Explorez les neuf anneaux synchronisés et le cube 3D ; la rotation du point de vue ne change pas l’état du cube. Revenez à un état, créez des branches, rejouez les mouvements et comparez LBL, CFOP et la recherche du chemin le plus court avec la même métrique HTM. Apprenez à partir de l’état courant. L’exemple intégré donne 124 / 57 / 4 HTM : c’est un cas vérifié, pas une garantie générale. Saisissez les couleurs ou vérifiez une reconstruction à partir de deux photos de coins opposés, traitées localement. Importez et exportez les cas. Les appareils GAN compatibles peuvent utiliser Web Bluetooth en version bêta.

![Captures : laboratoire, guide clavier, comparaison des chemins, apprentissage.](assets/routes.png)

## Commandes

Ouvrez le guide ! ; chaque touche effectue un quart de tour, l’apostrophe indique l’inverse. Les flèches parcourent l’historique et les branches ; Page Up / Page Down changent de chapitre selon le contexte ; Escape ferme le guide.

| Touche | Mouvement |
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

## Apprentissage

Choisissez Learn ou commencez une leçon depuis un état expérimental compatible. Comparez le cube attendu au cube courant, pratiquez les mouvements et suivez les points de contrôle.

![Cube Logic Lab · Learn](assets/learning.png)

## Architecture et limites

Le modèle et l’interface fonctionnent dans le navigateur, les solveurs dans des workers. Le HTML unique contient toutes les ressources d’exécution, y compris les tables d’élagage. Le HUD distingue les résultats dont l’optimalité est prouvée des estimations. L’optimalité globale n’est pas garantie pour toute position. La version modulaire 0.6.10 a passé 38 suites de régression ; le fichier hors ligne dispose de tests Chromium distincts. Le propriétaire a testé le matériel GAN sur la version modulaire ; le fichier unique n’a pas de certification matérielle indépendante. Web Bluetooth requiert un navigateur, un appareil et un contexte sécurisé compatibles. Safari/iOS natif et les performances sur appareils modestes ne sont pas certifiés ; une limitation du focus clavier en paysage est connue.

## Développement et compilation

Les sources modulaires sont dans `dist/`. Le guide décrit les dépendances épinglées, la génération du fichier unique et les tests de base.

[Guide de compilation](docs/BUILD.md)

## Remerciements et licences

Merci aux mainteneurs et contributeurs des projets suivants :

- [neichen/cube-solver](https://github.com/neichen/cube-solver) — base du modèle et de la vue à neuf anneaux.
- [cubejs](https://github.com/ldez/cubejs) — solveur et tables d’élagage.
- [ductm54/rubik_solver](https://github.com/ductm54/rubik_solver) — adaptateurs LBL et CFOP.
- [gan-web-bluetooth](https://github.com/afedotov/gan-web-bluetooth) — communication avec les cubes connectés.

Les mentions d’origine sont conservées. Chaque dépendance intégrée conserve sa licence ; consultez les notices pour la provenance et les conditions.

[LICENSE](LICENSE) · [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md)
