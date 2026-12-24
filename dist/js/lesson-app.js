import {createLesson} from './lesson-engine.js?v=0.6.12-r5';
import {basicTurn} from './lesson-r.js?v=0.6.12';
import {attachSolutionLesson} from './lesson-solution.js?v=0.6.12-r5';
import {attachChapter} from './lesson-chapter.js?v=0.6.12-r10';

const engine = createLesson(basicTurn);
const solution = attachSolutionLesson(engine);
attachChapter(engine, solution);


// Layout-only disclosure: never creates a new puzzle state or stops the BLE connection.
const drawer=document.getElementById('fixedCourseDrawer'),more=document.getElementById('mobileMore');
const tr=(zh,en)=>document.documentElement.lang==='en'?en:zh;
let fixedOpen=false,moreOpen=false;
function layout(){
 const caseLesson=solution.isActive();
 drawer.hidden=caseLesson;more.hidden=!caseLesson;
 drawer.textContent=tr('课程目录','Course outline');
 more.textContent=moreOpen?tr('收起','Less'):tr('更多','More');
 drawer.setAttribute('aria-expanded',String(fixedOpen));
 more.setAttribute('aria-expanded',String(moreOpen));
 document.body.classList.toggle('fixed-drawer-open',fixedOpen&&!caseLesson);
 document.body.classList.toggle('solution-more-open',moreOpen&&caseLesson);
}
drawer.onclick=()=>{fixedOpen=!fixedOpen;layout()};
more.onclick=()=>{moreOpen=!moreOpen;layout()};
document.getElementById('syllabus').addEventListener('click',e=>{
 if(e.target.closest('a')){fixedOpen=false;layout()}
});
window.addEventListener('solution-active',()=>{fixedOpen=false;moreOpen=false;layout()});
window.addEventListener('solution-exit',()=>{moreOpen=false;layout()});
window.addEventListener('lesson-render',layout);
layout();
