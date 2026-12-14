function iframeBootstrap(){
 const receiveInit=event=>{
  if(event.source!==parent||!event.ports||!event.ports[0])return;
  window.removeEventListener("message",receiveInit);
  const resultPort=event.ports[0];
  const sendResult=resultPort.postMessage.bind(resultPort);
  const token=String(Date.now())+Math.random().toString(36).slice(2);
  const workerSource=[
   "(()=>{",
   "const token="+JSON.stringify(token)+";const sendWorkerMessage=self.postMessage.bind(self);",
   "self.onmessage=event=>{",
   "const input=event.data;const logs=[];",
   "const safeConsole={log:(...values)=>{try{logs.push(values.map(value=>typeof value==='string'?value:JSON.stringify(value)).join(' ').slice(0,500))}catch{logs.push('[unserializable output]')}},warn:(...values)=>logs.push('WARN: '+values.map(String).join(' ').slice(0,500)),error:(...values)=>logs.push('ERROR: '+values.map(String).join(' ').slice(0,500))};",
   "try{",
   "const equal=(a,b)=>{if(Object.is(a,b))return true;if(a===null||b===null||typeof a!=='object'||typeof b!=='object')return false;if(Array.isArray(a)!==Array.isArray(b))return false;const ak=Object.keys(a).sort(),bk=Object.keys(b).sort();return ak.length===bk.length&&ak.every((key,index)=>key===bk[index]&&equal(a[key],b[key]))};",
   "const fn=new Function('console','return ('+input.code+')')(safeConsole);",
   "if(typeof fn!=='function')throw new Error('Your submission must define a function.');",
   "const results=input.tests.map(test=>{try{const actual=fn(...test.args);return {name:test.name,passed:equal(actual,test.expected),actual:JSON.stringify(actual)}}catch(error){return {name:test.name,passed:false,error:String(error)}}});",
   "sendWorkerMessage({token,result:{kind:'skillforge-result',results,logs}});",
   "}catch(error){sendWorkerMessage({token,result:{kind:'skillforge-error',error:String(error),logs}})}",
   "};",
   "try{Object.defineProperty(self,'Worker',{value:undefined});Object.defineProperty(self,'SharedWorker',{value:undefined})}catch{}",
   "})();"
  ].join("\n");
  const blob=new Blob([workerSource],{type:"text/javascript"});
  const workerUrl=URL.createObjectURL(blob);
  const worker=new Worker(workerUrl);
  let finished=false;
  const finish=result=>{
   if(finished)return;
   finished=true;
   worker.terminate();
   URL.revokeObjectURL(workerUrl);
   sendResult(result);
  };
  worker.onmessage=message=>{if(message.data?.token!==token||finished)return;finish(message.data.result)};
  worker.onerror=()=>finish({kind:"skillforge-error",error:"The isolated runner could not execute this submission."});
  resultPort.onmessage=message=>worker.postMessage(message.data);
  resultPort.start();
 };
 window.addEventListener("message",receiveInit);
}
export function runSandboxed(code,tests,{timeout=1800}={}){
 return new Promise(resolve=>{
  const frame=document.createElement("iframe");
  frame.setAttribute("sandbox","allow-scripts");
  frame.title="Isolated JavaScript test runner";
  frame.hidden=true;
  const policy="default-src 'none'; script-src 'unsafe-inline' 'unsafe-eval'; worker-src blob:; connect-src 'none'; img-src 'none'; style-src 'none'; form-action 'none'; base-uri 'none'; object-src 'none';";
  frame.srcdoc="<!doctype html><meta http-equiv=\"Content-Security-Policy\" content=\""+policy+"\"><script>("+iframeBootstrap.toString()+")();</script>";
  let done=false,channel;
  const finish=result=>{
   if(done)return;
   done=true;
   clearTimeout(timer);
   if(channel){channel.port1.onmessage=null;channel.port1.close()}
   frame.remove();
   resolve(result);
  };
  const timer=setTimeout(()=>finish({kind:"skillforge-timeout",error:"Execution timed out. Check for an infinite loop."}),timeout);
  frame.addEventListener("load",()=>{
   if(done)return;
   channel=new MessageChannel();
   channel.port1.onmessage=event=>finish(event.data);
   channel.port1.start();
   frame.contentWindow.postMessage({kind:"skillforge-init"},"*",[channel.port2]);
   channel.port1.postMessage({code:String(code),tests});
  },{once:true});
  document.body.append(frame);
 });
}
