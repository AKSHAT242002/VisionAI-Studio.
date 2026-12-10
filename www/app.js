const $=id=>document.getElementById(id);
const get=(k,d='')=>{try{return localStorage.getItem('vstudio_'+k)||d}catch{return d}};
const set=(k,v)=>{try{localStorage.setItem('vstudio_'+k,v)}catch{}};
let history=JSON.parse(get('history','[]'));
function renderHistory(){ $('history').innerHTML=history.length?history.map((x,i)=>`<div class="item"><b>${escapeHtml(x.prompt.slice(0,130))}</b><div class="muted">${escapeHtml(x.mode)} · ${escapeHtml(x.date)}</div></div>`).join(''):'<p class="muted">Your saved prompts will appear here.</p>'; }
function escapeHtml(s){return String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
$('prompt').addEventListener('input',()=> $('count').textContent=$('prompt').value.length+' / 1800');
$('mode').addEventListener('change',()=>{ $('imageArea').classList.toggle('hidden',$('mode').value!=='i2v'); $('frameArea').classList.toggle('hidden',$('mode').value!=='flf2v'); });
$('settingsBtn').onclick=()=>{$('endpoint').value=get('endpoint');$('token').value=get('token');$('settings').classList.remove('hidden')};
$('closeSettings').onclick=()=> $('settings').classList.add('hidden');
$('saveSettings').onclick=()=>{set('endpoint',$('endpoint').value.trim().replace(/\/$/,''));set('token',$('token').value.trim());$('settings').classList.add('hidden');$('notice').textContent=get('endpoint')?'Backend configured. Test generation when a compatible Wan 2.2 service is running.':'No backend configured. Demo mode only.'};
$('clearHistory').onclick=()=>{history=[];set('history','[]');renderHistory()};
async function fileAsDataUrl(file){return new Promise((resolve,reject)=>{const r=new FileReader();r.onload=()=>resolve(r.result);r.onerror=reject;r.readAsDataURL(file)})}
async function getImageSize(file){return new Promise((resolve,reject)=>{const url=URL.createObjectURL(file),img=new Image();img.onload=()=>{const size={width:img.naturalWidth,height:img.naturalHeight};URL.revokeObjectURL(url);resolve(size)};img.onerror=()=>{URL.revokeObjectURL(url);reject(new Error('Could not read image dimensions.'))};img.src=url})}
function modelSafeSize(width,height,maxSide=1280){
  // Wan workflows generally need dimensions divisible by 16; preserve aspect ratio
  // and cap the longest side to a practical 720p-class size.
  const scale=Math.min(1,maxSide/Math.max(width,height));
  const w=Math.max(256,Math.floor((width*scale)/16)*16);
  const h=Math.max(256,Math.floor((height*scale)/16)*16);
  return {width:w,height:h};
}
$('generateBtn').onclick=async()=>{
 const prompt=$('prompt').value.trim(), endpoint=get('endpoint');
 if(!prompt){$('notice').textContent='Please enter a prompt first.';return}
 if(!endpoint){$('notice').textContent='No Wan 2.2 backend configured. The app cannot generate video on an Android phone by itself.';return}
 const mode=$('mode').value, btn=$('generateBtn');btn.disabled=true;btn.textContent='Submitting…';
 $('status').innerHTML='<div class="statusicon">◌</div><b>Submitting generation job…</b><p>Keep this app open while the request is submitted.</p>';
 try{
  const payload={prompt,mode,aspect_ratio:$('ratio').value,duration_seconds:Number($('duration').value),resolution:$('resolution').value, size_mode:$('resolution').value==='source'?'source':'preset'};
  if(mode==='i2v'){
    const f=$('imageFile').files[0];if(!f)throw new Error('Choose a reference image for image-to-video.');
    payload.image_data_url=await fileAsDataUrl(f);
    const dims=await getImageSize(f);payload.source_width=dims.width;payload.source_height=dims.height;
  }
  if(mode==='flf2v'){const first=$('startFrame').files[0],last=$('endFrame').files[0];if(!first||!last)throw new Error('Choose both a start frame and an end frame.');payload.start_frame_data_url=await fileAsDataUrl(first);payload.end_frame_data_url=await fileAsDataUrl(last);
    const firstDims=await getImageSize(first),lastDims=await getImageSize(last);
    const ratioA=firstDims.width/firstDims.height,ratioB=lastDims.width/lastDims.height;
    if(Math.abs(ratioA-ratioB)/ratioA>0.02)throw new Error('Start and end images must have nearly the same aspect ratio. Please crop them to matching proportions.');
    payload.source_width=firstDims.width;payload.source_height=firstDims.height;
    payload.end_source_width=lastDims.width;payload.end_source_height=lastDims.height;}
  const headers={'Content-Type':'application/json'};if(get('token'))headers.Authorization='Bearer '+get('token');
  const res=await fetch(endpoint+'/api/generate',{method:'POST',headers,body:JSON.stringify(payload)});
  const data=await res.json();if(!res.ok)throw new Error(data.detail||data.error||'Backend request failed');
  $('status').innerHTML=`<div class="statusicon">✓</div><b>Job accepted</b><p>Job ID: ${escapeHtml(data.job_id||'unknown')}<br>${escapeHtml(data.message||'Check your backend for progress.')}</p>`;
  history.unshift({prompt,mode,date:new Date().toLocaleString()});history=history.slice(0,20);set('history',JSON.stringify(history));renderHistory();
  if(data.output_width&&data.output_height){$('notice').textContent+=' Output size: '+data.output_width+' × '+data.output_height+' pixels.';}
  if(data.video_url){const v=data.video_url.startsWith('http')?data.video_url:endpoint+data.video_url;$('video').src=v;$('video').classList.remove('hidden');$('download').href=v;$('download').classList.remove('hidden')}
  $('notice').textContent='Request submitted to your configured backend.';
 }catch(e){$('status').innerHTML=`<div class="statusicon">!</div><b>Could not generate</b><p>${escapeHtml(e.message)}</p>`;$('notice').textContent='Check the backend URL, server availability and Wan 2.2 configuration.'}
 finally{btn.disabled=false;btn.textContent='✦ Generate video'}
};
renderHistory();

for(const id of ['imageFile','startFrame','endFrame']){
 const el=$(id); if(el)el.addEventListener('change',async()=>{
  const f=el.files[0];if(!f)return;
  try{const d=await getImageSize(f);$('imageMeta').textContent=`${id==='startFrame'?'Start frame':id==='endFrame'?'End frame':'Image'}: ${d.width} × ${d.height} px. Auto mode preserves proportions and selects a supported model size.`}catch(e){$('imageMeta').textContent=e.message}
 });
}
