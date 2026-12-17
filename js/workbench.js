const snippets = [
'const player = "Coder";\nconst level = 1;\n// Ready to compile...',
'if (score >= 50) {\n  return "pass";\n}',
'function calculateTotal(price, quantity) {\n  return price * quantity;\n}',
'const selected = numbers.filter(n => n > 10);\nreturn selected;',
'const heading = document.querySelector("h1");\nheading.textContent = "Hello";',
'function summarizeTasks(tasks) {\n  // Ship a tested result\n}'
];
const esc = value => String(value).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
function snippetMarkup(value) {
  const tokenPattern = /(\/\/.*|"(?:\\\\.|[^"\\\\])*"|'(?:\\\\.|[^'\\\\])*'|\\b(?:const|let|function|return|if)\\b|\\b\\d+\\b)/g;
  return String(value).split("\n").map((line,index) => {
    let html = "";
    let cursor = 0;
    for (const match of line.matchAll(tokenPattern)) {
      const token = match[0];
      const start = match.index;
      html += esc(line.slice(cursor, start));
      const safeToken = esc(token);
      if (token.startsWith("//")) html += '<span class="syntax-comment">' + safeToken + '</span>';
      else if (token.startsWith('"') || token.startsWith("'")) html += '<span class="syntax-string">' + safeToken + '</span>';
      else if (/^\\d+$/.test(token)) html += '<span class="syntax-number">' + safeToken + '</span>';
      else html += '<span class="syntax-key">' + safeToken + '</span>';
      cursor = start + token.length;
    }
    html += esc(line.slice(cursor));
    return '<span class="snippet-line"><i>'+(index+1)+'</i><code>'+html+'</code></span>';
  }).join("");
}
export function workbenchMarkup(state, modules, tracks, unlockedModuleIds, progressPercent, drafts={}) {
  const completed=state.completedModules||[];
  const unlocked=unlockedModuleIds(state);
  const activeId=state.activeModule||1;
  const active=modules.find(m=>m.id===activeId)||modules[0];
  const result=(state.moduleResults||{})[active.id];
  const passed=Boolean(result&&result.kind==="skillforge-result"&&result.results?.length&&result.results.every(t=>t.passed));
  const options=tracks.map(t=>'<option value="'+t.id+'" '+(t.id===state.track?'selected':'')+'>'+esc(t.name)+' · '+t.status+'</option>').join("");
  const nodes=modules.map(m=>{
    const done=completed.includes(m.id),available=unlocked.includes(m.id),selected=m.id===active.id;
    const badge=done?"✓":available?(selected?"◉":"○"):"🔒";
    const status=done?"PASSED":available?(selected?"ACTIVE":"READY"):"LOCKED // REQ "+String(m.id-1).padStart(2,"0");
    return '<button type="button" class="module-node '+(done?"done":selected?"active":available?"ready":"locked")+'" data-module="'+m.id+'" '+(!available&&!done?"disabled":"")+'><span class="node-index">'+String(m.id).padStart(2,"0")+'</span><span class="node-copy"><strong>'+esc(m.title)+'</strong><small>'+esc(m.tag)+' · '+m.time+'M · +'+m.xp+' XP</small></span><span class="node-status">'+badge+'</span><small class="node-lock">'+status+'</small></button>';
  }).join("");
  const tests=active.tests.map((t,i)=>{
    const item=result?.results?.[i],ok=Boolean(item?.passed);
    return '<div class="verify-item '+(item?(ok?"passed":"failed"):"pending")+'"><span>'+(item?(ok?"✓":"×"):"○")+'</span><p>'+esc(t.name)+'</p><b>'+(item?(ok?"PASS":"FAIL"):"PENDING")+'</b></div>';
  }).join("");
  const resultRows=result?.results?.map(t=>'<div class="test-row '+(t.passed?"pass":"fail")+'"><span>'+(t.passed?"✓":"×")+' '+esc(t.name)+'</span><strong>'+(t.passed?"PASS":"FAIL")+'</strong></div>').join("")||"";
  const logs=result?.logs?.length?esc(result.logs.join("\n")):result?(passed?"All test cases passed.":"Review the failed checks and run again."):"Run your code to inspect console output and automated checks.";
  const testPercent=result?.results?.length?Math.round(result.results.filter(t=>t.passed).length/result.results.length*100):0;
  const doneCount=completed.length,percent=progressPercent(state),xp=Number(state.xp)||0;
  const readiness=[{name:"Foundations",ids:[1,2]},{name:"Control Flow & Logic",ids:[3,4]},{name:"DOM & Shipped App",ids:[5,6]}].map(item=>({name:item.name,value:Math.round(item.ids.filter(id=>completed.includes(id)).length/item.ids.length*100)}));
  const ring=2*Math.PI*43,offset=ring-(ring*percent/100);
  const stageBuild=Boolean(result),stageShip=completed.includes(active.id);
  const snippet=snippetMarkup(snippets[active.id-1]);
  const code=esc(drafts[active.id]||active.starter);
  const trackPicker='<div class="track-select-wrap"><label for="track-select">ACTIVE TRACK</label><select class="track-select" id="track-select">'+options+'</select></div>';
  return '<div class="workbench-intro"><span class="eyebrow">YOUR LEARNING PATH</span><h1>Pick up where you left off</h1><p>Build JavaScript fluency one verified module at a time.</p></div><div class="workbench-grid">'+
    '<aside class="learning-pane"><div class="pane-heading"><div><span class="eyebrow">CORE PIPELINE</span><h2>Learning Path</h2></div><span class="pane-count">'+doneCount+'/6</span></div>'+trackPicker+
    '<div class="module-rail-list">'+nodes+'</div>'+
    '<div class="overall-progress"><div class="progress-copy"><strong>'+doneCount+' of 6 modules complete</strong><b class="progress-value">'+percent+'%</b></div><div class="progress-track"><div class="progress-fill" style="width:'+percent+'%"></div></div><small>'+(percent===100?"Core path shipped. Keep building.":"One focused lesson at a time. Keep the streak alive.")+'</small></div></aside>'+
    '<section class="center-workbench" id="lesson-workbench" aria-label="Active lesson workbench">'+
      '<section class="panel lesson-brief"><div class="stepper"><div class="step done"><span>01</span><b>Concept</b></div><i></i><div class="step '+(stageBuild?"done":"active")+'"><span>02</span><b>Build</b></div><i></i><div class="step '+(stageShip?"done":"")+'"><span>03</span><b>Ship</b></div></div>'+
      '<div class="brief-heading"><div><span class="eyebrow">~/tracks/javascript-core/'+String(active.id).padStart(2,"0")+'-'+active.title.toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"")+'</span><h1 id="lesson-title">'+esc(active.title)+'</h1><p>'+esc(active.concept)+'</p></div><span class="reward-chip">+'+active.xp+' XP</span></div>'+
      '<div class="lesson-takeaways">'+active.takeaways.map(x=>'<span>↳ '+esc(x)+'</span>').join("")+'</div>'+
      '<div class="active-snippet"><div class="snippet-head"><span>STARTER PREVIEW</span><span>JAVASCRIPT · '+active.time+' MIN</span></div>'+snippet+'</div></section>'+
      '<section class="panel code-workbench"><div class="workbench-labels"><span>‹ / › CODE</span><span>LOCAL EDITOR · CTRL / CMD + ENTER</span></div><div class="editor-shell"><div class="editor-gutter" aria-hidden="true">'+active.starter.split("\n").map((_,i)=>i+1).join("\n")+'</div><textarea class="code-editor" id="lesson-code" spellcheck="false" autocapitalize="off" autocomplete="off">'+code+'</textarea></div>'+
      '<div class="editor-actions"><button class="button secondary" id="lesson-reset-code" type="button">Reset starter</button><button class="button primary" id="lesson-run" type="button">Run &amp; Verify <kbd>↵</kbd></button></div>'+
      '<div class="output-panel"><div class="output-head"><span>◉ LIVE OUTPUT &amp; TESTS</span><span id="lesson-test-count">'+(result?(result.results?.filter(test=>test.passed).length||0)+"/"+(result.results?.length||active.tests.length)+" PASSED":"NOT RUN")+'</span></div><pre class="console" id="lesson-console" aria-live="polite">'+logs+'</pre><div class="test-results" id="lesson-results">'+resultRows+'</div>'+
      '<div id="lesson-complete-slot">'+(passed&&!completed.includes(active.id)?'<div class="success-note">✓ All '+active.tests.length+' checks passed. Module ready to complete.</div><button class="button primary complete-module" id="module-finish" type="button">+ Complete Module &amp; Unlock Next →</button>':completed.includes(active.id)?'<p class="success-note">✓ Module completed — proof saved.</p>':"")+'</div></div></section></section>'+
    '<aside class="telemetry-pane"><section class="panel verify-card"><div class="pane-heading"><div><span class="eyebrow">QUALITY GATE</span><h2>Verification</h2></div><span class="verify-fraction">'+(result?result.results.filter(t=>t.passed).length:0)+'/'+active.tests.length+'</span></div><p class="telemetry-subtitle">Pass every requirement to ship this module.</p><div class="verify-list">'+tests+'</div><div class="verify-progress"><div><span>TEST COVERAGE</span><b>'+testPercent+'%</b></div><div class="progress-track"><div class="progress-fill" style="width:'+testPercent+'%"></div></div></div></section>'+
    '<section class="panel learner-stats"><div class="pane-heading"><div><span class="eyebrow">LEARNER TELEMETRY</span><h2>Progress</h2></div></div><div class="telemetry-stats"><div><b>'+doneCount+'</b><span>Modules passed</span></div><div><b>'+(state.solvedChallenges||[]).length+'</b><span>Challenges solved</span></div><div><b>'+(state.streak||0)+'d 🔥</b><span>Current streak</span></div><div><b>'+xp.toLocaleString()+'</b><span>Total XP</span></div></div></section>'+
    '<section class="panel readiness-card"><div class="pane-heading"><div><span class="eyebrow">SKILL SIGNAL</span><h2>Readiness score</h2></div></div><div class="mastery-ring"><svg viewBox="0 0 108 108" role="img" aria-label="'+percent+' percent module mastery"><circle cx="54" cy="54" r="43" class="ring-track"/><circle cx="54" cy="54" r="43" class="ring-value" stroke-dasharray="'+ring+'" stroke-dashoffset="'+offset+'"/></svg><div><strong>'+xp+'</strong><span>/ 950 XP</span><small>'+doneCount+' / 6 modules</small></div></div><div class="readiness-bars">'+readiness.map(item=>'<div><div><span>'+item.name+'</span><b>'+item.value+'%</b></div><div class="progress-track"><div class="progress-fill" style="width:'+item.value+'%"></div></div></div>').join("")+'</div><a class="daily-rep" href="#/arena"><span><b>Daily rep</b><small>Recommended challenge</small></span><strong>+35 XP BONUS ↗</strong></a></section></aside></div>';
}
