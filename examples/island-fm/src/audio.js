// One self-contained track. Disc coasting never changes the chosen cue point.
const audio=new Audio(soundtrack),btn=$('#toggle'),slider=$('#seek'),gain=$('#gain'),scrub=$('#scrub');
const icon=(button,id)=>button.querySelector('use').setAttribute('href','#'+id);
let playing=false,preview=null,coast=0,spinAngle=0,volume=.68,lastGain=volume;
let view,renderFlag=true,dragRange=false,toastTimer=0,context,bus;
audio.preload='auto';
audio.volume=volume;
const duration=()=>Number.isFinite(audio.duration)?audio.duration:83.75;
const timeNow=()=>preview==null?audio.currentTime:preview;
function clock(seconds){const t=Math.round(seconds);return Math.floor(t/60)+':'+String(t%60).padStart(2,'0')}
function notify(message){
 const node=$('#toast');node.textContent=message;node.classList.remove('hide');clearTimeout(toastTimer);
 toastTimer=setTimeout(()=>node.classList.add('hide'),1500)
}
function tickBar(){
 const total=duration(),t=timeNow();slider.max=total;
 if(!dragRange)slider.value=t;
 slider.style.setProperty('--p',slider.value/total*100+'%');
 slider.setAttribute('aria-valuetext',clock(t)+' / '+clock(total));
 $('#elapsed').textContent=clock(t);$('#length').textContent=clock(total)
}
function changeVolume(){
 const v=preview===null ? volume : 0;
 if(bus)bus.gain.setTargetAtTime(v,context.currentTime,.018);
 else audio.volume=v
}
function setVolume(v){
 volume=clamp(v,0,1);if(volume)lastGain=volume;
 gain.value=Math.round(volume*100);gain.style.setProperty('--p',gain.value+'%');$('#levels output').value=gain.value;
 for(const id of ['#volume','#silence'])icon($(id),volume?'sound':'mute');
 $('#silence').title=volume?'静音':'取消静音';$('#silence').setAttribute('aria-label',$('#silence').title);
 changeVolume()
}
function volumeOpen(open){$('#levels').hidden=!open;$('#volume').setAttribute('aria-expanded',String(open))}
function showPlay(){
 playing=!audio.paused&&!audio.ended;icon(btn,playing?'pause':'play');
 const word=playing?'暂停':'播放';btn.setAttribute('aria-label',word);btn.title=word+' (空格)';renderFlag=true
}
function togglePlay(){
 if(!audio.paused){audio.pause();return}
 if(!context){
  try{
   context=new (window.AudioContext||window.webkitAudioContext)();
   const input=context.createMediaElementSource(audio);
   bus=context.createGain();bus.gain.value=volume;input.connect(bus);bus.connect(context.destination);audio.volume=1
  }catch(e){audio.volume=volume}
 }
 if(context?.state==='suspended')context.resume().catch(()=>{});
 if(audio.ended)audio.currentTime=0;
 audio.play().catch(e=>{if(e.name!=='AbortError')notify('点播放再试一次');showPlay()})
}
function seekTo(t){
 audio.currentTime=clamp(t,0,duration());tickBar();renderFlag=true
}
function spinBy(angle){
 spinAngle+=angle;
 if(preview===null){preview=audio.currentTime;changeVolume()}
 preview=clamp(preview+angle/TAU*8,0,duration()-.04);
 scrub.textContent=clock(preview)+' / '+clock(duration());scrub.hidden=false;tickBar();renderFlag=true
}
function endScrub(commit){
 if(preview===null)return;
 const pos=preview;preview=null;scrub.hidden=true;
 if(commit)seekTo(pos);else tickBar();
 changeVolume()
}
function skip(step){seekTo(timeNow()+step);if(!reduce.matches)coast=Math.sign(step)*3.55}
for(const event of ['play','pause','ended'])audio.addEventListener(event,()=>{showPlay();tickBar()});
audio.addEventListener('loadedmetadata',tickBar);
btn.onclick=togglePlay;$('#back').onclick=()=>skip(-10);$('#forward').onclick=()=>skip(10);
$('#volume').onclick=()=>volumeOpen($('#levels').hidden);
$('#silence').onclick=()=>setVolume(volume?0:lastGain);gain.oninput=()=>setVolume(+gain.value/100);
document.addEventListener('pointerdown',e=>{if(!$('#volumeBox').contains(e.target))volumeOpen(false)});
$('#volumeBox').addEventListener('focusout',e=>{if(e.relatedTarget&&!$('#volumeBox').contains(e.relatedTarget))volumeOpen(false)});
slider.oninput=()=>seekTo(+slider.value);
slider.onpointerdown=()=>dragRange=true;
for(const event of ['pointerup','pointercancel'])window.addEventListener(event,()=>dragRange=false);
tickBar();
