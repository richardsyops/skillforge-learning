// Learner code runs in an opaque-origin iframe with a restrictive CSP, never in the app window.
export function runSandboxed(code,tests,{timeout=1800}={}){
 return new Promise(resolve=>{
  const frame=document.createElement("iframe");frame.setAttribute("sandbox","allow-scripts");frame.title="Isolated JavaScript test runner";frame.hidden=true;
  const payload=JSON.stringify({code:String(code),tests});
  frame.srcdoc=`<!doctype html><meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline' 'unsafe-eval'; connect-src 'none'; img-src 'none'; style-src 'none';"><script>
  const input=${payload};
  const equal=(a,b)=>{try{return JSON.stringify(a)===JSON.stringify(b)}catch{return false}};
  try{
    const fn=new Function("return ("+input.code.replace(/^\\s*function\\s+/, "function ").replace(/^\\s*const\\s+/, "const ")+")")();
    const results=input.tests.map(test=>{try{const actual=fn(...test.args);return {name:test.name,passed:equal(actual,test.expected),actual:JSON.stringify(actual)}}catch(error){return {name:test.name,passed:false,error:String(error)}}});
    parent.postMessage({kind:"skillforge-result",results},"*");
  }catch(error){parent.postMessage({kind:"skillforge-error",error:String(error)},"*")}
  <\/script>`;
  let done=false;const finish=result=>{if(done)return;done=true;clearTimeout(timer);window.removeEventListener("message",receive);frame.remove();resolve(result)};
  const receive=event=>{if(event.source!==frame.contentWindow||!event.data||!String(event.data.kind).startsWith("skillforge-"))return;finish(event.data)};
  const timer=setTimeout(()=>finish({kind:"skillforge-timeout",error:"Execution timed out. Check for an infinite loop."}),timeout);
  window.addEventListener("message",receive);document.body.append(frame);
 });
}
