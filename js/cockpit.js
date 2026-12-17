import {modules} from "./data.js";

const KEY="skillforge-state-v2";
const readState=()=>{try{return JSON.parse(localStorage.getItem(KEY)||"{}")}catch{return {}}};
const activeTab=()=>document.querySelector('[data-tab][aria-current="page"]')?.dataset.tab||location.hash.slice(2)||"path";
const snippets=[
'const player = "Coder";\nconst level = 1;\n// Ready to compile...',
'if (score >= 50) {\n  return "pass";\n}',
'function calculateTotal(price, quantity) {\n  return price * quantity;\n}',
'const selected = numbers.filter(n => n > 10);\nreturn selected;\n',
'const heading = document.querySelector("h1");\nheading.textContent = "Hello";',
'function summarizeTasks(tasks) {\n  // Ship a tested result\n}'
];
function updateHud(){
 const state=readState(),xp=Number.isFinite(state.xp)?state.xp:0,level=Math.floor(xp/500)+1;
 const levelNode=document.querySelector("#hud-level"),xpNode=document.querySelector("#hud-xp"),streakNode=document.querySelector("#hud-streak");
 if(levelNode)levelNode.textContent="LVL "+level;
 if(xpNode)xpNode.textContent=xp.toLocaleString()+" XP";
 if(streakNode)streakNode.textContent=(state.streak||0)+"d STREAK 🔥";
}
function decoratePath(){
 const list=document.querySelector(".module-list");if(!list)return;
 const state=readState(),done=Array.isArray(state.completedModules)?state.completedModules.length:0;
 list.style.setProperty("--completed-count",done);list.style.setProperty("--completed-progress",(done/6*100)+"%");
 if(!list.previousElementSibling?.classList.contains("path-terminal")){
  const terminal=document.createElement("div");terminal.className="path-terminal";
  terminal.innerHTML='<code>~/tracks/javascript-core/'+String(state.activeModule||1).padStart(2,"0")+'-'+(modules[(state.activeModule||1)-1]?.title||"variables").toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"")+'</code><span>01—06 / CORE PIPELINE</span>';
  list.before(terminal);
 }
 list.querySelectorAll(".module-card").forEach((card,index)=>{
  const module=modules[index];if(!module)return;
  const doneNow=state.completedModules?.includes(module.id),active=!doneNow&&module.id===(state.activeModule||1);
  const status=card.querySelector(".status-tag");
  if(active&&status){if(status.textContent!=="● IN PROGRESS")status.textContent="● IN PROGRESS";status.classList.add("module-status-live")}
  if(!doneNow&&module.id>(state.completedModules?.length||0)+1&&status){const lockLabel="LOCKED // REQ "+String(module.id-1).padStart(2,"0");if(status.textContent!==lockLabel)status.textContent=lockLabel}
  if(active&&!card.querySelector(".module-preview")){
   const preview=document.createElement("pre");preview.className="module-preview";preview.setAttribute("aria-label","Starter code preview");
   preview.textContent=snippets[module.id-1];card.querySelector(".module-info")?.append(preview);
  }
  const meta=card.querySelector(".module-meta");if(meta&&!meta.querySelector(".xp-tag")){const xp=document.createElement("span");xp.className="tag xp-tag";xp.textContent="+"+module.xp+" XP";meta.append(xp)}
  const cta=card.querySelector(".module-cta .button.primary");
  if(active&&cta){const label='Practice this module <span aria-hidden="true">→</span> <kbd>↵</kbd>';if(cta.innerHTML!==label)cta.innerHTML=label}
 });
}
function decorateEditors(){
 document.querySelectorAll("textarea.code-editor").forEach(editor=>{
  if(editor.parentElement?.classList.contains("editor-shell"))return;
  const shell=document.createElement("div");shell.className="editor-shell";
  const gutter=document.createElement("div");gutter.className="editor-gutter";gutter.setAttribute("aria-hidden","true");
  const paint=()=>{const lines=Math.max(1,editor.value.split("\n").length);gutter.textContent=Array.from({length:lines},(_,i)=>String(i+1)).join("\n")};
  editor.before(shell);shell.append(gutter,editor);paint();
  editor.addEventListener("input",paint);editor.addEventListener("scroll",()=>{gutter.scrollTop=editor.scrollTop});
  const runButton=document.querySelector(editor.id==="lesson-code"?"#lesson-run":"#challenge-run");if(runButton&&!runButton.querySelector("kbd"))runButton.insertAdjacentHTML("beforeend",' <kbd>⌘↵</kbd>');
 });
}
function runActiveModule(){
 if(activeTab()!=="path")return;
 const state=readState(),id=state.activeModule||1;
 document.querySelector('[data-module="'+id+'"]:not(:disabled)')?.click();
}
document.addEventListener("keydown",event=>{
 const target=event.target instanceof Element?event.target:null;
 const editorId=target?.id||"";
 document.documentElement.dataset.lastEditorKey=[editorId,event.key,event.code,event.ctrlKey,event.metaKey].join("|");
 if((editorId==="lesson-code"||editorId==="challenge-code")&&(event.key==="Enter"||event.code==="Enter"||event.keyCode===13)&&(event.ctrlKey||event.metaKey||event.getModifierState?.("Control")||event.getModifierState?.("Meta"))){
  event.preventDefault();event.stopPropagation();
  const run=document.querySelector(editorId==="lesson-code"?"#lesson-run":"#challenge-run");document.documentElement.dataset.lastEditorRun=[Boolean(run),Boolean(run&&!run.disabled),typeof run?.onclick==="function"].join("|");if(typeof run?.onclick==="function")run.onclick.call(run,new MouseEvent("click",{bubbles:true,cancelable:true}));else run?.click();return;
 }
 if(event.altKey||event.ctrlKey||event.metaKey)return;
 const typing=target&&(target.matches("input,textarea,select,[contenteditable=true]")||target.closest("dialog"));
 if(!typing&&["1","2","3","4"].includes(event.key)){
  event.preventDefault();const tabs=["path","arena","stats","curriculum"];location.hash="#/"+tabs[Number(event.key)-1];
 }
 if(!typing&&activeTab()==="path"&&(event.key==="Enter"||event.key==="/")){event.preventDefault();runActiveModule()}
},true);
const observer=new MutationObserver(()=>{updateHud();decoratePath();decorateEditors()});
observer.observe(document.querySelector("#app"),{childList:true,subtree:true});
window.addEventListener("storage",updateHud);
window.addEventListener("hashchange",updateHud);
updateHud();decoratePath();decorateEditors();
