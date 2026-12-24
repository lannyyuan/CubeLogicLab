/* UI-only localization. Canonical model, labels in domain data and user-entered values are untouched. */
(function(){
'use strict';
const lab=document.getElementById('lab'),toggle=document.getElementById('languageToggle');
if(!lab&&document.getElementById('lesson')){
 let lang='en';try{if(localStorage.getItem('cube-logic-language')==='zh-CN')lang='zh-CN'}catch{}
 function set(next){lang=next;document.documentElement.lang=lang;for(const el of document.querySelectorAll('[data-lesson-en]'))el.textContent=lang==='en'?el.dataset.lessonEn:el.dataset.lessonZh;for(const el of document.querySelectorAll('[data-lesson-aria-en]'))el.setAttribute('aria-label',lang==='en'?el.dataset.lessonAriaEn:el.dataset.lessonAriaZh);toggle.textContent=lang==='en'?'中文':'EN';toggle.lang=lang==='en'?'zh-CN':'en';toggle.setAttribute('aria-label',lang==='en'?'Switch to Chinese':'切换到英文');try{localStorage.setItem('cube-logic-language',lang)}catch{}window.dispatchEvent(new Event('lesson-language'))}
 for(const el of document.querySelectorAll('[data-lesson-en]'))el.dataset.lessonZh=el.textContent;for(const el of document.querySelectorAll('[data-lesson-aria-en]'))el.dataset.lessonAriaZh=el.getAttribute('aria-label');
 toggle.onclick=()=>set(lang==='en'?'zh-CN':'en');
 window.addEventListener('storage',event=>{if(event.key==='cube-logic-language'&&event.newValue!==lang)set(event.newValue==='zh-CN'?'zh-CN':'en')});
 set(lang);return;
}
const entries=`案例|Case
快照 ·|Snapshots ·
路径对比|Path comparison
空间推理|Spatial reasoning
P0 · 实验|P0 · The experiment
三维魔方|3D cube
视角控制|View control
键盘映射|Keyboard map
时间线 / 分支|Timeline / branches
求解 / 校验点|Solution / checkpoints
演示 ▶|Demo ▶
本地视觉 · 六面识别|Local vision · six faces
案例 v1|Case v1
校准已复原状态|Reset State · Solved
校准打乱状态|Set State · Scrambled
键盘速查图|Keyboard cheat sheet
关闭速查图|Close cheat sheet
18 键 · 9 层|18 keys · 9 layers
点击字母或直接按键，查看蓝色层的旋转。|Click or press a key to see the blue slice rotate.
每次 90°|90° per turn
逆时针|Counterclockwise
顺时针|Clockwise
（从本组可见面观察）| (viewed from the visible face of this group)
对应旋转层|corresponding slice
个状态|states
条分支|branches
路径|Path
撤销|Undo
CFOP 速拧法|CFOP speedsolving
F2L 前两层|F2L first two layers
OLL 顶层定向|OLL last-layer orientation
PLL 顶层归位|PLL last-layer permutation
三种算法路径比较|Three-algorithm route comparison
学习当前步骤|Learn current step
阶段边界与|Stage boundaries and
章节相互独立|chapters are independent
条路径已通过状态验证 · 同一外层 HTM 比例尺|routes verified · shared outer-turn HTM scale
条路径已验证|routes verified
条路径|routes
相对传统|relative to LBL
步数 · 转体不计步；宽层/中层折算为固定坐标外层转动。|of moves · rotations excluded; wide and slice turns converted to fixed-frame outer turns.
学习|Learn
同一个目标，路径可以差多远？|Same goal. How different can the paths be?
对比全局搜索与传统逐层复原，沿状态空间的不同路径探索。|Compare global search with layer-by-layer solving. Explore different paths through state space.
开始对比实验|Start comparison
求解当前状态|Solve current state
建立状态|Set up state
实验案例|Examples
复原新局|Reset to solved
查看路径对比 ↓|View comparison ↓
查看求解结果 ↓|View results ↓
当前为四步真实案例，尚未生成任何分支。可直接探索，也可开始对比。|A real four-move case, with no branches yet. Explore or start the comparison.
当前为四步真实案例，尚未生成任何分支。可直接探索，或比较三种求解算法。|A real four-move case, with no branches yet. Explore or compare the three solving methods.
探索不会覆盖历史；选择案例、复原或确认导入将开启新实验。|Exploration preserves history. Choosing a case, resetting or confirming an import starts a new experiment.
探索不会覆盖历史。|Exploration preserves history.
从复原状态随机执行 15–50 步，生成一个新实验。|Apply 15–50 random moves from solved to create a new experiment.
确认后将开启新实验，替换当前状态与历史。|Confirm to start a new experiment, replacing the current state and history.
打乱步数不是最短复原步数。每次随机选择 15–50 步（HTM）。|Scramble length is not the shortest solution. Each scramble contains 15–50 moves (HTM).
查看打乱公式|View scramble notation
重新随机|Regenerate
开始新实验|Start new experiment
随机打乱|Random scramble
视图切换|Switch view
九环拓扑|Nine-ring topology
九环 · 54 个色块|Nine rings · 54 stickers
九环|Nine rings
选择操作键|Choose a move key
向上旋转视角|Orbit up
向左旋转视角|Orbit left
向右旋转视角|Orbit right
向下旋转视角|Orbit down
恢复初始视角|Reset view
也可直接拖动魔方|Drag the cube to rotate the view
也可直接拖动魔方 · 双击魔方恢复默认视角|Drag the cube to rotate the view · double-click it to reset the view
⟲ 恢复默认视角|⟲ Reset to default view
当前状态|Current state
3D / 状态|3D / state
内环|Inner
中环|Middle
外环|Outer
每对键：左列 ↺　右列 ↻ · 点击键帽|Each key pair: left ↺, right ↻ · Click a key
每列一个轴向：上排看得见的面 · 中排中层 · 下排背面；左列 ↺　右列 ↻；整列 = 整体转体 · 点击键帽|Each column is one axis: top row = visible faces · middle = slices · bottom = hidden faces; left ↺, right ↻; a whole column = whole-cube rotation · Click a key
F–B 轴|F–B axis
U–D 轴|U–D axis
R–L 轴|R–L axis
看得见的面|Visible faces
中层|Slices
背面|Hidden faces
面|Face
中|Mid
背|Back
旧键位已换算为新键盘布局|old key layout converted to the new keyboard map
，或直接按键|, or press the key
操作序列|Move sequence
固定或取消用户快照 Enter|Pin or unpin snapshot (Enter)
上一分支|Previous branch
下一分支|Next branch
回到起点|Go to start
到末端|Go to end
上一章|Previous chapter
下一章|Next chapter
后退|Back
前进|Forward
全局概览 · 你的状态空间探索|Overview · your state-space exploration
全局分支概览|Global branch overview
局部窗口 · 当前路线|Local window · current route
当前路线局部窗口|Current route window
自动校验点（步号）|Checkpoint (move number)
自动校验点|Checkpoint
用户快照|User snapshot
已复原|Solved
分叉点|Fork
分叉|Fork
快照|Snapshot
选择当前状态求解|Choose a state to solve
两条路径的比较|Compare paths
每 6 步核对一次实物 · 半转按一步（HTM）计算。|Check the physical cube every 6 moves · A half-turn counts as one HTM.
结果布局|Results layout
详情|Detail
并排|Side by side
记号与操作说明|Notation and controls
HTM：每次转面（90° 或 180°）计一步。CIS：九环键位，半转需按两次。|HTM: each face turn (90° or 180°) counts as one move. CIS: nine-ring keys; a half-turn takes two presses.
← → 回放，↑ ↓ 切换分支，PageUp / PageDown 切换章节。|← → replay; ↑ ↓ switch branches; PageUp / PageDown switch chapters.
章节核对只记录确认；继续按钮才推进虚拟魔方。|Checking a chapter records confirmation only. Continue advances the virtual cube.
选择实验案例|Choose an experiment
选择案例会开启新实验，替换本页当前状态与历史；仅打开此菜单不会改变任何状态。|Choosing a case replaces the current state and history. Opening this menu alone changes nothing.
四步真实案例|Real four-move case
适合第一次比较两种求解思路。|A first comparison of two solving approaches.
17 步真实案例|Real complex case (17-move reference)
观察更复杂状态中的路径差异。|Compare paths for a more complex state.
分支与快照示例|Branch and snapshot example
显式加载一棵已有分叉的教学树。|Load a prepared demonstration tree.
建立或修正魔方状态|Set up or edit cube state
先选择输入方式，最终确认后才开启新实验。照片始终在本机处理。|Choose an input method. A new experiment starts only after confirmation. Photos stay on this device.
六面照片识别|Six-face photo recognition
推荐 · 正对六个面拍照，自动定位与识别颜色。|Recommended · Photograph each face head-on for automatic grid and color recognition.
双对角照片识别|Two corner photos
自动识别两张对角照片中的六个面。|Automatically detect six faces from two opposite-corner photos.
手动录入 / 修正六面|Enter / edit six faces
直接编辑色块或粘贴 54 个颜色字母。|Edit stickers or paste 54 color letters.
初始化六面 · URFDLB|Enter six faces · URFDLB
按每个面正对观察的方向录入。U 从后到前，D 从前到后，侧面从上到下。当前展开图来自你正在查看的状态；照片导入时显示待确认的识别结果。|Enter each face as viewed head-on. U runs back to front, D front to back, and side faces top to bottom. The net shows the current state or the photo result awaiting confirmation.
54 色块（W 白 / Y 黄 / R 红 / O 橙 / G 绿 / B 蓝）|54 stickers (W white / Y yellow / R red / O orange / G green / B blue)
从文本更新|Update from text
校验并开始|Validate & start
关闭|Close
① 引导对齐|① Guided alignment
按每格提示的「上邻 / 右邻」方向正对拍摄 → 「已对齐 · 直接校验」，只校验这一种朝向。|Photograph each face with the indicated top/right neighbors. Select Aligned to validate this orientation only.
② 任意顺序 / 旋转|② Any order / rotation
中心色决定面，自动检查各面方向 → 可能有多个合法状态，必须对照实物选择。|Center colors identify faces. Orientation search may yield several valid states; compare with the physical cube.
一次上传六张|Upload six photos
逐张拍摄 / 追加|Capture / add one at a time
保持各层不动；露出完整 3×3；避免反光和手指遮挡。照片仅在本机处理，不上传。|Do not turn any layers. Show the full 3×3 grid; avoid glare and fingers. Photos are processed locally, never uploaded.
等待六张照片|Waiting for six photos
修正用颜色|Correction colors
低置信 · 待核对|Low confidence · check
未知 · 不强行判色|Unknown · no forced guess
约束推断 · 需要确认|Constraint inference · confirm
约束推断|Inferred
用户修正|User corrected
单面框选 · 自动定位失败或需要纠正时使用|Mark one face · use when detection fails or needs correction
依次点击该面的左上、右上、右下、左下角（顺时针）。|Click top-left, top-right, bottom-right, bottom-left (clockwise).
重选|Reset selection
采样此面|Sample face
取消|Cancel
② 自动搜索朝向|② Search orientations
① 已对齐 · 直接校验|① Aligned · validate
接受推断|Accept inference
不接受 · 我来修正|Reject · correct manually
← 上一个状态|← Previous state
下一个状态 →|Next state →
选择此状态 · 最终核对|Select state · final review
合法不代表识别一定正确，请对照实物。虚线框为推断格、白框为低置信格。确认后才载入魔方；再使用两条求解路径。|A valid state is not proof of accurate recognition. Compare with the physical cube. Dashed borders mark inferred cells; white borders mark low confidence. Confirm before solving.
双对角照片 · 六面重建|Two corner photos · reconstruct six faces
保持魔方各层不动，拍摄两个相对角点（共六面）。固定白底、蓝前、红右。选择照片和目标面，按逻辑左上、右上、右下、左下顺序标记该面的四角。|Keep all layers fixed. Photograph two opposite corners (six faces). Hold white down, blue front, red right. Select a photo and face; mark top-left, top-right, bottom-right, bottom-left.
上传 2–3 张照片|Upload 2–3 photos
上传双对角照片|Upload corner photos
单张拍摄 / 添加|Capture / add one
拍摄或添加对角照片|Capture or add corner photo
等待照片 · 仅本机处理|Waiting for photos · local only
等待照片|Waiting for photos
目标面|Target face
重标四角|Reset corners
保存此面|Save face
重建并核对|Reconstruct & review
九环布局参考 Cube Solver Lab（MIT）· 视角旋转独立于魔方状态。|Nine-ring layout based on Cube Solver Lab (MIT) · View rotation is independent of cube state.
同一起点，同一复原目标。|Same starting state. Same solved goal.
两条路径均已通过状态验证 · 同一 HTM 比例尺|Both paths verified · Same HTM scale
逐层 / 搜索|Layer-by-layer / search
不适用倍数|Ratio not applicable
全局路径搜索|Global path search
程序化逐层复原|Procedural layer-by-layer
已证明最优（HTM）|Proven optimal (HTM)
当前搜索所得有效解 · 未证明最优|Valid search result · optimality not proven
传统逐层复原 · 局部教学目标|Layer-by-layer · local teaching goals
共同起点|Common start
比例尺上限|Scale maximum
两条路径均无需操作|Both paths need zero moves
两条路径步数相同|Both paths have equal length
两条路径均已验证|Both paths verified
最少步数搜索|Shortest-path search
有效解 · 未证明最优|Verified search result; not proven optimal
逐层教学路径|Layer-by-layer teaching path
传统逐层复原|Layer-by-layer solving
最少步数|Shortest-path search
逐层复原|Layer-by-layer
选择路径|Select path
完整传统公式 / CIS 键位|Full notation / CIS keys
已复原 · 无需操作|Solved · no moves needed
求解后，在此按每 6 HTM 一章对照实体魔方逐段核对。|After solving, check the physical cube in chapters of 6 HTM.
当前状态已复原，无需操作；没有章节，仅有 1 个校验点（起点）。|The cube is solved. No chapters; one checkpoint at the start.
先在实物上完成本章，再显示预期结果|Complete the chapter on the physical cube, then reveal the expected state
固定朝向|Orientation
展开图按 URFDLB 槽位排列，颜色为精确 54 色块状态|URFDLB net · exact 54-sticker state
涉及教学阶段：|Teaching stages:
阶段边界与 6 步章节相互独立|Stage boundaries are independent of six-move chapters
与实物一致|Matches physical cube
不一致 · 回到第|Mismatch · return to move
已人工核对一致（不改变魔方状态）|Confirmed manually (cube state unchanged)
已标记不一致：已回到本章起点，可用 → 逐步对照；所有分支保留|Mismatch recorded: back at chapter start. Use → to check each move; all branches preserved.
人工核对：完成本章|Manual check: complete this chapter's
步后对照预期展开图|moves, then compare with the expected net
前进到第|Go to move
完成本路线|Finish route
固定坐标|Fixed coordinates
状态不合法：|Invalid state:
双路径计算中…|Computing both paths…
求解超时|Solver timed out
求解失败|Solve failed
无效传统指令|Invalid move notation
独立状态验算失败|Independent state verification failed
需要恰好54个有效色块|Exactly 54 valid stickers required
需要54个颜色字母|Enter 54 color letters
识别结果请核对；校验通过后再开始。|Review recognition results; validate before starting.
请输入键位图中的18个字母。|Enter letters from the 18-key map.
主线 · 起点|Main · start
示例快照|Example snapshot
实验起点|Experiment start
深度|Depth
下一步|Next
末端|End
退回历史节点，再执行不同操作，即可产生新分支；旧分支不会被替换。|Return to a history node and make a different move to create a branch. Old branches remain.
↑↓ 选择其他路径|↑↓ choose another path
共享起点|Shared start
↑↓ 选择路线（不前进），→ 进入|↑↓ select route without advancing; → enter
Enter 固定 / 取消当前状态；● 自动校验点由路线生成，不可删除；快照仅存于本页内存。|Enter pins/unpins current state. ● Automatic checkpoints cannot be deleted. Snapshots are kept in page memory.
固定为快照|Pin snapshot
命名 S|Name S
快照名称 S|Snapshot name S
从此分叉|Fork here
跳转|Jump
输入键位即新建分支，原分支保留|Press a move key to branch; old branches remain
点击跳到最近节点|Click to jump to nearest node
第一层十字|First-layer cross
第一层角块|First-layer corners
中层棱块|Middle-layer edges
顶层十字|Top cross
顶层棱归位|Top edges in place
顶角归位|Top corners in place
顶角翻转|Twist top corners
顶层对齐|Align top layer
翻转顶角|Twist corner
对齐顶层|Align top layer
翻转魔方|Turn cube over
中层棱 · 取出卡住的棱|Middle edge · remove stuck edge
中层棱|Middle edge
已就位|Already in place
教学阶段|Teaching stage
当前阶段|Current stage
顶层|Top layer
其他|Other
十字|Cross
角块|Corner
棱块|Edge
棱|edge
待定位面板|Face awaiting detection
原始照片缩略图 · 绿点为采样网格左上角|Source thumbnail · green dot marks grid top-left
中心色请核对|Check center color
中心色与此槽位不符|Center color does not match slot
中心色重复，请修正|Duplicate center color; correct it
中心色|Center color
中心|Center
自动 · 九块分离色块|Auto · separated stickers
自动 · 外框|Auto · outer boundary
自动 · 整幅裁切|Auto · full-image crop
手动框选|Manual selection
整面顺时针旋转 90°|Rotate entire face 90° clockwise
已旋转|Rotated
旋转90°|Rotate 90°
重新框选|Mark corners
重拍 / 替换|Retake / replace
拍摄 / 选择此面|Capture / select face
拍摄时：上邻|When capturing: top neighbor
右邻|right neighbor
上邻|top neighbor
自动定位过程|Detection details
未定位：|Not detected:
可点击下方按钮手动框选四角。|Use the button below to mark four corners.
一次请选择恰好六张正面照片|Select exactly six frontal photos
已有六张，请替换单张或重新上传|Six photos already loaded; replace one or upload again
本地识别中…|Recognizing locally…
可校验朝向|Ready to validate orientations
未知（不强行判色）|Unknown (no forced guess)
低置信观测|Low-confidence observation
观测|Observed
未知|Unknown
支持度是经验投票比例，不是校准概率|Support is empirical vote share, not calibrated probability
支持度|Support
投票|Vote
差距|Margin
拒绝|Rejected
复核为|Reviewed as
请先手动修正（选色后点击「?」格子）；不做多格组合修复。|Correct manually (choose a color and click a ? cell); multi-cell repair is not performed.
格无法可靠观测（遮挡 / 反光 / 低支持度）。|cell cannot be reliably observed (occlusion / glare / low support).
其余计数为五色各|Remaining counts: five colors each
必要条件推断为|Count constraint suggests
带入后|After applying inference
按当前对齐方向|with current alignment
搜索全部 4^6 朝向|search all 4^6 orientations
没有合法状态|No valid states
推断不会覆盖任何观测或修正，需你确认后才使用。|Inference never overwrites observations or corrections and requires confirmation.
无法接受|Cannot accept
等待确认推断。|Awaiting inference confirmation.
推断后没有合法状态：请检查其他低置信格或重新拍摄。|No valid state after inference. Check low-confidence cells or retake photos.
颜色数量不符（每色应有9块）|Color counts differ (each color needs 9 stickers)
请修正色块。|Correct the stickers.
当前朝向不合法，请调整方向或使用自动搜索。|Current orientation is invalid. Adjust it or use automatic search.
没有合法朝向组合。请检查识别颜色或重新拍摄。|No valid orientation combination. Check colors or retake photos.
引导对齐模式：当前对齐状态合法。|Guided mode: current alignment is valid.
找到唯一合法状态。|One valid state found.
照片中心色只能确定面，不能确定每面旋转，合法性也无法唯一确定实拍状态；请对照实物明确选择。|Center colors identify faces, not their rotations. Validity alone cannot uniquely determine the photographed state; compare with the physical cube.
请重点核对。|Check carefully.
合法 ≠ 识别正确。|Valid ≠ correctly recognized.
已放弃推断：请选色后点击「?」格子手动修正。|Inference rejected. Choose a color and click the ? cell to correct it.
未选择|Not selected
仅显示前 24 个，其余用 ← → 浏览|First 24 shown; use ← → for the rest
候选|Candidate
按屏幕顺时针点击四角，建议从逻辑左上开始；同一照片中相邻面的共享边会自动校正方向。|Click four corners clockwise, starting at logical top-left. Shared edges between adjacent faces in one photo correct orientation.
上边邻|top edge:
右边邻|right edge:
下边邻|bottom edge:
左边邻|left edge:
无法读取图片|Cannot read image
无法读取|Cannot read
请选择 2–3 张|Select 2–3 photos
最多三张，请重新选择|At most three photos; select again
四角需按屏幕顺时针点击；检测到逆时针（镜像）顺序，请重标|Mark corners clockwise; counterclockwise (mirrored) order detected. Try again.
共享边推断矛盾或角点顺序错误|Conflicting shared-edge inference or incorrect corner order
非相邻|Not adjacent
请重标|Mark again
共享边|Shared edge
按点击顺序|Click order
颜色识别不完整|Color recognition incomplete
方向|Orientation
照片|Photo
未找到外框候选|No outer boundary candidate
未找到|Not found:
块分离色块（色块粘连或间隙不清|separate stickers (merged colors or unclear gaps
外框|Outer boundary
整幅裁切|Full-image crop
不是凸四边形|is not a convex quadrilateral
面积或比例不符|has invalid area or aspect ratio
未通过|failed
晶格校验（内交点暗缝|grid validation (dark internal junctions
晶格|Grid
色块区|Sticker area
没有未知格|No unknown cells
颜色计数不满足|Color counts do not meet
五色各|five colors each
一色|one color
不能推断|Cannot infer
无法唯一推断|cannot infer uniquely
还有贴纸未上色|Some stickers are uncolored
请先涂完所有格子|Fill all stickers first
六个中心块颜色必须各不相同|all six center colors must be distinct
出现了不属于任何中心块的颜色|Color not matching any center:
提示：请检查颜色是否涂错，或中心块配色与实物是否一致（对面颜色不能相邻）|Check sticker colors and center scheme against the physical cube (opposite colors cannot be adjacent).
角块方向错误（扭转）|Corner orientation error (twist)
棱块方向错误（翻转）|Edge orientation error (flip)
奇偶校验错误|Parity error
物理上无法还原|physically unsolvable
请检查角块的颜色顺序是否涂反|Check the corner color order
请检查棱块的两种颜色是否涂反|Check the edge color order
请检查是否有两块颜色互换|Check for two swapped stickers
在真实魔方上不存在|does not exist on a physical cube
当前|Current
起点|Start
实验|Experiment
求解|Solve
路线|Route
探索|Explore
状态|State
已选|Selected
分支|Branch
完整|Full
减少|Reduced by
旋转|Rotation
未选择|Not selected
色块|Sticker
推|I
改|E
‹ 章|‹ Ch.
章 ›|Ch. ›
六面展开图|Six-face net
两条路径已验证|Both paths verified
统一比例尺|Shared scale
拍摄|Capture
遮挡 / 反光 / 低支持度|Occlusion / glare / low support
无法可靠观测|cannot be reliably observed
角点退化，请重新标记|Degenerate corners; mark again
角点顺序错误|Incorrect corner order
四点需依次形成凸四边形|Four corners must form a convex quadrilateral in order
有一个角块被“拧”了，物理上无法还原。请检查角块的颜色顺序是否涂反。|One corner is twisted, making the state physically unsolvable. Check the corner color order.
有一个棱块被翻转了，物理上无法还原。请检查棱块的两种颜色是否涂反。|One edge is flipped, making the state physically unsolvable. Check its color order.
有两个块的位置被对调了，物理上无法还原。请检查是否有两块颜色互换。|Two cubies are swapped, making the state physically unsolvable. Check for exchanged colors.
上右前|upper-right-front
上前左|upper-front-left
上左后|upper-left-back
上后右|upper-back-right
下前右|lower-front-right
下左前|lower-left-front
下后左|lower-back-left
下右后|lower-right-back
上右|upper-right
上前|upper-front
上左|upper-left
上后|upper-back
下右|lower-right
下前|lower-front
下左|lower-left
下后|lower-back
前右|front-right
前左|front-left
后左|back-left
后右|back-right
的角块颜色组合| corner color combination
的棱块颜色组合| edge color combination
位置|Position
出现了两次|appears twice
步后对照预期展开图|moves, then compare with the expected net
序列播放中，请稍后确认。|Sequence playing; confirm after it finishes.
切换会话案例|Switch session case
导出当前案例|Export current case
导入案例|Import case
导出|Export
导入|Import
全局概览 · 完整分支树|Overview · complete branch tree
分支详情 · 全树优先|Branch detail · whole tree first
完整分支树|Complete branch tree
查看较早历史|View earlier history
查看较晚历史|View later history
跳转至此分支|Jump to this branch
折叠|Collapsed
点击展开到此段|Click to reveal this section
完整保存分支、快照、当前状态和章节进度；不含原始照片。|Save all branches, snapshots, current state and chapter progress. Original photos are excluded.
案例名称|Case name
案例码与 JSON 内容相同，不是密码，也未加密。|The case code and JSON contain the same data. Neither is a password nor encrypted.
案例码|Case code
复制案例码|Copy case code
下载 JSON|Download JSON
从其他设备恢复完整实验；当前案例保留在本次会话中。|Resume an experiment from another device. The current case stays in this session.
粘贴案例码或 JSON|Paste case code or JSON
选择 JSON 文件|Choose JSON file
校验并预览|Validate & preview
已重新验证复原路径；原最优性证明未独立复验。|Solution replay verified. Original optimality proof has not been independently rechecked.
会话内切换案例；刷新前请导出需要保留的案例。JSON 最大 2 MiB。|Switch cases within this session. Export any cases you want to keep before reloading. JSON limit: 2 MiB.
继续此案例|Continue this case
导入路径已验证 · 原最优性未复验|Imported solution verified · original optimality not rechecked
案例超过 2 MiB 限制|Case exceeds 2 MiB limit
无效案例码|Invalid case code
无法解析案例 JSON|Cannot parse case JSON
不支持的案例格式或版本|Unsupported case format or version
无效案例名称|Invalid case name
无效根状态|Invalid root state
案例节点数超限或无效|Invalid or excessive node count
无效历史节点|Invalid history node
无效父节点或转面|Invalid parent or move
无效分支选择|Invalid selected branch
无效分支名称|Invalid branch name
当前状态与回放不一致|Current state differs from replay
无效求解记录|Invalid solve record
无效求解路径|Invalid solution route
求解路径数超限|Too many route nodes
求解路径与历史不一致|Solution route differs from history
求解路径未到达复原状态|Solution route does not reach solved state
无效教学阶段|Invalid teaching stage
教学阶段步数不一致|Teaching-stage move count mismatch
无效章节标记|Invalid chapter marker
无效路线焦点|Invalid route focus
无效章节焦点|Invalid chapter focus
无效布局|Invalid layout
无效视角|Invalid camera view
无效打乱记录|Invalid scramble record
请输入案例名称|Enter a case name
案例码已复制|Case code copied
请手动复制已选中的案例码|Copy the selected case code manually
已生成案例文件|Case file created
请等待当前操作完成|Wait until the current operation finishes
案例回放校验通过|Case replay verified
已整体转为统一坐标|Rotated as a whole into the single frame
白顶 · 黄底 · 绿前 · 红右，物理状态不变|white up · yellow down · green front · red right; physical state unchanged
白顶 · 绿前 · 红右|white up · green front · red right
中心配色不是标准六色，保持录入坐标|Centers are not the standard color scheme; the entered frame is kept
旧坐标案例已整体转为统一坐标|Legacy-frame case rotated as a whole into the single frame
全部节点保留|all nodes kept
无法读取案例文件|Cannot read case file
会话案例已达 12 个上限，请先导出后重新开始会话|Session limit of 12 cases reached. Export your cases before starting a new session.
核对识别结果|Review recognition
返回照片|Back to photos
照片中的色块可能被遮挡，请看实物对应位置后选择颜色。|This sticker may be obscured. Look at the corresponding sticker on the physical cube before choosing a color.
图像证据分用于排序，为启发式分数，并非准确概率。|Image evidence scores rank observations. They are heuristic scores rather than calibrated probabilities.
撤销上一答|Undo last answer
取消修改|Cancel edit
我已核对所有标记的推断色块|I checked all marked inferred stickers
待补标面|Missing face
仅补标当前面。按屏幕顺时针点击四个角，共享边会校正朝向。|Mark only this face. Click four corners clockwise. Shared edges determine orientation.
点击缺失面的四个角|Click the four corners of the missing face
一次选择两张|Choose two photos
逐张拍摄 / 添加|Capture or add one at a time
查看识别结果|Review recognition
返回标角|Back to face marking
原始照片上的待确认色块|Sticker to confirm on original photo
待确认色块放大图|Enlarged sticker to confirm
这个色块是什么颜色？|What color is this sticker?
置信度为图像证据分数，并非准确概率。低于 70% 时优先确认。|Confidence is an evidence score, not a calibrated probability. Scores below 70% are prioritized.
手动核对六面|Review six faces manually
查看完整状态|Review complete state
上传两张对角照片|Upload two opposite-corner photos
请选择恰好两张对角照片|Choose exactly two opposite-corner photos
最多两张，请重新选择|At most two photos; select again
需要每张照片标记三个相邻面，共六面。|Mark three adjacent faces in each of the two photos.
共享边方向不一致，请重标|Shared-edge orientation conflicts; mark again
需要完整六面|All six faces are required
仍有不确定色块|Uncertain stickers remain
请核对完整状态后再开始实验。|Review the full state before starting the experiment.
请手动确认剩余色块或返回重标，不会强行猜测。|Confirm remaining stickers manually or go back to marking. No forced guess.
已确认|Confirmed
置信度|Confidence
证据分数|Evidence score
数学推断|Constraint inference
已确认色块|Confirmed stickers
尚有|Remaining
待核对色块|stickers to review`;
const dict=entries.split('\n').map(l=>l.split('|')).sort((a,b)=>b[0].length-a[0].length);
const colors={白:'White',黄:'Yellow',红:'Red',橙:'Orange',绿:'Green',蓝:'Blue'};
function english(raw){
 if(!/[\u3400-\u9fff]/.test(raw))return raw;
 let s=raw;
 // Dynamic presentation strings. Leave model values, notation and numeric data intact.
 const patterns=[
 [/(\d+)\s*\/\s*(\d+) 条路径已通过状态验证 · 同一外层 HTM 比例尺/g,'$1/$2 routes verified · shared outer-turn HTM scale'],
 [/(\d+) 条路径已验证/g,'$1 routes verified'],
 [/CFOP (\d+) HTM · 相对传统 ([\d.,]+)% 步数 · 转体不计步；宽层\/中层折算为固定坐标外层转动。/g,'CFOP $1 HTM · $2% of LBL moves · rotations excluded; wide/slice turns converted to fixed-frame outer turns.'],
 [/OLL 顶层定向/g,'OLL last-layer orientation'],
 [/PLL 顶层归位/g,'PLL last-layer permutation'],
 [/已确认 (\d+) \/ 3 · 尚有 (\d+) 个待核对色块/g,'Confirmed $1 / 3 · $2 stickers to review'],
 [/([URFDLB]) 面 · 第 (\d+) 格/g,'Face $1 · cell $2'],
 [/置信度 (\d+)% · 建议 ([WYROGB])/g,'Confidence $1% · suggestion $2'],
 [/数学推断 (\d+) 格 · 已确认 (\d+) 格/g,'Constraint inference: $1 stickers · confirmed: $2'],

 [/(\d+) 个会话案例/g,'$1 session cases'],
 [/(\d+) 个快照/g,'$1 snapshots'],
 [/(\d+) 条求解路径/g,'$1 solution routes'],
 [/有效解 · 未证明最优/g,'Verified search result; not proven optimal'],
 [/两条路径已验证/g,'Both paths verified'],
 [/不一致 · 回到第 (\d+) 步/g,'Mismatch · return to move $1'],
 [/执行到第 (\d+) 步后的状态/g,'State after move $1'],
 [/人工核对：完成本章 (\d+) 步后对照预期展开图/g,'Manual check: complete $1 moves, then compare with the expected net'],
 [/第 (\d+) 格无法可靠观测（遮挡 \/ 反光 \/ 低支持度）。/g,'cell $1 cannot be reliably observed (occlusion / glare / low support). '],
 [/找到 (\d+) 个合法状态：/g,'$1 valid states found: '],
 [/有两个面的中心块都是([白黄红橙绿蓝])色，六个中心块颜色必须各不相同。/g,(_,c)=>'Two faces have '+colors[c]+' centers. All six center colors must be distinct.'],
 [/([白黄红橙绿蓝])色有 (\d+) 块，应为 9 块（(多了|少了) (\d+) 块）。/g,(_,c,n,dir,d)=>colors[c]+': '+n+' stickers; expected 9 ('+d+(dir==='多了'?' extra':' missing')+'). '],
 [/([白黄红橙绿蓝])色缺失。/g,(_,c)=>colors[c]+' is missing. '],
 [/出现了不属于任何中心块的颜色：([白黄红橙绿蓝])色。/g,(_,c)=>'Color '+colors[c]+' does not match any center. '],
 [/([白黄红橙绿蓝])(?=\s*·|[:：])/g,c=>colors[c]],
 [/复核为([白黄红橙绿蓝])/g,(_,c)=>'reviewed as '+colors[c]],
 [/(\d+) 步，统一比例尺 (\d+) 步/g,'$1 moves, shared scale $2 moves'],
 
 [/搜索路径少 (\d+) 步 · 减少 ([\d.,]+)%/g,'Search uses $1 fewer moves · $2% reduction'],
 [/搜索路径多 (\d+) 步 · 不代表更优/g,'Search uses $1 more moves · not better'],
 [/第 (\d+(?:[––/\-]\d+)?) 步/g,'move $1'],
 [/第 (\d+) 格/g,'cell $1'],
 [/(\d+) 次\s*90°旋转/g,'$1 quarter-turns'],
 [/(\d+) 次\s*90°/g,'$1 quarter-turns'],
 [/(\d+) 个校验点/g,'$1 checkpoints'],
 [/(\d+) 个子阶段/g,'$1 substages'],
 [/(\d+) 个状态/g,(_,n)=>n+' '+(n==='1'?'state':'states')],
 [/(\d+) 条分支/g,(_,n)=>n+' '+(n==='1'?'branch':'branches')],
 [/(\d+) 个合法状态/g,'$1 valid states'],
 [/(\d+)\s*\/\s*(\d+)\s*路径已验证/g,'$1 / $2 paths verified'],
 [/(\d+)\s*\/\s*(\d+)\s*面已定位/g,'$1 / $2 faces detected'],
 [/(\d+)\s*\/\s*6 面/g,'$1 / 6 faces'],
 [/(\d+) 格未知/g,'$1 unknown cells'],
 [/(\d+) 格待核对/g,'$1 cells to check'],
 [/仍有 (\d+) 格低置信观测，请重点核对。/g,'$1 low-confidence observations remain. Review them carefully.'],
 [/另有 (\d+) 格低置信观测未核对，推断依赖它们正确。/g,'$1 unchecked low-confidence observations remain; inference depends on their accuracy.'],
 [/含 (\d+) 格推断。/g,'Includes $1 inferred cells.'],
 [/找到 (\d+) 个合法状态：/g,'$1 valid states found: '],
 [/有\s*(\d+)\s*个未知格，无法唯一推断/g,'$1 unknown cells; cannot infer uniquely'],
 [/(\d+) 张照片已选择/g,'$1 photos selected'],
 [/(\d+) 张照片/g,'$1 photos'],
 [/仅本机处理/g,'local only'],
 [/计算中/g,'computing'],
 [/已验证/g,'verified'],
 [/已定位 S(\d+)：/g,'At S$1: '],
 [/自 S(\d+)/g,'from S$1'],
 [/(\d+)\s*步/g,'$1 moves'],
 [/(\d+)\s*章/g,'$1 chapters'],
 [/^(\s*)章(\s*)$/g,'$1Ch.$2'],
 [/前进到 move (\d+)/g,'Go to move $1'],
 [/^(\s*)起 ·/g,'$1Start ·'],
 [/预期 ·/g,'Expected ·'],
 [/([白黄红橙绿蓝])(?=\s*·\s*[URFDLB]|\s*[URFDLB](?:[、，。]|$))/g,(_,c)=>colors[c]],
 [/(?<=[URFDLB]\s)[白黄红橙绿蓝]/g,c=>colors[c]],
 [/(上边邻|右边邻|下边邻|左边邻|上邻|右邻)([白黄红橙绿蓝])/g,(_,p,c)=>p+' '+colors[c]],
 [/[白黄红橙绿蓝](?=[-–/][白黄红橙绿蓝]|色十字)/g,c=>colors[c]],
 [/(?<=[-–/])[白黄红橙绿蓝]/g,c=>colors[c]],
 [/^(\s*)([白黄红橙绿蓝])(\s*)$/g,(_,a,c,b)=>a+colors[c]+b],
 [/色十字/g,' cross'],
 [/（共\s*(\d+)\s*块）/g,' ($1 stickers)'],
 ];
 // Exact phrases first to protect complete grammatical sentences and avoid partial replacements.
 const exact=dict.find(([zh])=>raw.trim()===zh);
 if(exact)return raw.replace(exact[0],exact[1]);
 for(const [re,v] of patterns)s=s.replace(re,v);
 for(const [zh,en] of dict)if(zh.length>1)s=s.split(zh).join(en);
 s=s.replace(/\s棱(?=\s|$)/g,' edge').replace(/\s角块(?=\s|$)/g,' corner');
 s=s.replace(/[白黄红橙绿蓝](?=\s+8\b|」|$)/g,c=>colors[c]);
 s=s.replace(/^(\s*)(推|改)(\s*)$/,(_,a,c,b)=>a+(c==='推'?'I':'E')+b);
 s=s.replace(/(inference)(search|with)/g,'$1: $2').replace(/\.(?=[A-Z])/g,'. ');
 s=s.replace(/：/g,': ').replace(/；/g,'; ').replace(/、/g,', ').replace(/，/g,', ').replace(/。/g,'. ').replace(/（/g,' (').replace(/）/g,')').replace(/「/g,'“').replace(/」/g,'”');
 return s.trimEnd();
}
const texts=new WeakMap(),attrs=new WeakMap(),attributeNames=['aria-label','title','placeholder'];
let lang='en';
try{if(localStorage.getItem('cube-logic-language')==='zh-CN')lang='zh-CN'}catch{}
function skip(n){return !n||n.parentElement?.closest('script,style,textarea,[contenteditable],[data-i18n-ignore],#languageToggle')}
function translateText(n){
 if(skip(n))return;
 const now=n.nodeValue,old=texts.get(n);
 const raw=old&&now===old.rendered?old.raw:now;
 const rendered=lang==='en'?english(raw):raw;texts.set(n,{raw,rendered});
 if(rendered!==now)n.nodeValue=rendered;
}
function translateAttrs(el){
 if(el.id==='languageToggle'||el.closest('script,style,[contenteditable],[data-i18n-ignore]'))return;
 let m=attrs.get(el);if(!m){m={};attrs.set(el,m)}
 for(const k of attributeNames){if(!el.hasAttribute(k)){delete m[k];continue}
  const now=el.getAttribute(k),old=m[k],raw=old&&now===old.rendered?old.raw:now,rendered=lang==='en'?english(raw):raw;
  m[k]={raw,rendered};if(rendered!==now)el.setAttribute(k,rendered);
 }
}
function walk(n){
 if(n.nodeType===3){translateText(n);return}
 if(n.nodeType!==1||n.matches('script,style,textarea,[contenteditable],[data-i18n-ignore],#languageToggle'))return;
 translateAttrs(n);
 const w=document.createTreeWalker(n,NodeFilter.SHOW_TEXT|NodeFilter.SHOW_ELEMENT);
 let c;while(c=w.nextNode()){if(c.nodeType===3)translateText(c);else translateAttrs(c)}
}
const options={subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:attributeNames};
const observer=new MutationObserver(records=>{
 observer.disconnect();
 if(lang!=='en')return;
 for(const r of records){if(r.type==='characterData')translateText(r.target);else if(r.type==='attributes')translateAttrs(r.target);else for(const n of r.addedNodes)walk(n)}
 observer.observe(lab,options);
});
function setLanguage(next){
 observer.disconnect();lang=next==='en'?'en':'zh-CN';
 document.documentElement.lang=lang;
 toggle.textContent=lang==='en'?'中文':'EN';toggle.lang=lang==='en'?'zh-CN':'en';
 toggle.setAttribute('aria-label',lang==='en'?'切换到中文':'Switch to English');
 walk(lab);if(lang==='en')observer.observe(lab,options);
 try{localStorage.setItem('cube-logic-language',lang)}catch{}
 document.dispatchEvent(new Event('cube-logic-language-change'));
}
toggle.onclick=()=>setLanguage(lang==='en'?'zh-CN':'en');
window.addEventListener('storage',event=>{if(event.key==='cube-logic-language'&&event.newValue!==lang)setLanguage(event.newValue==='zh-CN'?'zh-CN':'en')});
setLanguage(lang);
})();
