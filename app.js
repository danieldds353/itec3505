'use strict';
const bank=window.FINAL_BANK;
const KEY='itec3505-final-7-13-2026-v1';
const $=s=>document.querySelector(s);
const escapeHTML=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const all=Object.fromEntries([...bank.practice,...bank.exam].map(q=>[q.id,q]));
let storageOK=true;
function load(){
 try{
  const value=JSON.parse(localStorage.getItem(KEY)||'null');
  if(value&&value.version===1&&value.answers&&Array.isArray(value.history))return value;
 }catch(error){}
 return {version:1,answers:{},history:[],active:null};
}
let saved=load();
saved.stars=Array.isArray(saved.stars)?saved.stars.filter(id=>all[id]):[];
// Older saved attempts already contain enough information for incorrect-answer review.
for(const attempt of saved.history){
 for(const id of attempt.ids||[]){
  if(all[id]&&!saved.answers[id]){
   const picked=attempt.answers[id];
   saved.answers[id]={picked:picked??null,correct:picked===all[id].correct};
  }
 }
}
if(saved.active&&(!Array.isArray(saved.active.ids)||saved.active.ids.length!==100||saved.active.ids.some(id=>!all[id])||!Number.isFinite(saved.active.deadline)||!saved.active.answers||!Array.isArray(saved.active.flags))){
 saved.active=null;
}
function persist(){try{localStorage.setItem(KEY,JSON.stringify(saved));}catch(error){storageOK=false;}}
const state={tab:'chapters',chapter:null,kind:'all',filter:'all',index:0,picked:null,revealed:false,checkedId:null,order:null,examIndex:0,result:null,reviewIds:null};
function shuffle(items){const result=[...items];for(let i=result.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[result[i],result[j]]=[result[j],result[i]];}return result;}
function chapterName(id){return bank.chapters.find(c=>c.id===id).title;}
function source(q){return 'Schwalbe, ninth edition · Chapter '+q.chapter+' · Printed pp. '+escapeHTML(q.pages)+(q.number?' · Quick Quiz '+q.number:'');}
function pool(){
 let list=state.tab==='review'?[...bank.practice,...bank.exam.filter(q=>saved.answers[q.id])]:bank.practice;
 if(state.reviewIds&&state.tab==='review')list=list.filter(q=>state.reviewIds.includes(q.id));
 if(state.chapter)list=list.filter(q=>q.chapter===state.chapter);
 if(state.kind!=='all')list=list.filter(q=>q.kind===state.kind);
 if(state.filter==='missed')list=list.filter(q=>saved.answers[q.id]&&!saved.answers[q.id].correct||state.revealed&&q.id===state.checkedId);
 if(state.filter==='starred')list=list.filter(q=>saved.stars.includes(q.id));
 if(state.filter==='new')list=list.filter(q=>!saved.answers[q.id]||state.revealed&&q.id===state.checkedId);
 if(state.order){const rank=Object.fromEntries(state.order.map((id,i)=>[id,i]));list.sort((a,b)=>(rank[a.id]??999)-(rank[b.id]??999));}
 return list;
}
function button(text,id,cls=''){return '<button id="'+id+'" class="'+cls+'">'+text+'</button>';}
function go(tab){
 if(tab==='chapters'&&state.tab==='review'){state.chapter=null;state.kind='all';state.filter='all';state.index=0;state.order=null;state.reviewIds=null;resetQuestion();}
 state.tab=tab;state.result=null;
 if(tab==='review'){state.chapter=null;state.kind='all';state.filter='missed';state.index=0;state.order=null;state.reviewIds=null;resetQuestion();}
 render();window.scrollTo(0,0);
}
function starButton(q){
 const starred=saved.stars.includes(q.id);
 return '<button id="star" class="star '+(starred?'starred':'')+'" aria-pressed="'+starred+'">'+(starred?'★ Starred':'☆ Star question')+'</button>';
}
function toggleStar(id){
 saved.stars=saved.stars.includes(id)?saved.stars.filter(value=>value!==id):[...saved.stars,id];
 persist();
}
function openReview(ids=null){
 state.tab='review';state.result=null;state.chapter=null;state.kind='all';state.filter='missed';state.index=0;state.order=null;state.reviewIds=ids;resetQuestion();render();window.scrollTo(0,0);
}
function feedback(q,picked){
 const good=picked===q.correct;
 return '<div class="feedback" role="status"><h3>'+(good?'Correct':picked==null?'Unanswered':'Review this answer')+'</h3><p><strong>'+String.fromCharCode(65+q.correct)+'. '+escapeHTML(q.options[q.correct])+'</strong></p><p>'+escapeHTML(q.explanation)+'</p><p class="meta">'+source(q)+'</p></div>';
}
function options(q,picked,show){
 return '<div class="options">'+q.options.map((text,i)=>'<button class="option '+(picked===i?'selected ':'')+(show&&i===q.correct?'correct ':show&&picked===i?'wrong ':'')+'" data-option="'+i+'" '+(show?'disabled':'')+' aria-pressed="'+(picked===i)+'"><span class="letter">'+String.fromCharCode(65+i)+'</span><span>'+escapeHTML(text)+'</span></button>').join('')+'</div>';
}
function render(){
 document.querySelectorAll('[data-tab]').forEach(b=>b.setAttribute('aria-current',b.dataset.tab===state.tab?'page':'false'));
 if(state.tab==='chapters'||state.tab==='review')renderPractice();
 if(state.tab==='exam')renderExam();
 if(state.tab==='progress')renderProgress();
 if(state.tab==='help')renderHelp();
 if(!storageOK)$('#app').insertAdjacentHTML('afterbegin','<p class="alert">This browser could not save progress. Your current session still works. Allow local storage to keep it after closing.</p>');
}
function renderPractice(){
 if(!state.chapter&&state.tab!=='review'){
  $('#app').innerHTML='<h1>Chapter practice</h1><p>235 questions across Chapters 7–13. Every chapter includes all 10 textbook Quick Quiz questions and extra practice with explanations. Choose a chapter to begin.</p><div class="grid">'+bank.chapters.map(c=>{
   const list=bank.practice.filter(q=>q.chapter===c.id),done=list.filter(q=>saved.answers[q.id]),correct=done.filter(q=>saved.answers[q.id].correct);
   return '<section class="card"><span class="tag">Chapter '+c.id+'</span><h2>'+escapeHTML(c.title)+'</h2><p>'+list.length+' questions · 10 textbook quiz</p><p class="meta">'+done.length+' attempted · '+correct.length+' latest answers correct</p><button class="primary" data-chapter="'+c.id+'">Practice chapter '+c.id+'</button></section>';
  }).join('')+'</div>';
  document.querySelectorAll('[data-chapter]').forEach(b=>b.onclick=()=>{state.chapter=+b.dataset.chapter;state.index=0;state.picked=null;state.revealed=false;state.order=null;render();});
  return;
 }
 const review=state.tab==='review';
 const list=pool();state.index=Math.min(state.index,Math.max(0,list.length-1));
 const q=list[state.index];
 $('#app').innerHTML='<div class="row between">'+button('All chapters','back')+'<span class="meta">'+(review?'Across chapter practice and completed exams':'Chapter '+state.chapter)+'</span></div><h1>'+(review?'Review questions':escapeHTML(chapterName(state.chapter)))+'</h1><div class="row toolbar"><label>Question set <select id="kind"><option value="all">All questions</option><option>Textbook quiz</option><option>Extra practice</option>'+(review?'<option>Sample final</option>':'')+'</select></label><label>Show <select id="filter"><option value="all">All</option><option value="new">Unattempted</option><option value="missed">Incorrect or unanswered</option><option value="starred">Starred</option></select></label>'+button('Shuffle','shuffle')+'</div>'+(review?'<p class="meta">Review your latest incorrect answers or switch Show to Starred. Retrying updates this review list. Completed exam scores stay in history.</p>':'')+
 (q?'<section class="panel"><div class="row between"><span class="tag">'+'Chapter '+q.chapter+' · '+escapeHTML(q.kind)+(q.number?' · Quiz '+q.number:'')+'</span><span class="meta">Question '+(state.index+1)+' of '+list.length+'</span></div><h2 class="question">'+escapeHTML(q.stem)+'</h2>'+starButton(q)+options(q,state.picked,state.revealed)+(state.revealed?feedback(q,state.picked):'<p class="meta">Choose an answer, then check it.</p>'+button('Check answer','check','primary'))+'<div class="row between pager">'+button('Previous','prev')+button('Try again','retry')+button('Next','next')+'</div></section>':'<section class="panel"><p>No questions match this filter. Choose another filter or question set.</p></section>');
 $('#kind').value=state.kind;$('#filter').value=state.filter;
 $('#back').onclick=()=>{state.tab='chapters';state.chapter=null;state.kind='all';state.filter='all';state.reviewIds=null;resetQuestion();render();};
 for(const id of ['kind','filter'])$('#'+id).onchange=e=>{state[id]=e.target.value;resetQuestion();state.index=0;render();};
 $('#shuffle').onclick=()=>{state.order=shuffle(list.map(q=>q.id));state.index=0;resetQuestion();render();};
 if(!q)return;
 $('#star').onclick=()=>{toggleStar(q.id);if(state.filter==='starred')resetQuestion();render();};
 document.querySelectorAll('[data-option]').forEach(b=>b.onclick=()=>{state.picked=+b.dataset.option;render();});
 if($('#check')){$('#check').disabled=state.picked===null;$('#check').onclick=()=>{
  state.revealed=true;state.checkedId=q.id;saved.answers[q.id]={picked:state.picked,correct:state.picked===q.correct};persist();render();
 };}
 $('#prev').disabled=state.index===0;$('#next').disabled=state.index===list.length-1;
 $('#prev').onclick=()=>{state.index--;resetQuestion();render();};$('#next').onclick=()=>{const removed=state.revealed&&(state.filter==='new'||state.filter==='missed'&&saved.answers[q.id]?.correct);if(!removed)state.index++;resetQuestion();render();};
 $('#retry').onclick=()=>{resetQuestion();render();};
}
function resetQuestion(){state.picked=null;state.revealed=false;state.checkedId=null;}
function renderExam(){
 if(state.result){renderResult(state.result);return;}
 const e=saved.active;
 if(!e){
  $('#app').innerHTML='<h1>100-question sample final</h1><section class="panel"><p>100 original multiple-choice questions, separate from chapter practice. Chapters 7 and 8 have 15 each, and Chapters 9–13 have 14 each.</p><p>Calculations and scenarios follow the topics and style of the supplied professor sample. Chapter weighting and timing are study defaults. Answers and explanations appear after submission.</p><label class="toolbar">Time limit <input id="minutes" type="number" min="10" max="240" value="90"> minutes</label><label><input id="random" type="checkbox" checked> Shuffle question order</label><p>Your work saves automatically. You can leave this tab and resume. The timer continues while you are away.</p>'+button('Start 100-question exam','start','primary')+'</section>';
  $('#start').onclick=()=>{
   const mins=Number($('#minutes').value);if(!Number.isInteger(mins)||mins<10||mins>240){$('#minutes').reportValidity();return;}
   const ids=bank.exam.map(q=>q.id);
   saved.active={ids:$('#random').checked?shuffle(ids):ids,answers:{},flags:[],deadline:Date.now()+mins*60000,minutes:mins};state.examIndex=0;persist();render();
  };return;
 }
 if(Date.now()>=e.deadline){finishExam();return;}
 state.examIndex=Math.min(state.examIndex,99);const q=all[e.ids[state.examIndex]],picked=e.answers[q.id];
 $('#app').innerHTML='<div class="row between"><h1>Sample final</h1><span id="timer" aria-label="Time remaining"></span></div><section class="panel"><div class="row between"><span class="meta">Question '+(state.examIndex+1)+' of 100 · Chapter '+q.chapter+'</span><span>'+Object.keys(e.answers).length+' answered</span></div><h2 class="question">'+escapeHTML(q.stem)+'</h2>'+starButton(q)+options(q,picked,false)+'<div class="row between pager">'+button('Previous','eprev')+button(e.flags.includes(q.id)?'Unflag question':'Flag for review','flag')+button('Next','enext')+'</div><div class="row toolbar">'+button('Clear answer','clear')+button('Submit exam','submit','primary')+'</div><p class="meta">Filled buttons are answered. Gold outlines mark flagged questions.</p><div class="jump" aria-label="Question navigation">'+e.ids.map((id,i)=>'<button data-jump="'+i+'" class="'+(e.answers[id]!==undefined?'answered ':'')+(e.flags.includes(id)?'flagged ':'')+(i===state.examIndex?'current':'')+'" aria-label="Question '+(i+1)+(e.answers[id]!==undefined?', answered':'')+(e.flags.includes(id)?', flagged':'')+'">'+(i+1)+'</button>').join('')+'</div></section>';
 $('#star').onclick=()=>{toggleStar(q.id);render();};
 document.querySelectorAll('[data-option]').forEach(b=>b.onclick=()=>{e.answers[q.id]=+b.dataset.option;persist();render();});
 $('#eprev').disabled=state.examIndex===0;$('#enext').disabled=state.examIndex===99;
 $('#eprev').onclick=()=>{state.examIndex--;render();};$('#enext').onclick=()=>{state.examIndex++;render();};
 $('#flag').onclick=()=>{e.flags=e.flags.includes(q.id)?e.flags.filter(id=>id!==q.id):[...e.flags,q.id];persist();render();};
 $('#clear').onclick=()=>{delete e.answers[q.id];persist();render();};
 $('#submit').onclick=()=>{const left=100-Object.keys(e.answers).length;if(confirm('Submit this exam? '+left+' questions are unanswered.'))finishExam();};
 document.querySelectorAll('[data-jump]').forEach(b=>b.onclick=()=>{state.examIndex=+b.dataset.jump;render();window.scrollTo(0,0);});
 tick();
}
function finishExam(){
 const e=saved.active;if(!e)return;
 const result={...e,finished:Date.now(),score:e.ids.filter(id=>e.answers[id]===all[id].correct).length};
 for(const id of e.ids){const picked=e.answers[id];saved.answers[id]={picked:picked??null,correct:picked===all[id].correct};}
 saved.history.unshift(result);saved.history=saved.history.slice(0,10);saved.active=null;state.result=result;state.tab='exam';persist();render();
}
function tick(){
 const e=saved.active;if(!e)return;
 if(Date.now()>=e.deadline){finishExam();return;}
 const el=$('#timer');if(el){const sec=Math.ceil((e.deadline-Date.now())/1000);el.textContent=Math.floor(sec/60)+':'+String(sec%60).padStart(2,'0');}
}
function renderResult(r){
 $('#app').innerHTML='<h1>Exam results</h1><section class="panel"><span class="score">'+r.score+' / 100</span><p>Unanswered questions count as incorrect. Review each explanation below.</p><table><thead><tr><th>Chapter</th><th>Correct</th></tr></thead><tbody>'+bank.chapters.map(c=>{
  const list=r.ids.filter(id=>all[id].chapter===c.id);return '<tr><td>'+c.id+' · '+escapeHTML(c.title)+'</td><td>'+list.filter(id=>r.answers[id]===all[id].correct).length+' / '+list.length+'</td></tr>';
 }).join('')+'</tbody></table><div class="toolbar">'+button('Review incorrect questions','reviewWrong','primary')+button('New exam','newexam')+'</div></section>'+r.ids.map((id,i)=>{
  const q=all[id],p=r.answers[id];return '<details><summary>'+ (i+1)+'. '+(p===q.correct?'Correct':'Review')+' · '+escapeHTML(q.stem)+'</summary><button data-star="'+q.id+'" class="star '+(saved.stars.includes(q.id)?'starred':'')+'" aria-pressed="'+saved.stars.includes(q.id)+'">'+(saved.stars.includes(q.id)?'★ Starred':'☆ Star question')+'</button><p>Your answer was '+(p==null?'unanswered':String.fromCharCode(65+p)+'. '+escapeHTML(q.options[p]))+'.</p>'+q.options.map((o,j)=>'<p>'+String.fromCharCode(65+j)+'. '+escapeHTML(o)+'</p>').join('')+feedback(q,p)+'</details>';
 }).join('');
 $('#reviewWrong').onclick=()=>openReview(r.ids.filter(id=>r.answers[id]!==all[id].correct));
 document.querySelectorAll('[data-star]').forEach(b=>b.onclick=()=>{
  toggleStar(b.dataset.star);
  const selected=saved.stars.includes(b.dataset.star);
  b.textContent=selected?'★ Starred':'☆ Star question';
  b.setAttribute('aria-pressed',String(selected));
  b.classList.toggle('starred',selected);
 });
 $('#newexam').onclick=()=>{state.result=null;render();};
}
function renderProgress(){
 $('#app').innerHTML='<h1>Your progress</h1><div class="row toolbar">'+button('Review incorrect questions','progressWrong','primary')+button('Review starred questions','progressStars')+'</div><section class="panel"><table><thead><tr><th>Chapter</th><th>Attempted</th><th>Latest correct</th><th>Quiz covered</th></tr></thead><tbody>'+bank.chapters.map(c=>{
  const list=bank.practice.filter(q=>q.chapter===c.id),done=list.filter(q=>saved.answers[q.id]);
  return '<tr><td>'+c.id+' · '+escapeHTML(c.title)+'</td><td>'+done.length+' / '+list.length+'</td><td>'+done.filter(q=>saved.answers[q.id].correct).length+'</td><td>'+done.filter(q=>q.kind==='Textbook quiz').length+' / 10</td></tr>';
 }).join('')+'</tbody></table></section><h2>Exam history</h2>'+saved.history.map((r,i)=>'<section class="panel row between"><span>'+new Date(r.finished).toLocaleString()+' · '+r.score+'/100</span><button data-history="'+i+'">Review attempt</button></section>').join('')+(!saved.history.length?'<p>No completed exams yet.</p>':'')+button('Reset final study progress','reset','danger');
 $('#progressWrong').onclick=()=>openReview();
 $('#progressStars').onclick=()=>{openReview();state.filter='starred';render();};
 document.querySelectorAll('[data-history]').forEach(b=>b.onclick=()=>{state.tab='exam';state.result=saved.history[+b.dataset.history];render();});
 $('#reset').onclick=()=>{if(confirm('Delete all progress, exam history, and any active exam for this final study site?')){saved={version:1,answers:{},history:[],stars:[],active:null};state.result=null;persist();render();}};
}
function renderHelp(){
 $('#app').innerHTML='<h1>Sources and corrections</h1><section class="panel"><h2>Textbook first</h2><p>Kathy Schwalbe, <em>Information Technology Project Management</em>, ninth edition, ISBN 9781337101356. All 70 end-of-chapter Quick Quiz questions are included, ten per chapter. Wording is retained, with line wrapping, missing underline blanks, and PDF minus-sign extraction repaired. Printed page references appear after checking an answer.</p><p>The supplied Chapter 7–13 lecture PDFs were cross-checked for topic coverage. The supplied <em>Final Exam Sample</em> guided the original final’s calculations and scenarios. The 100-question final has no exact question repeats from the chapter practice sets. It has study weighting and a default 90-minute timer that you can change.</p><p>Extra chapter practice includes original questions retained from the previous site’s final-topic and Chapters 7–8 sets. The new package covers Chapters 7–13 throughout.</p></section><section class="panel"><h2>Assigned-edition cautions</h2><p><strong>Chapter 12, Quiz 1.</strong> The printed key selects B, Devices, while the chapter discussion identifies communications services as the largest spending category. Grading follows the printed key and explains the inconsistency.</p><p><strong>Chapter 9, Quiz 10.</strong> The printed key selects confrontation. The book describes this as problem solving or win/win, and discusses collaboration separately.</p><p><strong>Chapter 10, Quiz 2.</strong> Body language is the printed-key answer in its face-to-face discussion. Its scope should not be generalized to all factual communication.</p><p><strong>Process names.</strong> Some quiz items retain older “controlling” wording. The sixth-edition framework used here includes Monitor Communications and Monitor Stakeholder Engagement. Chapter 11 lists seven risk processes, including Implement Risk Responses, despite an introductory reference to six.</p><p><strong>Historical facts.</strong> Spending rankings, government examples, and dated software or social-media examples reflect the assigned edition’s period.</p><p><strong>Professor sample.</strong> Its supplier-failure reserve item depends on whether the risk was anticipated. Identified risks use contingency reserves. Unforeseen in-scope work uses management reserves. The new final makes the relevant conditions explicit.</p></section><section class="panel"><h2>Using the site</h2><p>Chapter practice provides immediate feedback after you check an answer. Star any question to save it for later. The Review questions tab combines chapter practice and completed-exam questions, with filters for incorrect, unanswered, and starred items. Filters also work inside each chapter. The progress page tracks your latest answer for each practice question.</p><p>Start a sample final to practice all 100 MCQs. You may change answers, flag questions, and jump between them. The timer continues while the page is closed and submits when you return after the deadline. Closing the browser cannot submit in the background. You can review explanations after submission.</p><p>Progress stays in this browser on this site address. Local-file progress and GitHub Pages progress are separate. The final study site uses its own storage key.</p></section>';
}
document.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>go(b.dataset.tab));
setInterval(tick,1000);
if(saved.active)state.tab='exam';
render();
