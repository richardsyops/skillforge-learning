import { achievements, modules } from "./data.js";
export const STORAGE_KEY = "skillforge-state-v2";
export const THEME_KEY = "skillforge-theme-v2";
export function freshState(){
 return {completedModules:[],activeModule:1,solvedChallenges:[],xp:0,streak:0,lastActiveDate:null,unlockedAchievements:[],theme:"dark",bannerDismissed:false,attempts:{},track:"javascript",createdAt:new Date().toISOString()};
}
export function safeParse(value){try{return JSON.parse(value)}catch{return null}}
export function normalizeState(raw){
 const base=freshState();if(!raw||typeof raw!=="object")return base;
 const validIds=modules.map(m=>m.id);
 const completed=Array.isArray(raw.completedModules)?raw.completedModules.filter(id=>validIds.includes(id)):base.completedModules;
 const solved=Array.isArray(raw.solvedChallenges)?raw.solvedChallenges.filter(id=>typeof id==="string"):[];
 const maxUnlocked=Math.min(6,completed.length+1);
 const active=Number.isInteger(raw.activeModule)&&raw.activeModule>=1&&raw.activeModule<=maxUnlocked?raw.activeModule:maxUnlocked;
 return {...base,...raw,completedModules:[...new Set(completed)].sort((a,b)=>a-b),solvedChallenges:[...new Set(solved)],activeModule:active,xp:Number.isFinite(raw.xp)?Math.max(0,raw.xp):0,streak:Number.isInteger(raw.streak)?Math.max(0,raw.streak):0,unlockedAchievements:Array.isArray(raw.unlockedAchievements)?raw.unlockedAchievements:[],attempts:raw.attempts&&typeof raw.attempts==="object"?raw.attempts:{},theme:raw.theme==="light"?"light":"dark",bannerDismissed:Boolean(raw.bannerDismissed),track:["javascript","dom","typescript"].includes(raw.track)?raw.track:"javascript"};
}
export function progressPercent(state){return Math.round(state.completedModules.length/modules.length*100)}
export function unlockedModuleIds(state){return modules.filter(m=>m.id<=Math.min(6,state.completedModules.length+1)).map(m=>m.id)}
export function touchStreak(state,date=new Date()){
 const dateKey=value=>value.getFullYear()+"-"+String(value.getMonth()+1).padStart(2,"0")+"-"+String(value.getDate()).padStart(2,"0");const today=dateKey(date);if(state.lastActiveDate===today)return state;
 const yesterday=new Date(date);yesterday.setDate(yesterday.getDate()-1);
 const streak=state.lastActiveDate===dateKey(yesterday)?state.streak+1:1;
 return {...state,streak,lastActiveDate:today};
}
export function refreshAchievements(state){
 const unlocked=new Set(state.unlockedAchievements);
 for(const badge of achievements){if(badge.test(state))unlocked.add(badge.id)}
 return {...state,unlockedAchievements:[...unlocked]};
}
export function completeModule(state,moduleId){
 if(!unlockedModuleIds(state).includes(moduleId)||state.completedModules.includes(moduleId))return state;
 const module=modules.find(m=>m.id===moduleId);
 const next={...state,completedModules:[...state.completedModules,moduleId].sort((a,b)=>a-b),activeModule:Math.min(6,moduleId+1),xp:state.xp+module.xp};
 return refreshAchievements(touchStreak(next));
}
export function solveChallenge(state,challengeId,xp){
 if(state.solvedChallenges.includes(challengeId))return state;
 return refreshAchievements(touchStreak({...state,solvedChallenges:[...state.solvedChallenges,challengeId],xp:state.xp+xp}));
}
export function recordAttempt(state,key,passed){return {...state,attempts:{...state.attempts,[key]:(state.attempts[key]||0)+1},lastAttemptPassed:passed};}
export function resetProgress(){return freshState()}
export function createStore(storage=globalThis.localStorage){
 let state=normalizeState(safeParse(storage?.getItem(STORAGE_KEY)));
 const listeners=new Set();
 const persist=()=>{try{storage?.setItem(STORAGE_KEY,JSON.stringify(state))}catch(error){void error;}};
 const notify=()=>listeners.forEach(fn=>fn(state));
 return {getState:()=>state,subscribe(fn){listeners.add(fn);return()=>listeners.delete(fn)},set(next){state=normalizeState(typeof next==="function"?next(state):next);persist();notify();return state},update(fn){return this.set(fn)},reset(){state=freshState();persist();notify()},setTheme(theme){state={...state,theme:theme==="light"?"light":"dark"};try{storage?.setItem(THEME_KEY,state.theme)}catch(error){void error;}persist();notify()},dismissBanner(){state={...state,bannerDismissed:true};persist();notify()},hydrateTheme(){try{const theme=storage?.getItem(THEME_KEY);if(theme)state={...state,theme}}catch(error){void error;}return state.theme}};
}
