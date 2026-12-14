import test from "node:test";
import assert from "node:assert/strict";
import {createStore,STORAGE_KEY,THEME_KEY,completeModule,progressPercent,unlockedModuleIds,solveChallenge,refreshAchievements,touchStreak} from "../js/store.js";
class MemoryStorage{constructor(){this.data=new Map()}getItem(key){return this.data.has(key)?this.data.get(key):null}setItem(key,value){this.data.set(key,String(value))}removeItem(key){this.data.delete(key)}}
test("module progression unlocks the next module and updates progress",()=>{
 let state={completedModules:[],activeModule:1,xp:0,streak:0,lastActiveDate:null,solvedChallenges:[],unlockedAchievements:[],attempts:{},theme:"dark"};
 state=completeModule(state,1);state=completeModule(state,2);state=completeModule(state,3);
 assert.deepEqual(state.completedModules,[1,2,3]);assert.equal(state.activeModule,4);assert.equal(progressPercent(state),50);assert.ok(unlockedModuleIds(state).includes(4));assert.ok(!unlockedModuleIds(state).includes(5));
});
test("locked modules cannot be completed out of sequence",()=>{
 const state={completedModules:[],activeModule:1,xp:0,streak:0,lastActiveDate:null,solvedChallenges:[],unlockedAchievements:[],attempts:{},theme:"dark"};
 assert.deepEqual(completeModule(state,4),state);
});
test("completing a module awards XP once and unlocks its badge",()=>{
 let state={completedModules:[],activeModule:1,xp:0,streak:0,lastActiveDate:null,solvedChallenges:[],unlockedAchievements:[],attempts:{},theme:"dark"};
 state=completeModule(state,1);const once=state.xp;state=completeModule(state,1);
 assert.equal(once,100);assert.equal(state.xp,100);assert.ok(state.unlockedAchievements.includes("first-variable"));
});
test("challenge rewards are unique and achievement rules update",()=>{
 let state={completedModules:[],activeModule:1,xp:0,streak:0,lastActiveDate:null,solvedChallenges:[],unlockedAchievements:[],attempts:{},theme:"dark"};
 state=solveChallenge(state,"array-filter",35);state=solveChallenge(state,"array-filter",35);
 assert.deepEqual(state.solvedChallenges,["array-filter"]);assert.equal(state.xp,35);assert.ok(state.unlockedAchievements.includes("challenge-starter"));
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
 let state={completedModules:[1],activeModule:2,xp:100,streak:1,lastActiveDate:"2026-12-14",solvedChallenges:[],unlockedAchievements:["first-variable"],attempts:{},theme:"dark"};
 state=refreshAchievements(state);assert.equal(state.unlockedAchievements.filter(id=>id==="first-variable").length,1);
});

test("daily streak increments on the next local day and resets after a gap",()=>{
 const prior={completedModules:[],activeModule:1,solvedChallenges:[],xp:0,streak:3,lastActiveDate:"2026-12-13",unlockedAchievements:[],attempts:{},theme:"dark",bannerDismissed:false,track:"javascript"};
 const next=touchStreak(prior,new Date(2026,11,14,12,0,0));
 assert.equal(next.streak,4);assert.equal(next.lastActiveDate,"2026-12-14");
 const same=touchStreak(next,new Date(2026,11,14,18,0,0));assert.equal(same.streak,4);
 const gap=touchStreak(next,new Date(2026,11,16,12,0,0));assert.equal(gap.streak,1);
});
