(async()=>{
 const $=selector=>document.querySelector(selector),assert=(ok,message)=>{if(!ok)throw new Error(message);};
 assert($('#body svg'),'SVG mounted');
 assert($('#body .trainer-cap'),'Trainer cap mounted');
 $('#panel').hidden=false;
 $('#pet-mochi').click();
 assert($('#pet').dataset.state==='petted','Petting triggers the nuzzle');
 assert(getComputedStyle($('#pet .hearts')).display!=='none','Petting shows hearts');
 const title=`Smoke task ${Date.now()}`;
 $('#task-input').value=title;$('#add-form').requestSubmit();
 assert($('#tasks').textContent.includes(title),'Task added');
 $('#tasks .task:last-child .task-actions button').click();
 const edit=$('#tasks .edit-form');assert(edit,'Explicit edit mode');edit.querySelector('input').value=title+' edited';edit.requestSubmit();
 $('#tasks .task:last-child .check').click();assert($('#completed-tasks').textContent.includes(title+' edited'),'Completion collapsed');
 $('#undo').click();assert($('#tasks').textContent.includes(title+' edited'),'Completion undo');
 $('#tasks .task:last-child .task-actions button:last-child').click();assert(!$('#tasks').textContent.includes(title),'Delete');$('#undo').click();assert($('#tasks').textContent.includes(title),'Delete undo');
 $('[data-view=today]').click();assert(!$('#tasks').textContent.includes(title),'Today filters undated tasks');$('[data-view=all]').click();
 $('#settings-toggle').click();const theme=$('#setting-theme');theme.value='sage';theme.dispatchEvent(new Event('change'));assert(document.body.dataset.theme==='sage','Theme applied');
 $('#timer-toggle').click();assert(document.body.classList.contains('quiet'),'Focus quiet');assert($('#feed').disabled,'No feeding during focus');
 assert(getComputedStyle($('#pet-mochi')).display==='none','Petting control hidden during focus');
 await new Promise(r=>setTimeout(r,400));let data=await window.pet.load();assert(data.timer.running&&data.timer.mode==='focus','Focus saved');assert(data.settings.theme==='sage','Settings saved');
 $('#timer-toggle').click();assert(!document.body.classList.contains('quiet'),'Pause restores setting');
 $('[data-timer=break]').click();assert($('#timer-time').textContent==='05:00','Break duration');$('#timer-toggle').click();assert(!document.body.classList.contains('quiet'),'Break not forced quiet');$('#timer-toggle').click();$('[data-timer=focus]').click();
 const quiet=$('#setting-quiet');quiet.checked=true;quiet.dispatchEvent(new Event('change'));assert(document.body.classList.contains('quiet'),'Persistent quiet');quiet.checked=false;quiet.dispatchEvent(new Event('change'));
 theme.value='peach';theme.dispatchEvent(new Event('change'));$('#settings-toggle').click();
 await new Promise(r=>setTimeout(r,450));data=await window.pet.load();assert(data.tasks.some(t=>t.text===title+' edited'),'Task persistence');assert(typeof require==='undefined','Renderer isolation');
 const { MusicMode, captureSystemAudio } = await import('./music.js');
 const audioContext = new AudioContext();
 await audioContext.resume();
 const oscillator = audioContext.createOscillator();
 const destination = audioContext.createMediaStreamDestination();
 oscillator.frequency.value = 130;
 oscillator.connect(destination);
 oscillator.start();
 const testPet = {
   el: $('#pet'), state: 'idle', quiet: false,
   set(state) { this.state = state; }
 };
 const music = new MusicMode(testPet, { mode: 'rest' }, data.settings, async () => destination.stream);
 await music.start();
 for (let attempt = 0; attempt < 30 && !$('#pet').classList.contains('listening'); attempt++) {
   await new Promise(resolve => setTimeout(resolve, 100));
 }
 assert($('#pet').classList.contains('listening'), 'Audio puts on headphones');
 assert($('#pet').classList.contains('music-active'), 'Audio drives movement');
 assert(getComputedStyle($('#pet .music-accessories')).display !== 'none', 'Phone and wired earphones rendered');
 assert($('#pet .music-phone') && $('#pet .earbuds'), 'Phone and earbuds mounted');
 testPet.quiet = true;
 music.refresh();
 assert(!$('#pet').classList.contains('listening'), 'Quiet removes headphones');
 assert(!$('#pet').classList.contains('music-active'), 'Quiet stops music motion');
 testPet.quiet = false;
 music.refresh();
 oscillator.stop();
 await new Promise(resolve => setTimeout(resolve, 2100));
 assert(!$('#pet').classList.contains('listening'), 'Silence removes headphones');
 music.stop();
 assert(destination.stream.getAudioTracks().every(track => track.readyState === 'ended'), 'Stopping releases capture');
 await audioContext.close();
 if (window.pet.musicSupported) {
   const systemAudio = await captureSystemAudio();
   assert(systemAudio.getAudioTracks().length > 0, 'Windows loopback audio track exists');
   assert(systemAudio.getVideoTracks().every(track => track.readyState === 'ended'), 'Screen video immediately stopped');
   await new Promise(resolve => setTimeout(resolve, 300));
   assert(systemAudio.getAudioTracks()[0].readyState === 'live', 'Windows audio remains live');
   systemAudio.getTracks().forEach(track => track.stop());
 }
 return {tasks:true,editing:true,undo:true,filters:true,focus:true,break:true,settings:true,persistence:true,music:true};
})()
