/* Recorded character narration. No browser speech synthesis. */
(function(){
"use strict";
const manifest=JSON.parse(document.getElementById("santa-voice-manifest").textContent);
const player=new Audio();player.preload="auto";player.playsInline=true;
let generation=0, active=false, sceneIndex=-1, raf=0, ended=false, remoteTried=false, flightFrame=null;
const base="https://raw.githubusercontent.com/lab-google/Holiday/main/2026Christmas/voice/";
function refresh(force=false){
 if(!active)return;
 const chapter=manifest.chapters[part],time=player.currentTime;
 let i=0;while(i+1<chapter.shots.length&&time>=chapter.shots[i+1].start)i++;
 if(force||i!==sceneIndex){
   sceneIndex=i;idx=i;
   const [secs,line,scene,pose]=data[part][i];
   $("visual").innerHTML=draw(scene,pose,!!line,part);$("sub").textContent=line;
   flightFrame=bindFlightFrame($("visual"),chapter,part,i);
   if(scene.startsWith("letter")||scene==="award")ding();
 }
 if(flightFrame)flightFrame(time);
 $("bar").style.width=Math.min(100,100*time/chapter.duration)+"%";
 const speaking=chapter.shots[i].speechEnd>time&&chapter.shots[i].speechStart<=time&&!paused&&!muted;
 const mouth=$("visual").querySelectorAll(".talk");mouth.forEach(e=>e.style.animationPlayState=speaking?"running":"paused");
}
function tick(){cancelAnimationFrame(raf);if(active){refresh();raf=requestAnimationFrame(tick)}}
function error(message){
 if(!active)return;
 player.pause();paused=true;document.body.classList.add("paused");
 $("pause").textContent="繼續";$("sub").textContent=message;
}
stop=function(){generation++;active=false;ended=false;flightFrame=null;cancelAnimationFrame(raf);player.pause();player.removeAttribute("src");player.load();clearTimeout(timer);clearTimeout(watchdog);paused=false;document.body.classList.remove("paused")};
play=function(n){
 stop();part=n;idx=0;sceneIndex=-1;active=true;remoteTried=false;const ticket=generation;
 screen.innerHTML='<div class="stage" id="stage"><div id="visual" style="width:100%;height:100%"></div><div class="badge">'+titles[n]+'</div><div class="subtitle" id="sub" aria-live="polite"></div></div><div class="progress"><div id="bar"></div></div><div class="tools"><button id="pause">暫停</button><button id="again">重新播放</button><button id="sound">聲音：'+(muted?"關":"開")+'</button><button id="back">返回</button></div><div id="endingPanel" class="end hidden"></div>';
 $("pause").onclick=togglePause;$("again").onclick=()=>play(n);$("back").onclick=()=>state.intro?menu():cover();$("sound").onclick=()=>{muted=!muted;player.muted=muted;$("sound").textContent="聲音："+(muted?"關":"開")};
 const chapter=manifest.chapters[n];player.muted=muted;player.src="voice/"+chapter.file+"?v="+manifest.version;
 player.onended=()=>{if(ticket===generation&&active&&!ended){ended=true;refresh();finish()}};
 player.onerror=()=>{if(ticket!==generation||!active)return;if(!remoteTried){remoteTried=true;player.src=base+chapter.file+"?v="+manifest.version;player.play().catch(()=>error("請按繼續播放，或重新播放。"))}else error("配音載入失敗，請重新播放。")};
 player.onwaiting=()=>{if(ticket===generation&&active&&!paused)document.body.classList.add("paused")};
 player.onplaying=()=>{if(ticket===generation&&active&&!paused)document.body.classList.remove("paused")};
 refresh(true);ding();player.play().catch(()=>{if(ticket===generation)error("請按繼續播放故事。")});tick();
};
togglePause=function(){
 if(!active)return;
 paused=!paused;$("pause").textContent=paused?"繼續":"暫停";document.body.classList.toggle("paused",paused);
 if(paused){player.pause();refresh()}else player.play().catch(()=>error("請重新播放。"));
};
// The original cover already binds its button through the global play function.
window.addEventListener("pagehide",()=>{if(active&&!paused)togglePause()});
})();
