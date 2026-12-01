export class Activities {
 constructor(pet,physics,store,todo){Object.assign(this,{pet,physics,store,todo});this.lastTouch=Date.now();this.timer=setInterval(()=>this.run(),15000);}
 touch(){this.lastTouch=Date.now();}
 run(){if(this.pet.quiet||this.pet.el?.classList.contains('listening')||this.physics.disabled||this.physics.mode!=='rest'||!this.todo.panel.hidden||Date.now()-this.lastTouch<20000)return;
 if(this.store.data.settings.activity==='calm'){this.pet.set('idle');return;}
 const overdue=this.store.data.tasks.some(t=>!t.done&&t.due&&new Date(t.due)<new Date());if(overdue&&Date.now()-(this.lastNudge||0)>180000){this.lastNudge=Date.now();this.pet.set('sad',3000);this.pet.say('A little thing is waiting for you…');return;}
 const hour=new Date().getHours();if(hour>=22||hour<7||!this.store.data.tasks.length&&Math.random()<.4){this.pet.set('sleeping');return;}
 const action=Math.floor(Math.random()*5);if(action===0){this.physics.walk(Math.random()*(innerWidth-150));}else if(action===1){this.pet.set('dancing',3500);}else if(action===2){this.pet.set('stretching',2200);}else if(action===3){this.pet.set('sleeping');}else{this.pet.set('idle');this.pet.say(hour<11?'A fresh little start ☀':'Just keeping you company.');}}
}
