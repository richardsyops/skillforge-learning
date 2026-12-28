import { achievements, challenges, modules } from "./data.js";
export const STORAGE_KEY = "skillforge-state-v2";
export const THEME_KEY = "skillforge-theme-v2";

export function freshState(){
 return {completedModules:[],activeModule:1,solvedChallenges:[],xp:0,streak:0,lastActiveDate:null,unlockedAchievements:[],theme:"dark",bannerDismissed:false,attempts:{},track:"javascript",createdAt:new Date().toISOString()};
}

export function safeParse(value){
 try{return JSON.parse(value)}catch{return null}
}

export function normalizeState(raw){
 const base=freshState();
 if(!raw||typeof raw!=="object"||Array.isArray(raw))return base;

 const validModuleIds=modules.map(module=>module.id);
 const validChallengeIds=challenges.map(challenge=>challenge.id);
 const validAchievementIds=achievements.map(achievement=>achievement.id);
 const completedModules=Array.isArray(raw.completedModules)
  ?[...new Set(raw.completedModules.filter(id=>validModuleIds.includes(id)))].sort((a,b)=>a-b)
  :[];
 const maxUnlocked=Math.min(modules.length,completedModules.length+1);
 const activeModule=Number.isInteger(raw.activeModule)&&raw.activeModule>=1&&raw.activeModule<=maxUnlocked
  ?raw.activeModule
  :maxUnlocked;
 const solvedChallenges=Array.isArray(raw.solvedChallenges)
  ?[...new Set(raw.solvedChallenges.filter(id=>validChallengeIds.includes(id)))]
  :[];
 const achievementAliases={"dom-builder":"string-crafter"};
 const unlockedAchievements=Array.isArray(raw.unlockedAchievements)
  ?[...new Set(raw.unlockedAchievements.map(id=>achievementAliases[id]||id).filter(id=>validAchievementIds.includes(id)))]
  :[];
 const validAttemptKeys=new Set([
  ...modules.map(module=>"module-"+module.id),
  ...challenges.map(challenge=>"challenge-"+challenge.id)
 ]);
 const attempts={};
 if(raw.attempts&&typeof raw.attempts==="object"&&!Array.isArray(raw.attempts)){
  Object.entries(raw.attempts).forEach(([key,count])=>{
   if(validAttemptKeys.has(key)&&Number.isInteger(count)&&count>=0)attempts[key]=count;
  });
 }
 const moduleResults={};
 if(raw.moduleResults&&typeof raw.moduleResults==="object"&&!Array.isArray(raw.moduleResults)){
  Object.entries(raw.moduleResults).forEach(([id,result])=>{
   const module=modules.find(item=>String(item.id)===id);
   if(!module||!result||typeof result!=="object"||Array.isArray(result))return;
   const logs=Array.isArray(result.logs)?result.logs.filter(line=>typeof line==="string").slice(0,100):[];
   if(result.kind==="skillforge-result"&&Array.isArray(result.results)&&result.results.length===module.tests.length&&result.results.every((item,index)=>item&&typeof item.name==="string"&&item.name===module.tests[index].name&&typeof item.passed==="boolean"&&(item.actual===undefined||typeof item.actual==="string")&&(item.error===undefined||typeof item.error==="string"))){
    moduleResults[id]={kind:"skillforge-result",results:result.results.map(item=>({name:item.name,passed:item.passed,...(typeof item.actual==="string"?{actual:item.actual}:{}),...(typeof item.error==="string"?{error:item.error}:{})})),logs};
   }else if(["skillforge-error","skillforge-timeout"].includes(result.kind)&&typeof result.error==="string"){
    moduleResults[id]={kind:result.kind,error:result.error.slice(0,500),logs};
   }
  });
 }

 return {
  ...base,
  completedModules,
  activeModule,
  solvedChallenges,
  xp:Number.isFinite(raw.xp)?Math.max(0,Math.floor(raw.xp)):0,
  streak:Number.isInteger(raw.streak)?Math.max(0,raw.streak):0,
  lastActiveDate:typeof raw.lastActiveDate==="string"&&/^\d{4}-\d{2}-\d{2}$/.test(raw.lastActiveDate)?raw.lastActiveDate:null,
  unlockedAchievements,
  theme:raw.theme==="light"?"light":"dark",
  bannerDismissed:raw.bannerDismissed===true,
  attempts,
  moduleResults,
  track:["javascript","dom","typescript"].includes(raw.track)?raw.track:"javascript",
  createdAt:typeof raw.createdAt==="string"&&!Number.isNaN(Date.parse(raw.createdAt))?raw.createdAt:base.createdAt,
  ...(typeof raw.lastAttemptPassed==="boolean"?{lastAttemptPassed:raw.lastAttemptPassed}:{})
 };
}

export function progressPercent(state){
 return Math.round(state.completedModules.length/modules.length*100);
}

export function unlockedModuleIds(state){
 return modules.filter(module=>module.id<=Math.min(modules.length,state.completedModules.length+1)).map(module=>module.id);
}

export function touchStreak(state,date=new Date()){
 const dateKey=value=>value.getFullYear()+"-"+String(value.getMonth()+1).padStart(2,"0")+"-"+String(value.getDate()).padStart(2,"0");
 const today=dateKey(date);
 if(state.lastActiveDate===today)return state;
 const yesterday=new Date(date);
 yesterday.setDate(yesterday.getDate()-1);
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
 const module=modules.find(item=>item.id===moduleId);
 if(!module)return state;
 const next={...state,completedModules:[...state.completedModules,moduleId].sort((a,b)=>a-b),activeModule:Math.min(modules.length,moduleId+1),xp:state.xp+module.xp};
 return refreshAchievements(touchStreak(next));
}

export function solveChallenge(state,challengeId,xp){
 if(!challenges.some(challenge=>challenge.id===challengeId)||state.solvedChallenges.includes(challengeId))return state;
 const challenge=challenges.find(item=>item.id===challengeId);
 const reward=Number.isFinite(xp)&&xp>=0?Math.floor(xp):challenge.xp;
 return refreshAchievements(touchStreak({...state,solvedChallenges:[...state.solvedChallenges,challengeId],xp:state.xp+reward}));
}

export function recordAttempt(state,key,passed){
 return {...state,attempts:{...state.attempts,[key]:(state.attempts[key]||0)+1},lastAttemptPassed:passed===true};
}

export function resetProgress(){
 return freshState();
}

export function createStore(storage=globalThis.localStorage){
 let state=normalizeState(safeParse(storage?.getItem(STORAGE_KEY)));
 const listeners=new Set();
 const persist=()=>{try{storage?.setItem(STORAGE_KEY,JSON.stringify(state))}catch(error){void error;}};
 const notify=()=>listeners.forEach(fn=>fn(state));
 return {
  getState:()=>state,
  subscribe(fn){listeners.add(fn);return()=>listeners.delete(fn)},
  set(next){state=normalizeState(typeof next==="function"?next(state):next);persist();notify();return state},
  update(fn){return this.set(fn)},
  reset(){state=freshState();persist();notify()},
  setTheme(theme){state={...state,theme:theme==="light"?"light":"dark"};try{storage?.setItem(THEME_KEY,state.theme)}catch(error){void error;}persist();notify()},
  hydrateTheme(){try{const theme=storage?.getItem(THEME_KEY);if(theme)state={...state,theme:theme==="light"?"light":"dark"}}catch(error){void error;}return state.theme},
  dismissBanner(){state={...state,bannerDismissed:true};persist();notify()}
 };
}
