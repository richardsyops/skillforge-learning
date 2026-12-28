import test from "node:test";
import {modules} from "../js/data.js";
import assert from "node:assert/strict";
import {createStore,STORAGE_KEY,THEME_KEY,completeModule,progressPercent,unlockedModuleIds,solveChallenge,refreshAchievements,touchStreak,normalizeState,freshState} from "../js/store.js";
class MemoryStorage{constructor(){this.data=new Map()}getItem(key){return this.data.has(key)?this.data.get(key):null}setItem(key,value){this.data.set(key,String(value))}removeItem(key){this.data.delete(key)}}
test("module progression unlocks the next module and updates progress",()=>{
 let state=freshState();
 state=completeModule(state,1);state=completeModule(state,2);state=completeModule(state,3);
 assert.deepEqual(state.completedModules,[1,2,3]);assert.equal(state.activeModule,4);assert.equal(progressPercent(state),50);assert.ok(unlockedModuleIds(state).includes(4));assert.ok(!unlockedModuleIds(state).includes(5));
});
test("locked modules cannot be completed out of sequence",()=>{
 const state=freshState();
 assert.deepEqual(completeModule(state,4),state);
});
test("completing a module awards XP once and unlocks its badge",()=>{
 let state=freshState();
 state=completeModule(state,1);const once=state.xp;state=completeModule(state,1);
 assert.equal(once,100);assert.equal(state.xp,100);assert.ok(state.unlockedAchievements.includes("first-variable"));
});
test("challenge rewards are unique and achievement rules update",()=>{
 let state=freshState();
 state=solveChallenge(state,"array-filter",35);state=solveChallenge(state,"array-filter",35);
 assert.deepEqual(state.solvedChallenges,["array-filter"]);assert.equal(state.xp,35);assert.ok(state.unlockedAchievements.includes("challenge-starter"));
});
test("unknown challenge IDs cannot award XP",()=>{
 const state=freshState();
 assert.deepEqual(solveChallenge(state,"not-a-real-challenge",999),state);
});
test("localStorage persistence restores learning progress",()=>{
 const storage=new MemoryStorage();const store=createStore(storage);
 store.set(state=>completeModule(state,1));const restored=createStore(storage);
 assert.deepEqual(restored.getState().completedModules,[1]);assert.equal(restored.getState().xp,100);assert.ok(storage.getItem(STORAGE_KEY));
});
test("theme preference persists separately and survives a fresh store",()=>{
 const storage=new MemoryStorage();const store=createStore(storage);store.setTheme("light");
 const restored=createStore(storage);restored.hydrateTheme();
 assert.equal(restored.getState().theme,"light");assert.equal(storage.getItem(THEME_KEY),"light");
});
test("achievement refresh does not duplicate unlocked badges",()=>{
 let state={...freshState(),completedModules:[1],activeModule:2,xp:100,streak:1,lastActiveDate:"2026-12-14",unlockedAchievements:["first-variable"]};
 state=refreshAchievements(state);assert.equal(state.unlockedAchievements.filter(id=>id==="first-variable").length,1);
});
test("daily streak increments on the next local day and resets after a gap",()=>{
 const prior={...freshState(),streak:3,lastActiveDate:"2026-12-13"};
 const next=touchStreak(prior,new Date(2026,11,14,12,0,0));
 assert.equal(next.streak,4);assert.equal(next.lastActiveDate,"2026-12-14");
 const same=touchStreak(next,new Date(2026,11,14,18,0,0));assert.equal(same.streak,4);
 const gap=touchStreak(next,new Date(2026,11,16,12,0,0));assert.equal(gap.streak,1);
});
test("saved state is normalized against known modules, challenges and badges",()=>{
 const state=normalizeState({
  completedModules:[1,1,999,2],
  activeModule:6,
  solvedChallenges:["array-filter","unknown"],
  unlockedAchievements:["first-variable","fake-badge"],
  xp:12.8,
  streak:-4,
  lastActiveDate:"not-a-date",
  attempts:{"module-1":3,"module-99":900,"challenge-array-filter":2,"challenge-word-count":-1},
  theme:"neon",
  track:"unknown",
  bannerDismissed:"yes"
 });
 assert.deepEqual(state.completedModules,[1,2]);
 assert.equal(state.activeModule,3);
 assert.deepEqual(state.solvedChallenges,["array-filter"]);
 assert.deepEqual(state.unlockedAchievements,["first-variable"]);
 assert.equal(state.xp,12);
 assert.equal(state.streak,0);
 assert.equal(state.lastActiveDate,null);
 assert.deepEqual(state.attempts,{"module-1":3,"challenge-array-filter":2});
 assert.equal(state.theme,"dark");
 assert.equal(state.track,"javascript");
 assert.equal(state.bannerDismissed,false);
});
test("duplicate module IDs do not unlock later modules",()=>{
 const state=normalizeState({completedModules:[1,1,1,1,1],activeModule:6});
 assert.deepEqual(state.completedModules,[1]);
 assert.equal(state.activeModule,2);
 assert.deepEqual(unlockedModuleIds(state),[1,2]);
});
test("malformed state roots and attempt arrays fall back safely",()=>{
 assert.deepEqual(normalizeState(null),freshState());
 const state=normalizeState({completedModules:[],attempts:[1,2],solvedChallenges:[],unlockedAchievements:[]});
 assert.deepEqual(state.attempts,{});
});

test("valid local activity dates survive state normalization",()=>{
 const state=normalizeState({...freshState(),lastActiveDate:"2026-12-14"});
 assert.equal(state.lastActiveDate,"2026-12-14");
});

test("verified workbench results survive state normalization",()=>{
 const module=modules.find(item=>item.id===3);
 const result={kind:"skillforge-result",results:module.tests.map(item=>({name:item.name,passed:true,actual:"ok"})),logs:["All checks passed."]};
 const state=normalizeState({...freshState(),moduleResults:{"3":result}});
 assert.deepEqual(state.moduleResults["3"],result);
});
test("unknown or malformed workbench results are discarded",()=>{
 const state=normalizeState({...freshState(),moduleResults:{"99":{kind:"skillforge-result",results:[],logs:[]},"3":{kind:"skillforge-result",results:[],logs:[]}}});
 assert.deepEqual(state.moduleResults,{});
});


test("module five teaches the string operations its assessment actually verifies",()=>{
 const lesson=modules.find(module=>module.id===5);
 assert.equal(lesson.title,"Strings & Text");
 assert.match(lesson.concept,/trim/);
 assert.equal(lesson.tests.length,3);
});

test("legacy DOM Builder achievement unlock migrates to String Crafter",()=>{
 const state=normalizeState({...freshState(),unlockedAchievements:["dom-builder"]});
 assert.deepEqual(state.unlockedAchievements,["string-crafter"]);
});
