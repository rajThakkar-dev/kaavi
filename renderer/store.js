export class Store {
  async load(){this.data=await window.pet.load();return this.data;}
  save(){clearTimeout(this.timer);this.timer=setTimeout(()=>this.flush(),250);}
  async flush(){clearTimeout(this.timer);const result=await window.pet.save(this.data);if(!result.ok)document.querySelector('#mood').textContent='Couldn’t save · try again';}
}
