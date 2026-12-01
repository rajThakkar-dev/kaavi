export class Pet {
  constructor() {
    this.el = document.querySelector('#pet');
    this.body = document.querySelector('#body');
    this.state = 'idle';
    this.body.innerHTML = `
      <svg class="pikachu" viewBox="0 0 150 140" shape-rendering="crispEdges" aria-hidden="true">
        <g stroke="#523b28" stroke-width="3" stroke-linejoin="miter">
          <g class="tail">
            <path fill="#ffce39" d="M111 109H127V93H119V81H131V65H143V87H135V101H139V113H123V123H111Z"/>
            <path fill="#ab7437" stroke="none" d="M111 109H119V117H127V123H111Z"/>
          </g>
          <g class="feet" fill="#ffcc38">
            <path d="M43 119H61V131H39V127H43Z"/>
            <path d="M89 119H107V127H111V131H89Z"/>
          </g>
          <path fill="#ffd744" d="M43 57H35V37H31V13H39V21H47V37H51V53H99V37H107V21H115V9H123V29H119V45H111V61H115V69H119V93H111V105H107V121H99V125H51V121H43V105H35V93H31V73H35V65H43Z"/>
        </g>
        <path fill="#3d332c" d="M31 13H39V21H43V33H35V37H31ZM115 9H123V29H119V33H111V21H115Z"/>
        <path fill="#ffe77d" d="M43 65H51V61H91V65H99V69H47V77H39V85H35V77H39V69H43Z"/>
        <path fill="#edb52c" d="M107 97H111V105H107V121H99V125H51V121H95V117H103V105H107Z"/>
        <path fill="#ffe982" d="M59 107H91V111H99V119H51V111H59Z"/>
        <g class="eye" fill="#342d29"><path d="M49 73H57V77H61V85H57V89H49V85H45V77H49Z"/><rect fill="#fffdf0" x="49" y="75" width="5" height="5"/></g>
        <g class="eye" fill="#342d29"><path d="M93 73H101V77H105V85H101V89H93V85H89V77H93Z"/><rect fill="#fffdf0" x="93" y="75" width="5" height="5"/></g>
        <g class="electric-cheeks" fill="#ef6550"><path d="M37 88H45V92H49V100H37V96H33V92H37Z"/><path d="M105 88H113V92H117V96H113V100H101V92H105Z"/></g>
        <path fill="#523b28" d="M71 87H79V91H75V95H71Z"/>
        <path fill="none" stroke="#523b28" stroke-width="2.5" d="M75 94V98H71V101H67V98M75 98H79V101H83V98"/>
        <g class="arms" fill="#ffdf53" stroke="#bd8e28" stroke-width="2"><path d="M43 103H47V111H55V115H47V111H43Z"/><path d="M107 103H103V111H95V115H103V111H107Z"/></g>
        <g class="headphones" stroke="#332c42" stroke-width="3">
          <path fill="none" stroke-width="6" d="M31 82V67H35V59H43V55H107V59H115V67H119V82"/>
          <path fill="#a59bea" d="M27 75H39V95H27ZM111 75H123V95H111Z"/>
          <path fill="#d1c9ff" stroke="none" d="M29 78H33V91H29ZM113 78H117V91H113Z"/>
        </g>
        <path class="tear" fill="#7fbfcf" d="M103 83H107V91H111V99H103V95H99V91H103Z"/>
        <g class="sleep" fill="#785e3c" font-family="monospace"><text x="122" y="49">z</text><text x="132" y="34">Z</text></g>
        <g class="hearts" fill="#ed6556"><path d="M7 36V28H11V24H19V28H23V24H31V28H35V36H31V40H27V44H23V48H19V44H15V40H11V36Z"/><path d="M123 20V14H127V10H131V14H135V10H139V14H143V20H139V24H135V28H131V24H127V20Z"/></g>
        <g class="stars" fill="#d29d14" font-family="monospace"><text x="30" y="14" font-size="18">✦ · ✧ · ✦</text></g>
        <g class="food"><rect fill="#ca4746" x="63" y="102" width="20" height="12"/><rect fill="#83a754" x="71" y="98" width="8" height="4"/></g>
      </svg>`;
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
