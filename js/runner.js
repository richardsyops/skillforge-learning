// Learner code runs in an opaque-origin iframe with a restrictive CSP.
// Results use a transferred MessagePort that learner code cannot access or spoof.
export function runSandboxed(code,tests,{timeout=1800}={}){
 return new Promise(resolve=>{
  const frame=document.createElement("iframe");frame.setAttribute("sandbox","allow-scripts");frame.title="Isolated JavaScript test runner";frame.hidden=true;
  frame.srcdoc=`<!doctype html><meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline' 'unsafe-eval'; connect-src 'none'; img-src 'none'; style-src 'none'; form-action 'none'; base-uri 'none'; object-src 'none';"><script>
  (() => {
   const receiveInit = event => {
    if (event.source !== parent || !event.ports || !event.ports[0]) return;
    window.removeEventListener("message", receiveInit);
    const port = event.ports[0];
    const sendResult = port.postMessage.bind(port);
    port.onmessage = message => {
     const input = message.data;
     const equal = (a,b) => { if (Object.is(a,b)) return true; if (a === null || b === null || typeof a !== "object" || typeof b !== "object") return false; if (Array.isArray(a) !== Array.isArray(b)) return false; const ak = Object.keys(a).sort(), bk = Object.keys(b).sort(); return ak.length === bk.length && ak.every((key,index) => key === bk[index] && equal(a[key],b[key])); };
     const logs = [];
     const safeConsole = {log:(...values)=>logs.push(values.map(value=>typeof value==="string"?value:JSON.stringify(value)).join(" ")),warn:(...values)=>logs.push("WARN: "+values.join(" ")),error:(...values)=>logs.push("ERROR: "+values.join(" "))};
     try {
      const fn = new Function("console","return (" + input.code + ")")(safeConsole);
      if (typeof fn !== "function") throw new Error("Your submission must define a function.");
      const results = input.tests.map(test => {
       try { const actual = fn(...test.args); return {name:test.name,passed:equal(actual,test.expected),actual:JSON.stringify(actual)}; }
       catch(error) { return {name:test.name,passed:false,error:String(error)}; }
      });
      sendResult({kind:"skillforge-result",results,logs});
     } catch(error) { sendResult({kind:"skillforge-error",error:String(error),logs}); }
    };
    port.start();
   };
   window.addEventListener("message", receiveInit);
  })();
  <\/script>`;
  let done=false;let channel;
  const finish=result=>{if(done)return;done=true;clearTimeout(timer);if(channel){channel.port1.onmessage=null;channel.port1.close()}frame.remove();resolve(result)};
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
