// One reproducible example covers every stage. Live lessons never use it.
export const stageScramble="D' R2 D2 F D2 B' U2 L F' L' D' U F' R2 L2 B2 D' U' F' B L B2";
export const stageChapters=[
 {id:2,groups:['cross'],title:['2. 黄花与底十字','2. Daisy and yellow cross'],goal:['白心旁找黄花瓣，再让每一瓣回到底层。','Gather yellow petals around white, then lower them.'],rule:['先给黄棱让路，再看它的另一色。侧色对准同色中心，转半圈送到底。已对齐的底棱不用搬上来。','Make room for a yellow edge. Match its side to the centre and turn that face twice. Leave solved bottom edges in place.']},
 {id:3,groups:['corners'],title:['3. 拼完整第一层','3. Complete the first layer'],goal:['找到黄角的另外两色，送到对应的两个中心之间。','Read the two side colours of each yellow corner to find its slot.'],rule:['一面黄还不够。四个侧面的底排也要和各自中心同色。','Check all four side rows against their centres as well as the yellow face.']},
 {id:4,groups:['middle'],title:['4. 拼完整第二层','4. Complete the second layer'],goal:['找不含白、黄的棱。先让侧色对准中心，再判断去左边还是右边。','Find an edge without white or yellow. Match the front colour, then decide left or right.'],rule:['上面找不到，就先取出放错的棱。检查下面两排都和侧面中心一致。','Extract a stuck edge if needed. Both lower rows must match the centres.']},
 {id:5,groups:['topcross'],title:['5. 白色顶十字','5. White cross'],goal:['只看白心旁四个位置。辨认点、拐角、直线和十字。','Read the four edges around white. Look for a dot, L, line or cross.'],rule:['先让白色朝上。侧色留到下一关，前两层仍应完整。','Point white edges upward. Match their sides later and preserve two layers.']},
 {id:6,groups:['topedges','topcorners','twist','auf'],title:['6. 顶棱与顶角','6. Top edges and corners'],goal:['对齐白棱，找对角的位置，再把白色转上来。','Align white edges, place the corners, then orient them.'],rule:['角的位置看三种颜色，朝向看白贴。转角时先做完整组，底下暂乱也不要停。','Read the three colours to place a corner and its white sticker to orient it. Finish the full sequence even if lower layers look mixed.']},
];
