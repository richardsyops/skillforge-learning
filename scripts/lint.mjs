import {readdirSync} from "node:fs";
import {spawnSync} from "node:child_process";
import {join} from "node:path";
const files=readdirSync("js").filter(file=>file.endsWith(".js")).map(file=>join("js",file));
let failed=false;
for(const file of files){const result=spawnSync(process.execPath,["--check",file],{encoding:"utf8"});if(result.status!==0){failed=true;process.stderr.write(result.stderr||result.stdout);}}
if(failed)process.exit(1);
console.log("Lint passed: all application JavaScript modules parse cleanly.");
