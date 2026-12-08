// Fixed lesson 1.2. The engine also accepts a sequence supplied by a case.

export const basicTurn = {
  id: '1.2',
  title: ['基本转动：R', 'Basic turn: R'],
  subtitle: ['转动是一次可观察的空间置换。', 'Observe how a turn rearranges the cube.'],
  first: 'R',
  formula: ['R', 'U', "R'", "U'"],
  cards: ['R', "R'", 'R2'],
  practice: { start: ['R', 'U', "R'"], target: "U'", example: 'U' },
};
