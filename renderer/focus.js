export function remainingTime(timer,now=Date.now()){return Math.max(0,timer.running?timer.endsAt-now:timer.remaining);}
export class FocusTimer {
 constructor(store,onChange){this.store=store;this.onChange=onChange;this.state=store.data.timer||{mode:'focus',running:false,remaining:store.data.settings.focusMinutes*60000,endsAt:0};this.render();this.interval=setInterval(()=>this.tick(),1000);}
 get focusing(){return this.state.mode==='focus'&&this.state.running;}
 persist(){this.store.data.timer={...this.state};this.store.save();this.render();this.onChange?.();}
 duration(mode=this.state.mode){return this.store.data.settings[mode==='focus'?'focusMinutes':'breakMinutes']*60000;}
 select(mode){this.state={mode,running:false,remaining:this.duration(mode),endsAt:0};this.persist();}
 toggle(){if(this.state.running){this.state.remaining=remainingTime(this.state);this.state.running=false;}else{if(this.state.remaining<=0)this.state.remaining=this.duration();this.state.endsAt=Date.now()+this.state.remaining;this.state.running=true;}this.persist();}
 reset(){this.select(this.state.mode);}
 tick(){if(this.state.running&&remainingTime(this.state)===0){this.state.running=false;this.state.remaining=0;this.persist();}else this.render();}
 render(){const seconds=Math.ceil(remainingTime(this.state)/1000);document.querySelector('#timer-time').textContent=`${Math.floor(seconds/60).toString().padStart(2,'0')}:${(seconds%60).toString().padStart(2,'0')}`;document.querySelector('#timer-toggle').textContent=this.state.running?'Pause':this.state.remaining===0?'Restart':'Start';document.querySelector('#timer-status').textContent=seconds===0?(this.state.mode==='focus'?'Focus complete. Take a break when ready.':'Break complete. Ready when you are.'):this.focusing?'Quiet pet · no movement or nudges':this.state.mode==='break'?'Step away and rest your eyes':'Start a distraction-free session';for(const b of document.querySelectorAll('[data-timer]'))b.setAttribute('aria-pressed',String(b.dataset.timer===this.state.mode));}
}
