import {connect, configured, roomCode, validCode, validSlot, isExcluded, createAnswerClock, ANSWER_SECONDS} from './buzzer-core.js?v=multi-2027';
const $=id=>document.getElementById(id);
let api, code='', slot=-1, state=null, connected=false, pressing=false, unwatch, unconnect, joining=false;
const answerClock=createAnswerClock();
let clockTicker=null, submitting=false, cardKey='', submittedRoundId=null, selectedIndex=-1;
const ownCard=()=>state?.cards?.[slot];
const hasCard=()=>window.TombalaCard.validCells(ownCard());
function canPick(){
  const r=state?.round;
  return !!(hasCard()&&connected&&!submitting&&state?.players?.[slot]===api?.uid&&
    r?.phase==='locked'&&r.winner===slot&&r.pick===-1&&submittedRoundId!==r.id&&answerClock.milliseconds>0);
}
function refreshTiles(){
  const ticket=$('player-ticket');
  window.TombalaCard.setPlayable(ticket,canPick());
  ticket.querySelectorAll('.tombala-tile').forEach(tile=>tile.classList.toggle('tile-submitted',
    submittedRoundId===state?.round?.id&&Number(tile.dataset.index)===selectedIndex));
}
async function selectTile(index){
  if(!canPick()||!Number.isInteger(index)||ownCard()[index]?.stamped)return;
  const id=state.round.id;
  submitting=true;submittedRoundId=id;selectedIndex=index;render();
  try{
    const result=await api.pick(code,slot,id,index);
    if(!result.committed&&submittedRoundId===id){submittedRoundId=null;selectedIndex=-1;}
  }catch(e){console.warn('Tile not accepted',e);if(submittedRoundId===id){submittedRoundId=null;selectedIndex=-1;}}
  finally{submitting=false;render();}
}
function renderCard(member){
  const card=ownCard(), visible=member&&hasCard(), ticket=$('player-ticket');
  ticket.hidden=!visible;
  $('player-card-note').hidden=visible||!member;
  if(!visible){cardKey='';ticket.replaceChildren();return;}
  const key=JSON.stringify([slot,state.names?.[slot],card]);
  if(cardKey!==key){
    cardKey=key;
    window.TombalaCard.render(ticket,{cells:card,name:'Your Tombala card',slot,onPick:selectTile,enabled:canPick()});
  }
  refreshTiles();
}
function updateAnswerClock(){
  const button=$('buzz-button'), r=state?.round;
  const ownLock=state?.players?.[slot]===api?.uid&&r?.phase==='locked'&&r.winner===slot;
  answerClock.sync(ownLock?r:null);
  if(!ownLock){
    if(clockTicker!==null){clearInterval(clockTicker);clockTicker=null;}
    button.textContent='BUZZ!';
    button.setAttribute('aria-label','Buzz in');
    button.classList.remove('urgent');
    refreshTiles();
    return;
  }
  const seconds=answerClock.seconds;
  button.textContent=seconds+'s';
  button.setAttribute('aria-label',seconds+' seconds remaining');
  button.classList.toggle('urgent',seconds<=2);
  refreshTiles();
  if(clockTicker===null)clockTicker=setInterval(updateAnswerClock,100);
}
function message(text){$('player-status').textContent=text;}
function render(){
  const r=state?.round, member=!!api?.uid&&state?.players?.[slot]===api.uid;
  if(submittedRoundId&&submittedRoundId!==r?.id){submittedRoundId=null;selectedIndex=-1;}
  $('team-name').textContent=state?.names?.[slot]||'Team buzzer';
  $('round-clue').textContent=r?.clue||'Wait for the teacher to draw a clue.';
  const enabled=!!(member&&connected&&!pressing&&r?.phase==='open'&&!isExcluded(r,slot));
  $('buzz-button').disabled=!enabled;
  $('buzz-button').classList.toggle('ready',enabled);
  $('buzz-button').classList.toggle('won',member&&r?.phase==='locked'&&r.winner===slot);
  updateAnswerClock();
  renderCard(member);
  if(!state){message('Room closed or unavailable. Ask your teacher for another link.');return;}
  if(!member){message('This seat was released. Rejoin or ask your teacher.');return;}
  if(!connected){message('Reconnecting…');return;}
  if(pressing){message('Buzz sent — waiting for the server…');return;}
  if(submitting){message('Answer sent — checking the tile…');return;}
  if(r.phase==='locked')message(r.winner===slot?
    (hasCard()?((r.pick>=0||submittedRoundId===r.id)?'Answer submitted — wait for the result.':'🏆 You buzzed first! Tap the matching tile within '+ANSWER_SECONDS+' seconds.'):'🏆 You buzzed first! Tell the teacher your answer within '+ANSWER_SECONDS+' seconds.')
    :'Another player buzzed first. Your card is locked.');
  else if(r.phase==='open')message(isExcluded(r,slot)?'Your chance has ended. Remaining players may buzz.':(hasCard()?'Ready! Find the answer on your card, then tap BUZZ.':'Ready! Tap BUZZ when you know the answer.'));
  else message(r.clue?'Round complete — wait for the next clue.':'Joined! Waiting for the next clue.');
}
async function join(value,team){
  if(joining)return;
  const c=roomCode(value),s=Number(team);
  if(!validCode(c)||!validSlot(s)){message('Enter the room code and select your assigned player.');return;}
  if(!configured()){message('This game is waiting for Firebase setup. Ask the teacher.');return;}
  joining=true;$('join-button').disabled=true;message('Joining room…');
  try{
    api=await connect();
    const current=await api.join(c,s);
    unwatch?.();unconnect?.();code=c;slot=s;state=current;pressing=false;submitting=false;cardKey='';submittedRoundId=null;selectedIndex=-1;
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
  unwatch?.();unconnect?.();state=null;connected=false;pressing=false;submitting=false;cardKey='';submittedRoundId=null;selectedIndex=-1;updateAnswerClock();renderCard(false);
  $('join-panel').hidden=false;$('play-panel').hidden=true;message('Enter your room code to join.');
});
const p=new URLSearchParams(location.search);
$('room-input').value=roomCode(p.get('room'));
if(['0','1','2','3'].includes(p.get('team')))$('team-input').value=p.get('team');
if(validCode($('room-input').value)&&['0','1','2','3'].includes(p.get('team')))join($('room-input').value,p.get('team'));
else if(!configured())message('Firebase setup is required before joining.');
