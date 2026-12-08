// Fixed demonstrations use one legal, reproducible scramble, then the existing LBL worker.
// Chapters are bounded to their own stage groups; no duplicate solver or made-up formulas.
export const stageScramble="D R' F2 R U L R U' F2 D F D L2 D' B' F' D L B2 F' L' U' D2 B R' D L2 F' U' L2 R B2 D2 B' L U2 F U' L D2 U";
export const stageChapters=[
 {id:2,groups:['cross'],title:['2. 十字','2. Cross'],goal:['找到白色四条棱，逐块对准相邻中心，建立底层十字。','Find the four white edges and match each adjacent center to build the bottom cross.'],rule:['十字不仅是四个白色贴纸，侧面颜色也必须与中心对齐。','A cross requires side colors aligned with their centers, not just four white stickers.']},
 {id:3,groups:['corners'],title:['3. 底层角','3. First-layer corners'],goal:['找到白色角块，按另外两种颜色定位目标槽，再插入底层。','Locate each white corner using its other two colors and insert it into its slot.'],rule:['每次插入后检查已完成的十字和其他底层角。','After each insertion, check the cross and previously solved corners.']},
 {id:4,groups:['middle'],title:['4. 中层棱','4. Middle edges'],goal:['找不含顶层颜色的棱，对准中心，判断向左或向右插入。','Find edges without the top color, align the center and decide left or right insertion.'],rule:['保持第一层；卡在错误槽的棱需要先取出再插入。','Preserve the first layer; extract a misplaced edge before reinserting.']},
 {id:5,groups:['topcross'],title:['5. 顶层十字','5. Top cross'],goal:['识别顶层棱的点、L 形、直线或十字情况。','Recognize the dot, L, line or cross pattern of the top edges.'],rule:['本阶段只要求顶层棱朝向正确，暂不要求侧色全部归位。','Orient the top edges first; their side colors need not all be aligned yet.']},
 {id:6,groups:['topedges','topcorners','twist','auf'],title:['6. 顶层角与棱','6. Top corners and edges'],goal:['依次完成顶棱归位、顶角归位、角翻转和最后对齐。','Permute top edges, position top corners, twist corners and align the final layer.'],rule:['某些角翻转步骤会暂时打乱底层；完成指定阶段后再检验。','Corner twists can temporarily disturb lower layers; verify after the specified stage.']},
];
