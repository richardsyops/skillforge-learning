import {modules,tracks,challenges,achievements} from "./data.js";
import {createStore,progressPercent,unlockedModuleIds,completeModule,solveChallenge,recordAttempt,refreshAchievements} from "./store.js";
import {runSandboxed} from "./runner.js";

const store=createStore();store.hydrateTheme();
const app=document.querySelector("#app");
const $=selector=>document.querySelector(selector);
const escapeHtml=value=>String(value).replace(/[&<>"']/g,char=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[char]));
let activeChallenge=challenges[0].id;
let openLessonId=null;
let toastTimer;
function toast(message){let node=$(".toast");if(!node){node=document.createElement("div");node.className="toast";node.setAttribute("role","status");document.body.append(node)}node.textContent=message;clearTimeout(toastTimer);toastTimer=setTimeout(()=>node.remove(),2600)}
function openDialog(id){const dialog=document.getElementById(id);if(dialog&&!dialog.open)dialog.showModal()}
function closeDialog(id){const dialog=document.getElementById(id);if(dialog?.open)dialog.close()}
function currentRoute(){return location.hash.startsWith("#/")?location.hash.slice(2).split("?")[0]:"path"}
function pageHead(kicker,title,subtitle,actions=""){return `<header class="page-head"><div><span class="eyebrow">${kicker}</span><h1>${title}</h1><p>${subtitle}</p></div><div class="page-actions">${actions}</div></header>`}
function progressBlock(state){const percent=progressPercent(state);return `<section class="progress-card"><div class="progress-copy"><strong>${state.completedModules.length} of 6 modules complete</strong><span>Keep moving. Every passed lesson adds to your proof of work.</span></div><div class="progress-value">${percent}%</div><div class="progress-track"><div class="progress-fill" style="width:${percent}%"></div></div></section>`}
function renderPath(state){
 const unlocked=unlockedModuleIds(state);
 const options=tracks.map(track=>"<option value=\""+track.id+"\" "+(track.id===state.track?"selected":"")+">"+track.name+" · "+track.status+"</option>").join("");
 const picker="<div class=\"track-row\"><div><label for=\"track-select\">LEARNING TRACK</label><div class=\"track-note\">JavaScript Core is active. Bonus tracks are previews.</div></div><select class=\"track-select\" id=\"track-select\">"+options+"</select></div>";
 if(state.track!=="javascript"){
  const selected=tracks.find(track=>track.id===state.track)||tracks[0];
  const topics=state.track==="dom"?["DOM selection and traversal","Browser events and forms","Accessible interface patterns","Local storage and state"]:["Type annotations and inference","Union types and narrowing","Interfaces and object shapes","Generics and reusable contracts"];
  app.innerHTML=pageHead("BONUS TRACK PREVIEW",selected.name,selected.description)+picker+"<section class=\"panel\"><span class=\"eyebrow\">COMING AFTER JAVASCRIPT CORE</span><h2 style=\"margin-top:8px\">"+selected.name+" curriculum preview</h2><p>This track is selectable as a preview. Its lessons and assessments will be published as a separate learning wave.</p><div class=\"curriculum-list\">"+topics.map((topic,index)=>"<div class=\"curriculum-item\"><span class=\"curriculum-num\">"+String(index+1).padStart(2,"0")+"</span><div><h3>"+escapeHtml(topic)+"</h3><p>Planned lesson · Not yet assessed</p></div><span class=\"status-tag\">PREVIEW</span></div>").join("")+"</div><button class=\"button primary\" id=\"return-core\">Return to JavaScript Core →</button></section>";
  $("#track-select").addEventListener("change",event=>store.set(s=>({...s,track:event.target.value})));
  $("#return-core").onclick=()=>store.set(s=>({...s,track:"javascript"}));
  return;
 }
 const cards=modules.map(module=>{
  const done=state.completedModules.includes(module.id),available=unlocked.includes(module.id),active=!done&&available;
  const status=done?"Completed":active?"In progress":"Locked";
  const cta=done?"<button class=\"button secondary\" data-module=\""+module.id+"\">Review lesson ↗</button>":active?"<button class=\"button primary\" data-module=\""+module.id+"\">Practice this module →</button>":"<button class=\"button secondary\" disabled>Locked</button>";
  return "<article class=\"module-card "+(done?"completed":active?"active":"locked")+"\"><div class=\"module-index\">"+(done?"✓":String(module.id).padStart(2,"0")+(available?"":" 🔒"))+"</div><div class=\"module-info\"><h3>"+escapeHtml(module.title)+"</h3><p>"+escapeHtml(module.summary)+"</p><div class=\"module-meta\"><span class=\"tag\">"+module.tag+"</span><span class=\"time-tag\">~"+module.time+" mins</span><span class=\"status-tag\">"+status+"</span></div></div><div class=\"module-cta\"><span class=\"status-line\">"+(done?"Ready to review":active?"Next up":"Complete the previous module")+"</span>"+cta+"</div></article>";
 }).join("");
 app.innerHTML=pageHead("YOUR LEARNING PATH","Pick up where you left off","Build your JavaScript foundation one practical module at a time.")+progressBlock(state)+picker+"<div class=\"module-list\">"+cards+"</div><div class=\"path-footer\"><p>Ready for an extra rep? Standalone challenges are optional and earn additional XP.</p><a class=\"button outline\" href=\"#/arena\">Enter challenge arena →</a></div>";
 app.querySelectorAll("[data-module]").forEach(button=>button.addEventListener("click",()=>openLesson(Number(button.dataset.module))));
 $("#track-select").addEventListener("change",event=>store.set(s=>({...s,track:event.target.value})));
}
function openLesson(id){
 openLessonId=id;
 const state=store.getState();const module=modules.find(item=>item.id===id);if(!module)return;
 if(!unlockedModuleIds(state).includes(id)&&!state.completedModules.includes(id)){toast("Complete the previous module to unlock this lesson.");return}
 if(!state.completedModules.includes(id)&&state.activeModule!==id)store.set(s=>({...s,activeModule:id}));
 $("#lesson-number").textContent="MODULE "+String(id).padStart(2,"0")+" · "+module.tag;
 $("#lesson-title").textContent=module.title;
 $("#lesson-content").innerHTML=`<div class="lesson-layout"><section><p class="concept-copy">${escapeHtml(module.concept)}</p><h3 class="eyebrow">KEY TAKEAWAYS</h3><ul class="takeaway-list">${module.takeaways.map(item=>`<li>${escapeHtml(item)}</li>`).join("")}</ul><div class="lesson-example">${escapeHtml(module.solution)}</div><p class="muted">Estimated time: ~${module.time} minutes · Reward: ${module.xp} XP</p></section><section><div class="editor-label"><span>YOUR JAVASCRIPT</span><span>ISOLATED TEST RUNNER</span></div><textarea class="code-editor" id="lesson-code" spellcheck="false" autocapitalize="off" autocomplete="off">${escapeHtml(module.starter)}</textarea><div class="button-row"><button class="button secondary" id="lesson-reset-code">Reset starter</button><button class="button primary" id="lesson-run">Run tests</button></div><div class="editor-label"><span>TEST RESULTS</span><span id="lesson-test-count">NOT RUN</span></div><div class="console" id="lesson-console" aria-live="polite">Your test output will appear here.</div><div class="test-results" id="lesson-results"></div><div id="lesson-complete-slot"></div></section></div>`;
 $("#lesson-reset-code").onclick=()=>{$("#lesson-code").value=module.starter;$("#lesson-console").textContent="Starter code restored.";$("#lesson-results").innerHTML="";$("#lesson-complete-slot").innerHTML=""};
 $("#lesson-run").onclick=async()=>{const button=$("#lesson-run");button.disabled=true;$("#lesson-console").textContent="Running in a restricted iframe…";$("#lesson-results").innerHTML="";$("#lesson-complete-slot").innerHTML="";const result=await runSandboxed($("#lesson-code").value,module.tests);button.disabled=false;const passed=result.kind==="skillforge-result"&&result.results.every(test=>test.passed);store.set(s=>recordAttempt(s,"module-"+id,passed));showTestResult(result,module.tests,"lesson");if(passed){store.set(s=>completeModule(s,id));$("#lesson-complete-slot").innerHTML=`<p class="success-note">All checks passed. ${state.completedModules.includes(id)?"This module is already complete.":"Module complete — "+module.xp+" XP earned."}</p><button class="button primary" id="module-finish">${id===6?"Finish learning path":"Complete Module & Unlock Next →"}</button>`;$("#module-finish").onclick=()=>{closeDialog("lesson-modal");if(id<6)openLesson(id+1);else{location.hash="#/stats";toast("Final project shipped. You completed the JavaScript Core path.")}}}};
 openDialog("lesson-modal");
 if(!state.completedModules.includes(id)&&state.activeModule!==id)store.set(s=>({...s,activeModule:id}));
}
function showTestResult(result,tests,kind){
 const prefix=kind==="lesson"?"lesson":"challenge";const consoleNode=$("#"+prefix+"-console");const resultsNode=$("#"+prefix+"-results");const count=$("#"+prefix+"-test-count");
 if(result.kind==="skillforge-timeout"){consoleNode.textContent=result.error;count.textContent="TIMEOUT";return}
 if(result.kind!=="skillforge-result"){consoleNode.textContent=result.error||"Could not run this code. Check the function syntax.";count.textContent="ERROR";return}
 const passed=result.results.filter(test=>test.passed).length;count.textContent=passed+"/"+tests.length+" PASSED";const logs=(result.logs||[]).join("\n");consoleNode.textContent=(logs?logs+"\n\n":"")+(passed===tests.length?"All test cases passed.":passed+" of "+tests.length+" checks passed. Review the failing cases.");
 resultsNode.innerHTML=result.results.map(test=>`<div class="test-row ${test.passed?"pass":"fail"}"><span>${test.passed?"✓":"×"} ${escapeHtml(test.name)}</span><strong>${test.passed?"PASS":"FAIL"}</strong></div>`).join("");
}
function renderArena(state){
 const chosen=challenges.find(challenge=>challenge.id===activeChallenge)||challenges[0];activeChallenge=chosen.id;
 const list=challenges.map(challenge=>`<button class="challenge-pick ${challenge.id===chosen.id?"active":""}" data-challenge="${challenge.id}"><strong>${escapeHtml(challenge.title)}</strong><span>${challenge.level.toUpperCase()} · ${challenge.topic.toUpperCase()} · ${challenge.xp} XP</span></button>`).join("");
 app.innerHTML=pageHead("PRACTICE ARENA","Code Challenge Arena","Short, focused problems. Pass the tests to add a new skill to your record.",`<span class="track-chip">${state.solvedChallenges.length} / ${challenges.length} solved</span>`)+`<div class="arena-layout"><aside><div class="challenge-list">${list}</div></aside><section class="panel challenge-main"><div class="eyebrow">${chosen.level.toUpperCase()} · ${chosen.topic.toUpperCase()} · +${chosen.xp} XP</div><h2 style="margin-top:7px">${escapeHtml(chosen.title)}</h2><p class="challenge-prompt">${escapeHtml(chosen.prompt)}</p><div class="editor-label"><span>EDITOR</span><span>JAVASCRIPT</span></div><textarea class="code-editor" id="challenge-code" spellcheck="false">${escapeHtml(chosen.starter)}</textarea><div class="button-row"><button class="button secondary" id="challenge-hint">Show hint</button><button class="button secondary" id="challenge-reset">Reset code</button><button class="button primary" id="challenge-run">Run tests</button></div><div class="hint-box hidden" id="challenge-hint-box">${escapeHtml(chosen.hint)}</div><div class="editor-label"><span>CONSOLE</span><span id="challenge-test-count">NOT RUN</span></div><div class="console" id="challenge-console" aria-live="polite">Your output and test summary will appear here.</div><div class="test-results" id="challenge-results"></div><div id="challenge-success"></div></section></div>`;
 app.querySelectorAll("[data-challenge]").forEach(button=>button.onclick=()=>{activeChallenge=button.dataset.challenge;renderArena(store.getState())});
 $("#challenge-hint").onclick=()=>$("#challenge-hint-box").classList.toggle("hidden");
 $("#challenge-reset").onclick=()=>{$("#challenge-code").value=chosen.starter;$("#challenge-console").textContent="Starter code restored."};
 $("#challenge-run").onclick=async()=>{const button=$("#challenge-run");button.disabled=true;$("#challenge-console").textContent="Running in a restricted iframe…";$("#challenge-results").innerHTML="";$("#challenge-success").innerHTML="";const result=await runSandboxed($("#challenge-code").value,chosen.tests);button.disabled=false;const passed=result.kind==="skillforge-result"&&result.results.every(test=>test.passed);store.set(s=>recordAttempt(s,"challenge-"+chosen.id,passed));showTestResult(result,chosen.tests,"challenge");if(passed){const before=store.getState();store.set(s=>solveChallenge(s,chosen.id,chosen.xp));const newlySolved=!before.solvedChallenges.includes(chosen.id);$("#challenge-success").innerHTML=`<p class="success-note">${newlySolved?"Challenge passed — "+chosen.xp+" XP earned.":"Already solved. Your original XP remains unchanged."}</p>`;if(newlySolved)toast("Challenge solved. XP and achievements updated.");}else toast("Not quite. Use the failing tests to guide your next attempt.")};
}
function renderStats(state){
 const badgeCards=achievements.map(badge=>{const unlocked=state.unlockedAchievements.includes(badge.id);return `<article class="badge-card ${unlocked?"unlocked":"locked"}"><div class="badge-icon">${unlocked?"✓":badge.icon}</div><h3>${badge.name}</h3><p>${badge.description}</p><small>${unlocked?"UNLOCKED":badge.rule}</small></article>`}).join("");
 app.innerHTML=pageHead("YOUR PROGRESS","Achievements & Stats","A record of the work you have completed. Every metric comes from your saved learning state.",`<button class="button primary" id="share-profile-inline">Share public profile ↗</button>`)+`<div class="stat-grid"><div class="stat-card"><span>Modules completed</span><strong>${state.completedModules.length}<small> / 6</small></strong><small>${progressPercent(state)}% of JavaScript Core</small></div><div class="stat-card"><span>Challenges solved</span><strong>${state.solvedChallenges.length}</strong><small>Unique arena challenges</small></div><div class="stat-card"><span>Total XP</span><strong>${state.xp.toLocaleString()}</strong><small>Earned by passing tests</small></div><div class="stat-card"><span>Current streak</span><strong>${state.streak}</strong><small>Consecutive active days</small></div></div><div class="page-head"><div><span class="eyebrow">MILESTONES</span><h1 style="font-size:23px">Achievement collection</h1><p>${state.unlockedAchievements.length} of ${achievements.length} badges unlocked.</p></div></div><div class="badge-grid">${badgeCards}</div><section class="panel" style="margin-top:16px"><h2>Shareable proof of work</h2><p>Your public profile is a read-only snapshot of this browser's progress. It does not verify identity or certify skills.</p><button class="button secondary" id="share-profile-bottom">Create profile link →</button></section>`;
 $("#share-profile-inline").onclick=()=>openProfile();$("#share-profile-bottom").onclick=()=>openProfile();
}
function renderCurriculum(state){
 app.innerHTML=pageHead("JAVASCRIPT CORE","Curriculum","Six practical modules from first values to a shipped mini-project.")+progressBlock(state)+`<div class="curriculum-list">${modules.map(module=>{const done=state.completedModules.includes(module.id),locked=!unlockedModuleIds(state).includes(module.id)&&!done;return `<article class="curriculum-item"><div class="curriculum-num">${String(module.id).padStart(2,"0")}</div><div><h3>${module.title} ${done?"✓":""}</h3><p>${module.summary} · ${module.time} mins · ${module.xp} XP</p><p style="margin-top:5px">${module.takeaways.map(escapeHtml).join(" · ")}</p></div>${locked?"<span class='status-tag'>LOCKED</span>":`<a href="#/lesson/${module.id}" data-lesson-link="${module.id}">${done?"REVIEW":"OPEN LESSON"} ↗</a>`}</article>`}).join("")}</div>`;
 app.querySelectorAll("[data-lesson-link]").forEach(link=>link.onclick=event=>{event.preventDefault();openLesson(Number(link.dataset.lessonLink))});
}
function profileSnapshot(state){return {name:"SkillForge Learner",track:"JavaScript Core",modules:state.completedModules.map(id=>modules.find(m=>m.id===id).title),challenges:state.solvedChallenges.map(id=>challenges.find(c=>c.id===id)?.title).filter(Boolean),projects:state.completedModules.includes(6)?["Task Summary Utility"]:[],xp:state.xp,streak:state.streak,badges:state.unlockedAchievements.map(id=>achievements.find(a=>a.id===id)?.name).filter(Boolean),createdAt:new Date().toISOString(),note:"Self-reported browser progress snapshot; not a verified credential."}}
function encodeProfile(value){const bytes=encodeURIComponent(JSON.stringify(value));return btoa(unescape(bytes))}
function decodeProfile(value){try{return JSON.parse(decodeURIComponent(escape(atob(value))))}catch{return null}}
function openProfile(){
 const state=store.getState(),snapshot=profileSnapshot(state);
 $("#profile-preview").innerHTML=profileMarkup(snapshot);
 $("#share-profile").onclick=async()=>{const url=location.origin+location.pathname+"?proof="+encodeURIComponent(encodeProfile(snapshot));const opened=window.open(url,"_blank","noopener,noreferrer");try{await navigator.clipboard.writeText(url);toast(opened?"Profile opened and link copied.":"Link copied. Pop-up blocking may prevent the preview tab.")}catch{window.prompt("Copy your public profile URL:",url)}};
 openDialog("profile-modal");
}
function profileMarkup(snapshot){
 return `<section class="profile-card"><div class="profile-top"><strong>SkillForge Learner</strong><span class="status-tag">READ ONLY</span></div><p class="muted">JavaScript Core · Proof-of-work snapshot</p><div class="profile-metrics"><div><b>${snapshot.modules.length}/6</b><span>MODULES</span></div><div><b>${snapshot.challenges.length}</b><span>CHALLENGES</span></div><div><b>${snapshot.xp}</b><span>XP</span></div></div><h3 class="eyebrow" style="margin-top:15px">COMPLETED MODULES</h3><p class="muted">${snapshot.modules.length?snapshot.modules.map(escapeHtml).join(" · "):"No modules completed yet."}</p><h3 class="eyebrow">CHALLENGES SOLVED</h3><p class="muted">${snapshot.challenges.length?snapshot.challenges.map(escapeHtml).join(" · "):"No arena challenges solved yet."}</p><h3 class="eyebrow">SHIPPED MINI-PROJECTS</h3><p class="muted">${(snapshot.projects||[]).length?snapshot.projects.map(escapeHtml).join(" · "):"Complete the final mini project to add your first shipped item."}</p><div class="profile-skills">${snapshot.badges.map(b=>`<span>${escapeHtml(b)}</span>`).join("")}</div></section><p class="modal-note">${escapeHtml(snapshot.note)}</p>`;
}
function renderPublicProfile(){
 const snapshot=decodeProfile(new URLSearchParams(location.search).get("proof")||"");
 document.body.classList.add("public-profile");
 if(!snapshot){app.innerHTML=pageHead("PUBLIC PROFILE","Profile link unavailable","This proof-of-work snapshot is missing or malformed.")+`<a class="button secondary" href="/">Return to SkillForge</a>`;return}
 document.querySelector(".product-banner")?.classList.add("hidden");document.querySelector(".tabs")?.classList.add("hidden");document.querySelector(".footer")?.classList.add("hidden");
 app.innerHTML=pageHead("PUBLIC PROOF OF WORK","JavaScript learning record","A read-only snapshot shared from SkillForge.")+profileMarkup(snapshot)+`<p class="muted">This page displays locally recorded progress. It is not an identity check, proctored assessment or accredited certification.</p><a class="button secondary" href="/">Explore SkillForge →</a>`;
}
function render(){
 const state=store.getState();document.documentElement.dataset.theme=state.theme;
 $("#theme-toggle").textContent=state.theme==="dark"?"☼":"☾";
 $("#product-banner").classList.toggle("hidden",state.bannerDismissed);
 document.querySelectorAll("[data-tab]").forEach(tab=>{if(tab.dataset.tab===currentRoute())tab.setAttribute("aria-current","page");else tab.removeAttribute("aria-current")});
 const route=currentRoute();
 if(new URLSearchParams(location.search).has("proof")){renderPublicProfile();return}
 if(route.startsWith("lesson/")){renderCurriculum(state);const id=Number(route.split("/")[1]);if(!$("#lesson-modal").open||openLessonId!==id)openLesson(id);return}
 if(route==="arena")renderArena(state);else if(route==="stats")renderStats(state);else if(route==="curriculum")renderCurriculum(state);else renderPath(state);
}
store.subscribe(render);
window.addEventListener("hashchange",render);
$("#theme-toggle").onclick=()=>store.setTheme(store.getState().theme==="dark"?"light":"dark");
$("#banner-dismiss").onclick=()=>store.dismissBanner();
$("#how-open").onclick=()=>openDialog("how-modal");
$("#profile-open").onclick=openProfile;
$("#reset-demo").onclick=()=>openDialog("reset-modal");
$("#confirm-reset").onclick=()=>{const theme=store.getState().theme;store.reset();store.setTheme(theme);closeDialog("reset-modal");toast("Demo progress reset. Start again from module 01.")};
document.querySelectorAll("[data-close]").forEach(button=>button.addEventListener("click",()=>closeDialog(button.dataset.close)));
document.querySelectorAll("dialog").forEach(dialog=>dialog.addEventListener("click",event=>{if(event.target===dialog)dialog.close()}));
if(!location.hash)location.hash="#/path";
render();
