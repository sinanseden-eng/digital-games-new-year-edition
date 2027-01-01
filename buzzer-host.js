import {connect, configured, newRound, createAnswerClock, ANSWER_SECONDS, isExcluded} from './buzzer-core.js?v=multi-2027';
const $ = id => document.getElementById(id);
let api, code='', room=null, connected=false, pending=false, active=false, stopRoom, stopConnection, qrPromise;
const answerClock = createAnswerClock();
let clockTicker = null, expiredRoundId = null, processedPickId = null;
const cardMode=()=>!!room?.cards;
const multiMode=()=>room?.count>2;
const slots=()=>Array.from({length:window.BingoGame.teamNames.length},(_,i)=>i);
const allJoined=()=>slots().every(i=>!!room?.players?.[i]);
const joinedCount=()=>slots().filter(i=>!!room?.players?.[i]).length;

const makeRound=(phase='idle',clue='',excluded=-1)=>newRound(phase,clue,excluded,cardMode(),multiMode());
function passOrReveal(r,reason){
  const clue=window.BingoGame.clue;
  if(!clue||!r||r.phase!=='locked'||pending||!connected)return;
  if(multiMode()){
    const mask=r.excludedMask | (1<<r.winner);
    if(slots().some(i=>(mask & (1<<i))===0)){
      toast(reason+' Remaining players may buzz.');
      publish(makeRound('open',clue,mask));return;
    }
  }else if(r.excluded===-1){
    toast(reason+' The other team may buzz.');
    publish(makeRound('open',clue,r.winner));return;
  }
  toast(reason+' The answer is revealed.');
  window.BingoGame.reveal();
}
function processPick(){
  const r=room?.round;
  if(!active||!connected||pending||!cardMode()||!window.BingoGame.clue||r?.phase!=='locked'||
     !Number.isInteger(r.pick)||r.pick<0||r.pick>=15||processedPickId===r.id)return;
  answerClock.sync(r);
  if(answerClock.milliseconds<=0)return;
  processedPickId=r.id;
  const cell=window.BingoGame.cards[r.winner]?.[r.pick];
  if(!cell||cell.stamped){passOrReveal(r,'Invalid tile.');return;}
  window.BingoGame.pick(r.winner,r.pick);
}
function stopTicker() {
  if(clockTicker !== null){clearInterval(clockTicker);clockTicker=null;}
}
function updateAnswerClock(){
  const r=active?room?.round:null, clue=window.BingoGame.clue;
  answerClock.sync(r);
  const badge=$('live-answer-clock'), visible=!!(answerClock.id&&clue);
  badge.hidden=!visible;
  if(!visible){stopTicker();return;}
  const seconds=answerClock.seconds;
  $('live-answer-team').textContent=room.names?.[r.winner]||('Team '+(r.winner+1));
  $('live-answer-seconds').textContent=seconds+'s';
  badge.classList.toggle('urgent',seconds<=2);
  badge.style.setProperty('--answer-progress', (answerClock.milliseconds/(ANSWER_SECONDS*1000)*100)+'%');
  if(clockTicker===null)clockTicker=setInterval(updateAnswerClock,80);
  if(answerClock.milliseconds>0||!connected||pending||expiredRoundId===r.id)return;
  expiredRoundId=r.id;
  passOrReveal(r,'⏱ Time’s up!');
}
const status = text => { $('live-status').textContent=text; };
function toast(text){window.BingoGame.notify(text);}
function report(error){
  console.warn('Live buzzer:',error);
  status('Live buzzer: ' + (error?.message || 'Connection failed. Try again.'));
}
function shareLink(slot) {
  const url=new URL('buzzer.html',document.baseURI);
  url.searchParams.set('room',code);
  url.searchParams.set('team',String(slot));
  return url.href;
}
function qrLibrary(){
  if(window.qrcode) return Promise.resolve(window.qrcode);
  if(!qrPromise) qrPromise=new Promise((resolve,reject)=>{
    const script=document.createElement('script');
    script.src='https://cdn.jsdelivr.net/npm/qrcode-generator@1.4.4/qrcode.js';
    script.onload=()=>window.qrcode?resolve(window.qrcode):reject(new Error('QR library unavailable'));
    script.onerror=reject;
    document.head.append(script);
  }).catch(e=>{qrPromise=null;throw e});
  return qrPromise;
}
async function makeInvites(){
  for(const slot of slots()){
    const link=shareLink(slot), anchor=$('live-link-'+slot);
    anchor.href=link;
    anchor.textContent='Open Player '+(slot+1)+' card & buzzer';
    $('live-copy-'+slot).onclick=async()=>{
      try{await navigator.clipboard.writeText(link);toast('Team link copied.');}
      catch{window.prompt('Copy the team link:',link);}
    };
  }
  const thisRoom=code;
  try{
    const qrcode=await qrLibrary();
    if(!active||code!==thisRoom)return;
    for(const slot of slots()){
      const q=qrcode(0,'M');q.addData(shareLink(slot));q.make();
      const img=$('live-qr-'+slot);img.src=q.createDataURL(4,8);img.hidden=false;
    }
  }catch{/* Links and manual room-code entry still work. */}
}
function paint(){
  $('live-create').hidden=active;
  $('live-invites').hidden=!active||!!window.BingoGame.clue;
  $('live-pass').hidden=!active;
  $('live-stop').hidden=!active;
  $('live-create').disabled=pending;
  $('live-stop').disabled=pending;
  $('live-multi-warning').hidden=active||slots().length===2;
  window.BingoGame.paintPlayers?.();
  for(let slot=0;slot<4;slot++)$('live-seat-'+slot).hidden=slot>=slots().length;
  processPick();
  updateAnswerClock();
  if(!active)return;
  $('live-code').textContent=code;
  $('live-card-warning').hidden=cardMode();
  const r=room?.round;
  for(const slot of slots()){
    $('live-team-'+slot).textContent=room?.names?.[slot] || ('Player '+(slot+1));
    $('live-joined-'+slot).textContent=room?.players?.[slot]?'Joined':'Waiting for device';
    $('live-release-'+slot).hidden=!room?.players?.[slot];
    $('live-release-'+slot).disabled=pending||!connected||!!window.BingoGame.clue;
  }
  $('live-pass').disabled=pending||!connected||r?.phase!=='locked'||!window.BingoGame.clue;
  if(!connected){status('Connection interrupted. Wait for Firebase or end live mode.');return;}
  if(pending){status('Synchronising room…');return;}
  if(!room){status('Room unavailable. End live mode and create another.');return;}
  if(r?.phase==='locked')status('🏆 '+(room.names?.[r.winner]||'Team '+(r.winner+1))+' buzzed first! '+(cardMode()?'Tap a tile':'Teacher: stamp the answer')+' within '+ANSWER_SECONDS+' seconds.');
  else if(r?.phase==='open'){
    const remaining=slots().filter(i=>!isExcluded(r,i));
    status(remaining.length===slots().length?'All players are live — first press wins.':remaining.length+' remaining player'+(remaining.length===1?'':'s')+' may buzz now.');
  }
  else status(allJoined()?'All '+slots().length+' players joined. Draw the next clue to arm the buzzers.':joinedCount()+'/'+slots().length+' players joined. Scan or open each separate player link.');
}
function clear(){
  stopRoom?.();stopRoom=null;stopConnection?.();stopConnection=null;
  active=false;code='';room=null;connected=false;pending=false;expiredRoundId=null;processedPickId=null;stopTicker();answerClock.sync(null);
  for(let slot=0;slot<4;slot++){$('live-qr-'+slot).hidden=true;$('live-qr-'+slot).removeAttribute('src');}
  $('live-card-warning').hidden=true;
  paint();status('Live mode ended. Regular Tombala is ready.');
}
async function create(){
  if(pending||active)return;
  if(window.BingoGame.clue)return toast('Finish the current clue first.');
  const count=slots().length;
  if(![2,3,4].includes(count))return toast('Choose 2, 3 or 4 players before starting a live room.');
  if(!configured()){status('Firebase setup required. Follow FIREBASE_SETUP.md in the repository.');return;}
  pending=true;paint();status('Connecting to Firebase…');
  try{
    api=await connect();
    let created;
    try{created=await api.createRoom(window.BingoGame.teamNames,window.BingoGame.cards);}
    catch(e){
      // Old deployed rules reject the new cards/pick fields. Keep the previous buzzer working.
      if(!/permission.denied/i.test(String(e?.code||'')+' '+String(e?.message||'')))throw e;
      if(count>2)throw Error('Publish the multiplayer Firebase rules for 3 or 4 players, then try again.');
      created=await api.createRoom(window.BingoGame.teamNames);
    }
    if(window.BingoGame.clue||slots().length!==count){
      api.close(created.code).catch(()=>{});
      throw Error('The game changed while connecting. Finish the clue, choose the player count, and try again.');
    }
    code=created.code;room=created.state;
    if(cardMode()&&JSON.stringify(room.cards)!==JSON.stringify(window.BingoGame.cards)){
      try{await api.setRound(code,makeRound(),window.BingoGame.cards);}
      catch(e){api.close(code).catch(()=>{});code='';room=null;throw e;}
    }
    window.BingoGame.enableBuzz();
    active=true;
    stopConnection=api.watchConnection(value=>{connected=value;paint();});
    stopRoom=api.watchRoom(code,value=>{room=value;paint();},error=>{room=null;report(error);});
    makeInvites();
  }catch(e){report(e);}
  finally{pending=false;paint();}
}
async function publish(round){
  if(!active)return;
  pending=true;paint();
  try{await api.setRound(code,round,cardMode()?window.BingoGame.cards:undefined);}
  catch(e){report(e);toast('Live room update failed. End live mode to continue locally.');}
  finally{pending=false;paint();}
}
async function end(){
  if(!active||pending)return;
  if(!confirm('End the live room? All players’ buzzers will stop. You can continue Tombala normally.'))return;
  pending=true;paint();
  const oldCode=code;
  // If the connection is unavailable, local play must not be held hostage.
  try{await Promise.race([api.close(oldCode),new Promise(resolve=>setTimeout(resolve,1500))]);}catch{}
  clear();
}
$('live-toggle').addEventListener('click',()=>{
  const panel=$('live-panel');if(active&& !panel.hidden)return;panel.hidden=!panel.hidden;
  $('live-toggle').setAttribute('aria-expanded',String(!panel.hidden));
  if(!panel.hidden&&!active)status(configured()?'Create a private room for '+slots().length+' players.':'Firebase setup required. Regular Tombala still works.');
});
$('live-create').addEventListener('click',create);
$('live-stop').addEventListener('click',end);
$('live-pass').addEventListener('click',()=>{
  const r=room?.round;
  if(!pending&&connected&&r?.phase==='locked'&&window.BingoGame.clue)passOrReveal(r,'Answer passed.');
});
for(let slot=0;slot<4;slot++)$('live-release-'+slot).addEventListener('click',async()=>{
  if(!active||pending||!connected||window.BingoGame.clue)return;
  pending=true;paint();try{await api.release(code,slot);}catch(e){report(e);}finally{pending=false;paint();}
});
window.LiveBuzzer={
  get active(){return active;},
  get busy(){return active||pending;},
  canDraw(){
    if(!active)return true;
    if(!connected||pending||!room||room.round?.phase!=='idle'){toast('Wait for the live room to synchronise, or end live mode.');return false;}
    if(!allJoined()){toast('All '+slots().length+' players must join before drawing.');return false;}
    return true;
  },
  canResolve(){if(!active)return true;if(pending||!connected){toast('Wait for the room to synchronise or end live mode.');return false;}return true;},
  onClue(clue){if(active)publish(makeRound('open',clue));},
  allowTile(slot){
    if(!active)return true;
    const r=room?.round;
    if(!connected||pending||r?.phase!=='locked'){toast('Wait for an iPad to buzz first.');return false;}
    if(r.winner!==slot){toast('Only the team that buzzed first may answer.');return false;}
    answerClock.sync(r);
    if(answerClock.milliseconds<=0){updateAnswerClock();toast('Time is up — this answer is no longer eligible.');return false;}
    return true;
  },
  onWrongTile(slot){const r=room?.round;if(active&&r?.winner===slot&&r.phase==='locked')passOrReveal(r,'❌ Incorrect tile.');},
  onResolved(feedback=''){if(active)publish(makeRound('idle',feedback));},
  onNames(names){if(active&&connected&&names.length===slots().length)api.setNames(code,names).catch(report);},
  refreshCount(){if(!active&&!pending){paint();status(configured()?'Create a private room for '+slots().length+' players.':'Firebase setup required. Regular Tombala still works.');}}
};
paint();
