import {cpSync,existsSync,mkdirSync,rmSync} from "node:fs";
const required=["index.html","css/style.css","js/data.js","js/store.js","js/runner.js","js/app.js"];
for(const file of required){if(!existsSync(file))throw new Error("Missing build input: "+file)}
rmSync("dist",{recursive:true,force:true});mkdirSync("dist",{recursive:true});
for(const file of ["index.html","css","js"]){cpSync(file,"dist/"+file,{recursive:true})}
console.log("Production build created in dist/.");
