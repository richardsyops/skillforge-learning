import {readdirSync} from "node:fs";
const sourceFiles=[];
function walk(path){for(const entry of readdirSync(path,{withFileTypes:true})){const full=path+"/"+entry.name;if(entry.isDirectory()&&!["node_modules","dist",".git"].includes(entry.name))walk(full);else if(/\.tsx?$/.test(entry.name))sourceFiles.push(full)}}
walk(".");
if(sourceFiles.length){console.error("TypeScript sources detected. Add a tsconfig and run tsc for these files.");process.exit(1)}
console.log("Type check: not applicable. SkillForge is intentionally a vanilla JavaScript project with no TypeScript sources; JavaScript syntax is verified by npm run lint.");
