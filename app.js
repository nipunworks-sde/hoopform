const $=id=>document.getElementById(id), v=$('v');
let stream, recorder, blob, url, timer, facing='environment';
const say=t=>$('msg').textContent=t;
$('code').value=localStorage.getItem('code')||'';

function stopCamera(){stream?.getTracks().forEach(t=>t.stop());stream=null;v.srcObject=null;$('flip').hidden=true}
async function openCamera(){
  stopCamera();
  try{stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:facing},audio:false})}
  catch{return say('Camera unavailable. Allow camera access, or upload a video.')}
  v.hidden=false;v.controls=false;v.srcObject=stream;v.play();
  $('flip').hidden=false;$('rec').textContent='Start recording';say('');
}
$('flip').onclick=()=>{facing=facing==='user'?'environment':'user';openCamera()};
$('rec').onclick=()=>{
  if(recorder?.state==='recording')return recorder.stop();
  if(!stream)return openCamera();
  const parts=[];
  recorder=new MediaRecorder(stream);
  recorder.ondataavailable=e=>parts.push(e.data);
  recorder.onstop=()=>{clearTimeout(timer);const b=new Blob(parts,{type:recorder.mimeType});stopCamera();$('rec').textContent='Record again';use(b)};
  recorder.start();$('flip').hidden=true;$('rec').textContent='Stop recording';
  timer=setTimeout(()=>recorder.state==='recording'&&recorder.stop(),8000);
};
$('file').onchange=e=>{const f=e.target.files[0];if(!f)return;if(recorder?.state==='recording')recorder.stop();stopCamera();$('rec').textContent='Record a shot';setTimeout(()=>use(f),100)};
function use(b){
  blob=b;if(url)URL.revokeObjectURL(url);url=URL.createObjectURL(b);
  v.srcObject=null;v.src=url;v.hidden=false;v.controls=true;$('go').disabled=false;$('out').textContent='';say('');
}

const once=(el,ev)=>new Promise((ok,no)=>{const t=setTimeout(()=>no(new Error('Could not read this video.')),8000);el.addEventListener(ev,()=>{clearTimeout(t);ok()},{once:true})});
async function frames(){
  const m=document.createElement('video');m.muted=true;m.playsInline=true;m.preload='auto';
  const ready=once(m,'loadeddata');m.src=url;m.load();await ready;
  if(!isFinite(m.duration)){const d=once(m,'durationchange');m.currentTime=1e7;await d}
  const len=m.duration;
  if(len>10)throw new Error('Trim the video to one shot (under 10 seconds).');
  const c=document.createElement('canvas'),s=Math.min(1,640/Math.max(m.videoWidth,m.videoHeight));
  c.width=m.videoWidth*s;c.height=m.videoHeight*s;
  const out=[];
  for(let i=0;i<16;i++){
    const t=len*(i+.5)/16,seek=once(m,'seeked');m.currentTime=t;await seek;
    c.getContext('2d').drawImage(m,0,0,c.width,c.height);
    out.push({t:+t.toFixed(2),data:c.toDataURL('image/jpeg',.7).split(',')[1]});
  }
  return out;
}
function card(title,lines){
  const a=document.createElement('article'),h=document.createElement('h2');h.textContent=title;a.append(h);
  lines.forEach(l=>{const p=document.createElement('p');p.textContent=l;a.append(p)});$('out').append(a);
}
$('go').onclick=async()=>{
  $('go').disabled=true;$('out').textContent='';say('Analysing your shot…');
  localStorage.setItem('code',$('code').value);
  try{
    const r=await fetch('/api/analyze',{method:'POST',headers:{'Content-Type':'application/json'},
      body:JSON.stringify({code:$('code').value,hand:$('hand').value,frames:await frames()})});
    const d=await r.json().catch(()=>({error:'Server error. Try again.'}));
    if(!r.ok)throw new Error(d.error);
    say('');
    card('Summary',[d.summary]);
    if(d.good?.length)card('What you do well',d.good);
    d.fixes?.forEach(f=>card(f.issue,['Fix: '+f.fix,'Physics: '+f.physics,'Drill: '+f.drill]));
  }catch(e){say(e.message)}
  $('go').disabled=!blob;
};
