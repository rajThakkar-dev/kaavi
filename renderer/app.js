import { Pet } from './pet.js';
import { Physics, clamp } from './physics.js';
import { Store } from './store.js';
import { Todo } from './todo.js';
import { Activities } from './activities.js';
import { normalizeSettings } from './preferences.js';
import { FocusTimer } from './focus.js';
import { MusicMode } from './music.js';
const store=new Store();await store.load();const bounds=await window.pet.getBounds();document.body.classList.toggle('compact',bounds.compact);
store.data.settings=normalizeSettings(store.data.settings);
const pet=new Pet();let todo,activities,timer,music,exiting=false,lastPointer={x:-100,y:-100},interactive=false;
const physics=new Physics(pet,()=>{activities.touch();todo.toggle();},()=>{store.data.position={x:physics.x,y:physics.y};store.save();},()=>{todo?.position();updateHit();});
physics.place(store.data.position?.x??innerWidth-240,store.data.position?.y??innerHeight-150);
function feed(){if(exiting||pet.quiet)return;todo.close();activities?.touch();physics.disabled=false;const treat=document.querySelector('#treat');const x=clamp(physics.x+(physics.x<innerWidth/2?190:-190),20,innerWidth-40);treat.style.left=`${x}px`;treat.style.top=`${innerHeight-35}px`;treat.hidden=false;physics.walk(x-65,()=>{pet.set('eating',2000);setTimeout(()=>{treat.hidden=true;if(pet.quiet)return;pet.set('happy',1500);pet.say('Pika pika! Berry happy ♥');store.data.mood=Math.min(100,store.data.mood+3);store.save();todo.render();},1700);},110);}
todo=new Todo(store,pet,physics,feed);activities=new Activities(pet,physics,store,todo);
function applySettings(){const s=store.data.settings;document.body.dataset.theme=s.theme;const quiet=s.quiet||!!timer?.focusing;pet.quiet=quiet;document.querySelector('#feed').disabled=quiet;document.body.classList.toggle('quiet',quiet);pet.el.style.setProperty('--pet-scale',({small:.65,medium:.85,large:1})[s.size]);if(quiet){document.querySelector('#treat').hidden=true;if(physics.mode==='walk'){physics.stop();physics.mode='rest';physics.angle=0;physics.draw();}if(physics.mode==='rest')pet.set('idle');}todo.panel.style.width=`${s.panelWidth}px`;todo.panel.style.height=`${s.panelHeight}px`;todo.position();music?.refresh(s);}
timer=new FocusTimer(store,applySettings);applySettings();
music = new MusicMode(pet, physics, store.data.settings);
const intensity = document.querySelector('#music-intensity');
const bounce = document.querySelector('#music-bounce');
intensity.value = store.data.settings.musicIntensity;
bounce.checked = store.data.settings.musicBounce;
intensity.oninput = () => {
  store.data.settings.musicIntensity = Number(intensity.value);
  music.refresh(store.data.settings);
  store.save();
};
bounce.onchange = () => {
  store.data.settings.musicBounce = bounce.checked;
  music.refresh(store.data.settings);
  store.save();
};

window.addEventListener('pagehide', () => music.stop());
document.querySelector('#pet-mochi').onclick = () => {
  if (exiting || pet.quiet || physics.mode !== 'rest' || pet.state === 'petted') return;
  activities.touch();
  pet.set('petted', 1400);
};
for(const b of document.querySelectorAll('[data-timer]'))b.onclick=()=>timer.select(b.dataset.timer);
document.querySelector('#timer-toggle').onclick=()=>timer.toggle();document.querySelector('#timer-reset').onclick=()=>timer.reset();
document.querySelector('#settings-toggle').onclick=()=>{const settings=document.querySelector('#settings');settings.hidden=!settings.hidden;document.querySelector('#settings-toggle').setAttribute('aria-expanded',String(!settings.hidden));};
for(const key of ['size','activity','theme','quiet','focusMinutes','breakMinutes']){const input=document.querySelector(`#setting-${key}`);if(key==='quiet')input.checked=store.data.settings[key];else input.value=store.data.settings[key];input.onchange=()=>{if(!input.checkValidity())return;store.data.settings[key]=key==='quiet'?input.checked:input.type==='number'?Number(input.value):input.value;store.data.settings=normalizeSettings(store.data.settings);store.save();applySettings();if(key.endsWith('Minutes')&&!timer.state.running)timer.reset();};}
physics.onGrab=()=>{todo.close();activities.touch();window.pet.setInteractive(true);interactive=true;};
function updateHit(){const element=document.elementFromPoint(lastPointer.x,lastPointer.y);const active=physics.mode==='held'||!!element?.closest('#body,#close,#panel');if(active!==interactive){interactive=active;window.pet.setInteractive(active);}}
window.addEventListener('mousemove',e=>{lastPointer={x:e.clientX,y:e.clientY};updateHit();});window.addEventListener('mouseleave',()=>{lastPointer={x:-100,y:-100};updateHit();});window.addEventListener('pointerup',()=>setTimeout(updateHit,0));
document.addEventListener('pet-hit-change',updateHit);
document.querySelector('#panel').addEventListener('pointerdown',()=>activities.touch());
document.querySelector('#close').onclick=async()=>{if(exiting)return;exiting=true;music.stop();physics.stop();physics.mode='rest';physics.disabled=true;todo.close();document.querySelector('#treat').hidden=true;pet.set('sad');pet.say('bye…',5000);await store.flush();setTimeout(()=>{pet.set('walking');const start=physics.x;const target=start<innerWidth/2?-170:innerWidth+20;const begun=performance.now();function leave(t){if(!exiting)return;const fraction=Math.min(1,(t-begun)/1800);physics.x=start+(target-start)*fraction;physics.y=Math.min(innerHeight-150,physics.y+4);physics.draw();if(fraction<1)requestAnimationFrame(leave);else{window.pet.hide();window.pet.setInteractive(false);interactive=false;}}requestAnimationFrame(leave);},1100);};
function returnPet(){exiting=false;physics.disabled=false;physics.stop();physics.mode='rest';physics.angle=0;physics.place(physics.x<innerWidth/2?12:innerWidth-162,innerHeight-150);pet.set('happy',1800);pet.say('Missed you! ♥');activities.touch();}
window.pet.onAction(action=>{if(action==='return')returnPet();else if(action==='feed'){if(exiting)returnPet();feed();}});
window.pet.onBounds(()=>{physics.place(physics.x,physics.y);todo.position();});window.addEventListener('resize',()=>{physics.place(physics.x,physics.y);todo.position();});
window.addEventListener('pagehide',()=>store.flush());pet.say('Hi, I’m Pikachu. Click me!');






