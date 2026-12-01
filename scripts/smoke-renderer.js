(async()=>{
 const $=selector=>document.querySelector(selector),assert=(ok,message)=>{if(!ok)throw new Error(message);};
 assert($('#body svg'),'SVG mounted');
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
 return {tasks:true,editing:true,undo:true,filters:true,focus:true,break:true,settings:true,persistence:true};
})()
