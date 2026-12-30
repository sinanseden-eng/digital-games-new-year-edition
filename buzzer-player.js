import {connect, configured, roomCode, validCode, createAnswerClock, ANSWER_SECONDS} from './buzzer-core.js';
const $=id=>document.getElementById(id);
let api, code='', slot=-1, state=null, connected=false, pressing=false, unwatch, unconnect, joining=false;
const answerClock=createAnswerClock();
let clockTicker=null;
function updateAnswerClock(){
  const button=$('buzz-button'), r=state?.round;
  const ownLock=state?.players?.[slot]===api?.uid&&r?.phase==='locked'&&r.winner===slot;
  answerClock.sync(ownLock?r:null);
  if(!ownLock){
    if(clockTicker!==null){clearInterval(clockTicker);clockTicker=null;}
    button.textContent='BUZZ!';
    button.setAttribute('aria-label','Buzz in');
    button.classList.remove('urgent');
    return;
  }
  const seconds=answerClock.seconds;
  button.textContent=seconds+'s';
  button.setAttribute('aria-label',seconds+' seconds remaining');
  button.classList.toggle('urgent',seconds<=2);
  if(clockTicker===null)clockTicker=setInterval(updateAnswerClock,100);
}
function message(text){$('player-status').textContent=text;}
function render(){
  const r=state?.round, member=state?.players?.[slot]===api?.uid;
  $('team-name').textContent=state?.names?.[slot]||'Team buzzer';
  $('round-clue').textContent=r?.clue||'Wait for the teacher to draw a clue.';
  const enabled=!!(member&&connected&&!pressing&&r?.phase==='open'&&r.excluded!==slot);
  $('buzz-button').disabled=!enabled;
  $('buzz-button').classList.toggle('ready',enabled);
  $('buzz-button').classList.toggle('won',member&&r?.phase==='locked'&&r.winner===slot);
  updateAnswerClock();
  if(!state){message('Room closed or unavailable. Ask your teacher for another link.');return;}
  if(!member){message('This seat was released. Rejoin or ask your teacher.');return;}
  if(!connected){message('Reconnecting…');return;}
  if(pressing){message('Buzz sent — waiting for the server…');return;}
  if(r.phase==='locked')message(r.winner===slot?'🏆 You buzzed first! Answer within '+ANSWER_SECONDS+' seconds.':'Other team buzzed first. Wait for the teacher.');
  else if(r.phase==='open')message(r.excluded===slot?'The other team has the next chance.':'Ready! Tap BUZZ when you know the answer.');
  else message('Joined! Waiting for the next clue.');
}
async function join(value,team){
  if(joining)return;
  const c=roomCode(value),s=Number(team);
  if(!validCode(c)||![0,1].includes(s)){message('Enter the 10-character room code and select a team.');return;}
  if(!configured()){message('This game is waiting for Firebase setup. Ask the teacher.');return;}
  joining=true;$('join-button').disabled=true;message('Joining room…');
  try{
    api=await connect();
    const current=await api.join(c,s);
    unwatch?.();unconnect?.();code=c;slot=s;state=current;pressing=false;
    $('join-panel').hidden=true;$('play-panel').hidden=false;
    $('player-room').textContent=code;
    document.body.dataset.team=String(slot);
    unconnect=api.watchConnection(value=>{connected=value;render();});
    unwatch=api.watchRoom(code,value=>{state=value;render();},error=>{state=null;message(error.message);render();});
    render();
  }catch(e){message(e.message||'Unable to join. Try again.');}
  finally{joining=false;$('join-button').disabled=false;}
}
$('join-form').addEventListener('submit',event=>{event.preventDefault();join($('room-input').value,$('team-input').value);});
$('buzz-button').addEventListener('click',async()=>{
  if($('buzz-button').disabled||pressing)return;
  const id=state?.round?.id;
  if(!id)return;
  pressing=true;render();
  try{await api.buzz(code,slot,id);}catch(e){console.warn('Buzz not accepted',e);}
  finally{pressing=false;render();}
});
$('leave-button').addEventListener('click',()=>{
  unwatch?.();unconnect?.();state=null;connected=false;pressing=false;updateAnswerClock();
  $('join-panel').hidden=false;$('play-panel').hidden=true;message('Enter your room code to join.');
});
const p=new URLSearchParams(location.search);
$('room-input').value=roomCode(p.get('room'));
if(['0','1'].includes(p.get('team')))$('team-input').value=p.get('team');
if(validCode($('room-input').value)&&['0','1'].includes(p.get('team')))join($('room-input').value,p.get('team'));
else if(!configured())message('Firebase setup is required before joining.');
