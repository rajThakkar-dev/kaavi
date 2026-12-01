export class Pet {
  constructor() {
    this.el = document.querySelector('#pet'); this.body = document.querySelector('#body'); this.state = 'idle';
    this.body.innerHTML = `<svg viewBox="0 0 150 140" aria-hidden="true"><g class="tail"><path class="fur" d="M115 104 Q150 112 139 82 Q135 75 132 83 Q143 105 115 94"/></g><g class="feet"><ellipse class="fur" cx="53" cy="125" rx="15" ry="8"/><ellipse class="fur" cx="97" cy="125" rx="15" ry="8"/></g><path class="fur" d="M29 65 Q20 20 35 19 L57 36 Q75 30 92 36 L115 19 Q128 22 121 65 Q139 119 103 125 Q75 135 44 125 Q12 119 29 65Z"/><path fill="#eeb7ae" d="M32 31L47 39L33 48ZM110 31L99 39L115 48Z"/><ellipse class="belly" cx="75" cy="105" rx="26" ry="19"/><ellipse class="blush" cx="43" cy="83" rx="11" ry="6"/><ellipse class="blush" cx="107" cy="83" rx="11" ry="6"/><g class="eye"><ellipse fill="var(--ink)" cx="53" cy="70" rx="6" ry="9"/><circle fill="#fffaf1" cx="55" cy="67" r="2"/></g><g class="eye"><ellipse fill="var(--ink)" cx="97" cy="70" rx="6" ry="9"/><circle fill="#fffaf1" cx="99" cy="67" r="2"/></g><path fill="#b77c78" d="M71 80Q75 77 79 80L75 84Z"/><path class="line" d="M75 84Q70 92 65 86M75 84Q80 92 85 86M36 94L42 100M114 94L108 100"/><path class="tear" fill="#a8cdd5" d="M102 80Q112 94 103 94Q96 93 102 80"/><g class="sleep"><text x="109" y="26">z</text><text x="124" y="12">Z</text></g><g class="hearts"><text x="18" y="25" font-size="22">♥</text><text x="117" y="10" font-size="17">♥</text></g><g class="stars"><text x="25" y="18" font-size="22">✦ · ✧ · ✦</text></g><text class="food" x="64" y="96" fill="#bb8c51" font-size="22">✦</text></svg>`;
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
