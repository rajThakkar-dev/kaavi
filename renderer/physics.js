export const SIZE = 150;
export function clamp(value, low, high) { return Math.max(low, Math.min(Math.max(low, high), value)); }
export function releaseVelocity(samples) {
  const end = samples.at(-1), start = samples.find(s => end.t - s.t <= 120);
  if (!end || !start || end.t - start.t < 8) return { x: 0, y: 0 };
  return { x: clamp((end.x-start.x)/(end.t-start.t)*1000,-2400,2400), y: clamp((end.y-start.y)/(end.t-start.t)*1000,-2400,2400) };
}
export function integrate(p, dt, width, height) {
  p.vy += 1700*dt; p.vx *= Math.exp(-.35*dt); p.x += p.vx*dt; p.y += p.vy*dt;
  let wall = false, floor = false, impact = 0;
  if (p.x < 0 || p.x > width-SIZE) { impact = Math.abs(p.vx); p.x=clamp(p.x,0,width-SIZE); p.vx *= -.6; wall = true; }
  if (p.y < 0) { p.y=0; p.vy=Math.abs(p.vy)*.6; }
  if (p.y >= height-SIZE) { impact=Math.max(impact,Math.abs(p.vy)); p.y=height-SIZE; p.vy= Math.abs(p.vy)>160 ? -p.vy*.57 : 0; p.vx*=Math.exp(-7*dt); floor=true; }
  return { wall, floor, impact, resting: floor && Math.abs(p.vx)<12 && Math.abs(p.vy)<15 };
}
export class Physics {
  constructor(pet, onClick, onRest, onMove) {
    Object.assign(this,{pet,onClick,onRest,onMove,x:0,y:0,vx:0,vy:0,angle:0,mode:'rest',frame:0});
    pet.body.addEventListener('pointerdown',e=>this.down(e));
    pet.body.addEventListener('pointermove',e=>this.move(e));
    pet.body.addEventListener('pointerup',e=>this.up(e));
    pet.body.addEventListener('pointercancel',()=>this.cancel());
    window.addEventListener('blur',()=>this.cancel());
  }
  get width(){return innerWidth} get height(){return innerHeight}
  place(x,y){this.x=clamp(x,0,this.width-SIZE);this.y=clamp(y,0,this.height-SIZE);this.draw();}
  draw(){this.pet.el.style.transform=`translate3d(${this.x}px,${this.y}px,0) rotate(${this.angle}deg)`;this.onMove?.();}
  down(e){if(e.button!==0||this.disabled)return;this.stop();this.mode='held';this.start={x:e.clientX,y:e.clientY,ox:e.clientX-this.x,oy:e.clientY-this.y};this.target={x:this.x,y:this.y};this.samples=[{x:e.clientX,y:e.clientY,t:performance.now()}];this.dragged=false;this.pet.body.setPointerCapture(e.pointerId);this.pet.set('held');this.onGrab?.();this.wake();}
  move(e){if(this.mode!=='held')return;this.target={x:e.clientX-this.start.ox,y:e.clientY-this.start.oy};this.dragged ||= Math.hypot(e.clientX-this.start.x,e.clientY-this.start.y)>6;this.samples.push({x:e.clientX,y:e.clientY,t:performance.now()});this.samples=this.samples.slice(-8);}
  up(e){if(this.mode!=='held')return;this.move(e);if(this.pet.body.hasPointerCapture(e.pointerId))this.pet.body.releasePointerCapture(e.pointerId);if(!this.dragged){this.stop();this.mode='rest';this.angle=0;this.pet.set('idle');this.onClick();this.onRest();return;}const v=releaseVelocity(this.samples);this.vx=v.x;this.vy=v.y;this.hard=Math.hypot(v.x,v.y)>1050;this.mode='flight';this.pet.set('flying');this.wake();}
  cancel(){if(this.mode==='held'){this.vx=0;this.vy=0;this.mode='flight';this.pet.set('flying');this.wake();}}
  stop(){cancelAnimationFrame(this.frame);this.frame=0;this.last=0;}
  wake(){if(!this.frame)this.frame=requestAnimationFrame(t=>this.tick(t));}
  tick(t){this.frame=0;const dt=Math.min((t-(this.last||t-16))/1000,.032);this.last=t;
    if(this.mode==='held'){const a=1-Math.exp(-24*dt);this.x+=(clamp(this.target.x,0,this.width-SIZE)-this.x)*a;this.y+=(clamp(this.target.y,0,this.height-SIZE)-this.y)*a;this.angle=clamp((this.target.x-this.x)*.15,-15,15);}
    else if(this.mode==='flight'){if(t<(this.stuckUntil||0)){this.vx=0;this.vy=70;this.y=Math.min(this.height-SIZE,this.y+70*dt);}else{const hit=integrate(this,dt,this.width,this.height);this.angle+=this.vx*dt*.13;if(hit.wall&&hit.impact>1200){this.stuckUntil=t+430;this.pet.set('sad',450);}if(hit.floor){this.angle*=Math.exp(-15*dt);if(hit.impact>180)this.pet.set('landing',350);}if(hit.resting){this.mode='rest';this.angle=0;this.vx=this.vy=0;this.pet.set(this.hard?'dizzy':'landing',this.hard?2500:450);this.draw();this.onRest();return;}}}
    else if(this.mode==='walk'){const d=this.destination-this.x;this.x+=Math.sign(d)*Math.min(Math.abs(d),this.speed*dt);this.y=Math.min(this.height-SIZE,this.y+200*dt);if(Math.abs(d)<2){this.mode='rest';this.pet.set('idle');this.onRest();this.arrived?.();this.draw();return;}}
    else return;this.draw();this.wake();
  }
  walk(x,arrived,speed=65){this.stop();this.destination=clamp(x,0,this.width-SIZE);this.speed=speed;this.arrived=arrived;this.mode='walk';this.angle=0;this.pet.set('walking');this.wake();}
}
