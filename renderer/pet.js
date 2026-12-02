import pikachuArt from './pikachu-art.js';

export class Pet {
  constructor() {
    this.el = document.querySelector('#pet');
    this.body = document.querySelector('#body');
    this.state = 'idle';
    this.body.innerHTML = pikachuArt;
  }

  set(state, duration = 0) {
    const quietStates = ['happy', 'dancing', 'sleeping', 'stretching', 'eating', 'dizzy'];
    if (this.quiet && quietStates.includes(state)) state = 'idle';
    clearTimeout(this.timer);
    this.state = state;
    this.el.dataset.state = state;
    if (duration) this.timer = setTimeout(() => this.set('idle'), duration);
  }

  say(message, duration = 2600) {
    if (this.quiet) return;
    const bubble = document.querySelector('#bubble');
    bubble.textContent = message;
    bubble.classList.add('visible');
    clearTimeout(this.bubbleTimer);
    this.bubbleTimer = setTimeout(() => bubble.classList.remove('visible'), duration);
  }
}

