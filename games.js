const TEAM_COLORS = ['#38bdf8', '#fbbf24', '#f43f5e', '#10b981'];
const TEAM_TOKENS = ['🐺', '🦉', '🦊', '🐻‍❄️'];
const DEFAULT_NAMES = ['Frost Wolves', 'Snow Owls', 'Arctic Foxes', 'Glacier Bears'];

let teams = [
  { name: 'Frost Wolves', score: 0, color: TEAM_COLORS[0], token: TEAM_TOKENS[0] },
  { name: 'Snow Owls', score: 0, color: TEAM_COLORS[1], token: TEAM_TOKENS[1] }
];
let activeTeamIdx = 0;
let soundEnabled = true;
let timerSeconds = 25;

let audioCtx = null;

function getAudio() {
  if (!audioCtx) {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (Ctx) audioCtx = new Ctx();
  }
  if (audioCtx && audioCtx.state === 'suspended') audioCtx.resume();
  return audioCtx;
}

function playSound(type) {
  if (!soundEnabled) return;
  try {
    const ctx = getAudio();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);

    if (type === 'click' || type === 'tick') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(type === 'click' ? 740 : 980, now);
      gain.gain.setValueAtTime(0.055, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.045);
      osc.start(now); osc.stop(now + 0.05);
    } else if (type === 'dice') {
      osc.type = 'square';
      osc.frequency.setValueAtTime(240 + Math.random() * 240, now);
      gain.gain.setValueAtTime(0.045, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.055);
      osc.start(now); osc.stop(now + 0.06);
    } else if (type === 'climb') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(440, now);
      osc.frequency.setValueAtTime(554.37, now + 0.07);
      osc.frequency.setValueAtTime(659.25, now + 0.14);
      osc.frequency.setValueAtTime(880, now + 0.21);
      gain.gain.setValueAtTime(0.15, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.42);
      osc.start(now); osc.stop(now + 0.45);
    } else if (type === 'correct') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(587.33, now);
      osc.frequency.setValueAtTime(880, now + 0.09);
      gain.gain.setValueAtTime(0.14, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
      osc.start(now); osc.stop(now + 0.32);
    } else if (type === 'wrong') {
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(200, now);
      osc.frequency.linearRampToValueAtTime(120, now + 0.28);
      gain.gain.setValueAtTime(0.11, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.32);
      osc.start(now); osc.stop(now + 0.34);
    } else if (type === 'suspense') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(150, now);
      osc.frequency.linearRampToValueAtTime(245, now + 0.55);
      gain.gain.setValueAtTime(0.12, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.6);
      osc.start(now); osc.stop(now + 0.62);
    } else if (type === 'fanfare') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(523.25, now);
      osc.frequency.setValueAtTime(659.25, now + 0.09);
      osc.frequency.setValueAtTime(783.99, now + 0.18);
      osc.frequency.setValueAtTime(1046.5, now + 0.27);
      gain.gain.setValueAtTime(0.17, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.62);
      osc.start(now); osc.stop(now + 0.65);
    } else if (type === 'pop') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(185, now);
      osc.frequency.exponentialRampToValueAtTime(42, now + 0.14);
      gain.gain.setValueAtTime(0.13, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
      osc.start(now); osc.stop(now + 0.18);
    }
  } catch (e) {}
}

const $ = id => document.getElementById(id);
const svg = id => `<svg class="icon" aria-hidden="true"><use href="#i-${id}"/></svg>`;
function escapeText(value) {
  return String(value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
}
function shuffle(items) {
  const list = [...items];
  for (let i=list.length-1; i>0; i--) {
    const j=Math.floor(Math.random()*(i+1));
    [list[i],list[j]]=[list[j],list[i]];
  }
  return list;
}
function toggleSound() {
  soundEnabled = !soundEnabled;
  $('sound-toggle').innerHTML=svg(soundEnabled?'sound':'mute');
  $('sound-toggle').setAttribute('aria-pressed',soundEnabled);
  $('sound-toggle').title=soundEnabled?'Sound on':'Sound off';
  if(soundEnabled) playSound('correct');
}
async function toggleFullScreen(){
  try {
    if(document.fullscreenElement) await document.exitFullscreen();
    else await document.documentElement.requestFullscreen();
  } catch { showToast('Full screen is unavailable in this browser.'); }
}
if(!document.fullscreenEnabled) $('full').remove();
document.addEventListener('fullscreenchange',()=>{
  const label=document.fullscreenElement?'Exit full screen':'Full screen';
  if($('full')) { $('full').title=label; $('full').setAttribute('aria-label',label); }
});

// A quiz clock runs only while its question is visible. Settings and the hub pause it.
const clocks = new Map();
function setTimerSetting(v) {
  timerSeconds = Number(v);
  clocks.forEach(clock => { clock.left=timerSeconds; paintClock(clock); });
  showToast(timerSeconds ? `Question timer: ${timerSeconds}s` : 'Question timer: Unlimited');
}
function paintClock(clock) {
  clock.el.style.display=timerSeconds?'inline-flex':'none';
  clock.el.textContent=Math.ceil(clock.left)+'s';
}
function clearTimer(id) {
  const key=id || (modalOpen()?'modal':currentViewKey);
  const clock=clocks.get(key);
  if(clock) clock.el.style.display='none';
  clocks.delete(key);
}
function startTimer(badgeId,onExpire) {
  const el=$(badgeId);
  const key=el.closest('#app-modal')?'modal':el.closest('.screen').id.slice(7);
  const clock={el,left:timerSeconds,onExpire};
  clocks.set(key,clock);
  paintClock(clock);
}
let lastTick=performance.now();
setInterval(()=>{
  const now=performance.now(), delta=Math.min((now-lastTick)/1000,1);
  lastTick=now;
  if(document.hidden || !timerSeconds || peekActive) return;
  const key=modalOpen()?'modal':currentViewKey;
  const clock=clocks.get(key);
  if(!clock) return;
  const before=Math.ceil(clock.left);
  clock.left-=delta;
  if(clock.left<=0){ clearTimer(key); clock.onExpire(); }
  else if(Math.ceil(clock.left)!==before){
    if(clock.left<=5) playSound('tick');
    paintClock(clock);
  }
},100);

let modalOrigin=null;
function modalOpen(){return $('app-modal').classList.contains('open')}
function openModal(html) {
  if(!modalOpen()) modalOrigin=document.activeElement;
  clearTimer('modal');
  const box=$('app-modal-box');
  box.innerHTML=html;
  box.setAttribute('aria-label',box.querySelector('h3')?.innerText || 'Game options');
  $('app-modal').classList.add('open');
  $('app-shell').inert=true;
  box.scrollTop=0;
  box.focus({preventScroll:true});
}
function closeModal() {
  if(!modalOpen())return;
  clearTimer('modal');
  $('app-modal').classList.remove('open');
  $('app-shell').inert=false;
  modalOrigin?.focus({preventScroll:true});
  $('app-modal-box').replaceChildren();
}
document.addEventListener('keydown',e=>{
  if(e.key!=='Escape')return;
  if(modalOpen()) document.querySelector('#app-modal-box [onclick="closeModal()"]')?.click();
  else if(peekActive)togglePeek();
});
let resolvingBill=false, wheelPending=false;
function turnBusy(){
  if(monoRolling || wheelSpinning || memBusy || resolvingBill){
    showToast('Wait for this move to finish.'); return true;
  }
  return false;
}
function chooseTeam(i){
  if(turnBusy() || i===activeTeamIdx)return;
  if(currentViewKey==='wheel' && (wheelPending || wheelDouble))return showToast('Finish this spin first.');
  if(currentViewKey==='bingo' && currentBingoClue && !bingoAllTeamsMode)return showToast('Match or reveal this clue first.');
  if(currentViewKey==='memory' && memFlipped.length)return showToast('Turn over the second card first.');
  if(currentViewKey==='memory')resetStreak();
  activeTeamIdx=i; renderScoreboard(); syncTeamViews();
}
function renderScoreboard(){
  $('scoreboard-strip').innerHTML=teams.map((t,i)=>`
    <button class="team" onclick="chooseTeam(${i})" aria-pressed="${activeTeamIdx===i}" title="${activeTeamIdx===i?'Current turn':'Switch to'} · ${escapeText(t.name)}">
      <span class="animal">${t.token}</span><span class="name">${escapeText(t.name)}</span><strong>${t.score}</strong>
    </button>`).join('');
}
function manageTeams(){
  if(turnBusy())return;
  openModal(`
    <div class="modal-top"><h3>Teams &amp; scores</h3><button class="btn btn-gold" onclick="closeModal()">Done</button></div>
    <p>Select a team on the scoreboard to give it the next turn. The gold outline shows who’s playing.</p>
    ${teams.map((t,i)=>`<div class="editor-row">${t.token}
      <input aria-label="Team ${i+1} name" maxlength="20" value="${escapeText(t.name)}" oninput="renameTeam(${i},this.value)">
      <button class="ctrl-btn" onclick="adjustScore(${i},-50);manageTeams()">−50</button>
      <strong>${t.score}</strong>
      <button class="ctrl-btn" onclick="adjustScore(${i},50);manageTeams()">+50</button>
    </div>`).join('')}
    <div class="buttons">
      <button class="btn btn-ice" onclick="changeTeams(1)" ${teams.length===4?'disabled':''}>+ Add team</button>
      <button class="btn btn-ice" onclick="changeTeams(-1)" ${teams.length===2?'disabled':''}>Remove last team</button>
      <button class="btn btn-ice" onclick="if(confirm('Reset all team scores to zero?')){resetAllScores();manageTeams()}">Reset scores</button>
    </div>
    <small>Changing the number of teams deals new Tombala cards and restarts Winter Metropolis.</small>
  `);
}
function renameTeam(i,name){
  teams[i].name=name.trim()||'Team '+(i+1);
  renderScoreboard();syncTeamViews();
  window.LiveBuzzer?.onNames(teams.map(t=>t.name));
}
function setTeamCount(count){
  if(![2,3,4].includes(count)||count===teams.length)return false;
  if(window.LiveBuzzer?.busy){showToast('End the live room before changing the number of players.');return false;}
  if(turnBusy())return false;
  if(wheelPending || wheelDouble || memFlipped.length || currentBingoClue){
    showToast('Finish the open turn in '+(wheelPending||wheelDouble?'Wheel Blitz':memFlipped.length?'Memory':'Tombala')+' first.');return false;
  }
  if((bingoCount || Object.keys(monoOwners).length || monoStarted) &&
     !confirm('Change to '+count+' players? Tombala cards and the Winter Metropolis board will reset. Scores of remaining players stay.'))return false;
  while(teams.length<count){
    const i=teams.length;
    teams.push({name:DEFAULT_NAMES[i],score:0,color:TEAM_COLORS[i],token:TEAM_TOKENS[i]});
  }
  if(teams.length>count)teams.splice(count);
  if(activeTeamIdx>=count)activeTeamIdx=0;
  renderScoreboard();
  initBingo();
  initMonopoly();
  window.LiveBuzzer?.refreshCount();
  showToast(count+' players — new Tombala cards dealt.');
  return true;
}
function changeTeams(delta){
  if(setTeamCount(teams.length+delta))manageTeams();
}
function setBingoPlayerCount(count){setTeamCount(count);}
function paintBingoPlayers(){
  const locked=!!window.LiveBuzzer?.busy;
  for(const n of [2,3,4]){
    const button=$('bingo-players-'+n);
    if(!button)continue;
    const selected=n===teams.length;
    button.className='btn '+(selected?'btn-gold':'btn-ice');
    button.setAttribute('aria-pressed',String(selected));
    button.disabled=locked;
  }
  const note=$('bingo-players-note');
  if(note)note.textContent=locked?'End live room to change player count.':'One Tombala card per player or team.';
}
function surprise(){showScreen(shuffle(Object.keys(SCENE_META).filter(k=>k!=='hub'))[0])}
function showScreen(name) {
  if(turnBusy())return;
  if(peekActive)togglePeek();
  closeModal();
  if(currentViewKey==='memory' && memFlipped.length){
    $('mc-'+memFlipped[0]).classList.remove('flipped');
    $('mc-'+memFlipped[0]).setAttribute('aria-label','Card '+(memFlipped[0]+1));
    memFlipped=[];
  }
  document.querySelectorAll('.screen').forEach(s=>s.classList.toggle('active',s.id==='screen-'+name));
  document.body.dataset.view=name;
  setBackdropForView(name);
  if(name==='memory' && memoryTeam!==activeTeamIdx)resetStreak();
  if(name==='billionaire'&&!billQ)initBillionaire();
  if(name==='jeopardy'&&!jeoGrid.length)initJeopardy();
  if(name==='wheel'){
    drawWheel();
    if(wheelPending||wheelDouble){activeTeamIdx=wheelTeam;renderScoreboard();}
  }
  if(name==='bingo' && currentBingoClue&&!bingoAllTeamsMode){activeTeamIdx=bingoTeam;renderScoreboard();}
  syncTeamViews();
  window.scrollTo(0,0);
  if(name==='monopoly' && !monoConfigured)openMonopolySetup();
}
const SCENE_META={
  hub:{label:'Game hub',title:'Midnight in Istanbul'},
  billionaire:{label:'Billionaire',title:'The golden crown'},
  bingo:{label:'New Year Tombala',title:'Lantern market'},
  monopoly:{label:'Winter Metropolis',title:'Alpine village'},
  jeopardy:{label:'Snowfall Jeopardy',title:'The trophy stage'},
  wheel:{label:'Blizzard Wheel Blitz',title:'Winter carnival'},
  memory:{label:'Frosty Memory',title:'Northern lights'},
  forge:{label:'Sentence Forge',title:'Pine forest'}
};
const customImages={};
let activeBgSlot='a',currentViewKey='hub',bgDimPercent=30,peekActive=false;
function getThumbDataUrl(key){return customImages[key]?.src || 'assets/'+key+'.webp'}
function setBackdropForView(key){
  currentViewKey=key;
  const next=activeBgSlot==='a'?'b':'a';
  const slot=$('bg-slot-'+next);
  slot.src=getThumbDataUrl(key);
  slot.classList.add('active');
  $('bg-slot-'+activeBgSlot).classList.remove('active');
  activeBgSlot=next;
}
function togglePeek(){
  closeModal();
  peekActive=!peekActive;
  document.body.classList.toggle('peek-mode',peekActive);
  document.querySelector('main').inert=peekActive;
  if(peekActive)$('peek-toggle').focus();
}
function initBackdrops(){
  try {setDimmer(localStorage.getItem('ny2027_bg_dim')??30)}catch{setDimmer(30)}
}
let toastT = null;
function showToast(msg) {
  const t = document.getElementById('toast');
  t.textContent = msg;
  t.classList.add('show');
  if (toastT) clearTimeout(toastT);
  toastT = setTimeout(() => t.classList.remove('show'), 2600);
}

function adjustScore(i, delta) { teams[i].score += delta; renderScoreboard(); }
function awardActiveTeam(pts) { teams[activeTeamIdx].score += pts; renderScoreboard(); }
function advanceTeamTurn() { activeTeamIdx = (activeTeamIdx + 1) % teams.length; renderScoreboard(); syncTeamViews(); }

function resetAllScores() {
  teams.forEach(t => t.score = 0);
  renderScoreboard();
  showToast('All team scores reset to 0');
}

function syncTeamViews() {
  if (document.getElementById('screen-bingo').classList.contains('active')) renderBingoBoards();
  if (document.getElementById('screen-monopoly').classList.contains('active')) renderMonopoly();
}

function setDimmer(val) {
  bgDimPercent = Math.max(0, Math.min(75, parseInt(val, 10) || 0));
  document.documentElement.style.setProperty('--bg-dim', (bgDimPercent / 100).toFixed(2));

  const modVal = document.getElementById('dimmer-val');

  if (modVal) modVal.textContent = bgDimPercent + '%';
  try { localStorage.setItem('ny2027_bg_dim', String(bgDimPercent)); } catch (e) {}
}

function handleCustomBackdropUpload(key, input) {
  const file = input.files && input.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = function (ev) {
    const img = new Image();
    img.onload = function () {
      customImages[key] = img;
      if (currentViewKey === key) setBackdropForView(key);
      openBackdropsModal();
      showToast(`Uploaded custom photo for ${SCENE_META[key].label}!`);
    };
    img.onerror=()=>showToast('Choose a valid JPG, PNG or WebP image.');
    img.src = ev.target.result;
  };
  reader.readAsDataURL(file);
}

function resetCustomBackdrop(key) {
  delete customImages[key];
  if (currentViewKey === key) setBackdropForView(key);
  openBackdropsModal();
  showToast(`Restored built-in scene for ${SCENE_META[key].label}`);
}

function resetAllBackdrops() {
  Object.keys(customImages).forEach(k => delete customImages[k]);
  setDimmer(30);
  setBackdropForView(currentViewKey);
  openBackdropsModal();
  showToast('All 8 scenes & dimmer reset to defaults!');
}

function openBackdropsModal() {
  if(turnBusy())return;
  const cardsHtml = Object.entries(SCENE_META).map(([k, meta]) => {
    const url = getThumbDataUrl(k);
    const isCur = k === currentViewKey;
    return `
      <div class="backdrop-card${isCur ? ' current-scene' : ''}">
        <button class="backdrop-thumb" style="background-image:url('${url}');" onclick="showScreen('${k}')" title="Jump to ${meta.label}"></button>
        <div style="font-size:0.82rem; font-weight:800; color:#fff;">${meta.label}</div>
        <div style="font-size:0.72rem; color:var(--muted);">${customImages[k] ? 'Custom Uploaded Photo' : meta.title}</div>
        <div style="display:flex; gap:6px; margin-top:auto;">
          <label class="ctrl-btn" style="flex:1; justify-content:center; font-size:0.74rem; padding:5px 7px;">
            📁 Upload Photo
            <input type="file" accept="image/png,image/jpeg,image/webp" style="display:none;" onchange="handleCustomBackdropUpload('${k}', this)">
          </label>
          ${customImages[k] ? `<button class="ctrl-btn" style="font-size:0.74rem; padding:5px 7px;" onclick="resetCustomBackdrop('${k}')">↺</button>` : ''}
        </div>
      </div>
    `;
  }).join('');

  openModal(`
    <div class="modal-top">
      <h3 style="color:var(--gold-light);">Backdrops &amp; dimmer</h3>
      <div style="display:flex; gap:6px;">
        <button class="ctrl-btn" onclick="togglePeek()">View photo</button><button class="ctrl-btn" onclick="resetAllBackdrops()">↺ Reset All</button>
        <button class="ctrl-btn" onclick="closeModal()">✕ Close</button>
      </div>
    </div>
    <div class="dimmer-row">
      <span style="font-weight:800; font-size:0.88rem; color:var(--ice-bright);">Background dimming</span>
      <input aria-label="Background dimming" type="range" min="0" max="75" value="${bgDimPercent}" oninput="setDimmer(this.value)">
      <span id="dimmer-val" style="font-weight:900; color:var(--gold-light); min-width:40px; text-align:right;">${bgDimPercent}%</span>
    </div>
    <div style="font-size:0.82rem; color:var(--muted);">Select a photo to open its game. Custom photos stay in this tab until you reload.</div>
    <div class="backdrop-grid">${cardsHtml}</div>
  `);
}

const fxCanvas = document.getElementById('snow-canvas');
const fxCtx = fxCanvas.getContext('2d');
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
const burstsCanvas=$('celebration'), fire=burstsCanvas.getContext('2d');
let snowMode = reduced?'off':'gentle'; // gentle | blizzard | off
let flakes = [];
let sparks = [];
let windTime = 0;

function cycleSnow() {
  snowMode = snowMode === 'gentle' ? 'blizzard' : snowMode === 'blizzard' ? 'off' : 'gentle';
  snowLabel(); buildFlakes();
}
function snowLabel(){
  const label=snowMode[0].toUpperCase()+snowMode.slice(1);
  $('snow-toggle').innerHTML=svg('snow')+'<span>'+label+'</span>';
  $('snow-toggle').title='Snow: '+label;
  $('snow-toggle').setAttribute('aria-label','Snow: '+label);
  $('snow-toggle').style.opacity=snowMode==='off'?'.58':'1';
}

function buildFlakes() {
  flakes = [];
  if (snowMode === 'off') return;
  const count = snowMode === 'blizzard' ? 240 : 100;
  for (let i = 0; i < count; i++) {
    flakes.push({
      x: Math.random() * fxCanvas.width,
      y: Math.random() * fxCanvas.height,
      r: Math.random() * (snowMode === 'blizzard' ? 2.6 : 1.65) + 0.5,
      vy: Math.random() * (snowMode === 'blizzard' ? 2.4 : 0.9) + 0.35,
      drift: Math.random() * 1.4 + 0.3,
      phase: Math.random() * Math.PI * 2,
      a: Math.random() * 0.56 + 0.18,
      star: Math.random() > 0.84
    });
  }
}

function resizeFx() {
  fxCanvas.width = window.innerWidth;
  fxCanvas.height = window.innerHeight;
  burstsCanvas.width=fxCanvas.width; burstsCanvas.height=fxCanvas.height; buildFlakes();
}

function triggerFireworks(bursts = 3, manual = false) {
  if(reduced && !manual)return;
  const colors = ['#38bdf8', '#e0f2fe', '#fbbf24', '#fde68a', '#f43f5e', '#ffffff'];
  for (let b = 0; b < bursts; b++) {
    setTimeout(() => {
      playSound('pop');
      const cx = fxCanvas.width * (0.16 + Math.random() * 0.68);
      const cy = fxCanvas.height * (0.14 + Math.random() * 0.44);
      const c = colors[Math.floor(Math.random() * colors.length)];
      for (let i = 0; i < 42; i++) {
        const ang = (Math.PI * 2 * i) / 42 + (Math.random() - 0.5) * 0.2;
        const spd = Math.random() * 4.8 + 1.8;
        sparks.push({
          x: cx, y: cy, vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd,
          life: 1, decay: Math.random() * 0.016 + 0.012,
          color: Math.random() > 0.3 ? c : '#fde68a', r: Math.random() * 2.5 + 1.1
        });
      }
    }, b * 220);
  }
}

let lastFrame=0;
function animateFx(now=0) {
  requestAnimationFrame(animateFx);
  if(now-lastFrame<1000/45)return;
  const dt=Math.min((now-lastFrame)/16.67,3);
  lastFrame=now;
  fire.clearRect(0,0,burstsCanvas.width,burstsCanvas.height);

  fxCtx.clearRect(0, 0, fxCanvas.width, fxCanvas.height);
  windTime += 0.012*dt;
  if (snowMode !== 'off') {
    for (let f of flakes) {
      f.y += f.vy*dt;
      f.x += dt*(Math.sin(windTime+f.phase)*f.drift*0.5+(snowMode==='blizzard'?1.5:0.11));
      if (f.y > fxCanvas.height + 8) { f.y = -8; f.x = Math.random() * fxCanvas.width; }
      if (f.x > fxCanvas.width + 8) f.x = -8;
      if (f.x < -8) f.x = fxCanvas.width + 8;

      fxCtx.save();
      fxCtx.globalAlpha = f.a*(0.85+Math.sin(windTime*2+f.phase)*0.15);
      fxCtx.fillStyle = '#e0f2fe';
      fxCtx.strokeStyle = '#bae6fd';
      if (f.star) {
        fxCtx.translate(f.x, f.y);
        fxCtx.lineWidth = 1;
        for (let k = 0; k < 3; k++) {
          fxCtx.rotate(Math.PI / 3);
          fxCtx.beginPath();
          fxCtx.moveTo(-f.r * 1.4, 0);
          fxCtx.lineTo(f.r * 1.4, 0);
          fxCtx.stroke();
        }
      } else {
        fxCtx.beginPath();
        fxCtx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
        fxCtx.fill();
      }
      fxCtx.restore();
    }
  }
  for (let i = sparks.length - 1; i >= 0; i--) {
    const p = sparks[i];
    const x=p.x,y=p.y;
    p.x+=p.vx*dt; p.y+=p.vy*dt; p.vy+=0.062*dt;
    p.vx*=Math.pow(.979,dt); p.vy*=Math.pow(.986,dt); p.life-=p.decay*dt;
    if(p.life<=0){sparks.splice(i,1);continue}
    fire.globalAlpha=p.life;
    fire.lineCap='round';fire.strokeStyle=p.color;fire.lineWidth=p.r*p.life;
    fire.beginPath();fire.moveTo(x-2*p.vx,y-2*p.vy);fire.lineTo(p.x,p.y);fire.stroke();
    fire.fillStyle='#fff9ce';fire.beginPath();fire.arc(p.x,p.y,p.r*.5,0,2*Math.PI);fire.fill();
  }
}

/* =====================================================================
   2. DISJOINT GENERAL B1+/B2 GAME QUESTION BANKS
   ===================================================================== */
const Q_BANK = [
  {"id":1,"game":"billionaire","category":"","level":"B1+","tier":1,"tag":"vocab_everyday","q":"Finishing her first marathon was a great ______ for Maya.","opts":["achievement","argument","accident","appointment"],"ans":0,"exp":"achievement: Something successful that you have done through effort.","hint":"Something successful that you have done through effort."},
  {"id":2,"game":"billionaire","category":"","level":"B1+","tier":1,"tag":"vocab_everyday","q":"I felt ______ before my interview because I was worried it would go badly.","opts":["anxious","amused","proud","cheerful"],"ans":0,"exp":"anxious: Worried about what might happen.","hint":"Worried about what might happen."},
  {"id":3,"game":"billionaire","category":"","level":"B1+","tier":1,"tag":"vocab_everyday","q":"We need to ______ a meeting for next Friday; can you find a time for everyone?","opts":["arrange","cancel","attend","forget"],"ans":0,"exp":"arrange: Organise or plan something.","hint":"Organise or plan something."},
  {"id":4,"game":"billionaire","category":"","level":"B1+","tier":1,"tag":"vocab_everyday","q":"His positive ______ towards learning helped him enjoy even difficult lessons.","opts":["attitude","address","appearance","arrival"],"ans":0,"exp":"attitude: A way of thinking or feeling about something.","hint":"A way of thinking or feeling about something."},
  {"id":5,"game":"billionaire","category":"","level":"B1+","tier":1,"tag":"vocab_everyday","q":"The bright window display is designed to ______ customers into the shop.","opts":["attract","ignore","prevent","separate"],"ans":0,"exp":"attract: Draw people's attention or interest.","hint":"Draw people's attention or interest."},
  {"id":6,"game":"billionaire","category":"","level":"B1+","tier":1,"tag":"vocab_everyday","q":"She tries to keep a healthy ______ between schoolwork and free time.","opts":["balance","distance","difference","border"],"ans":0,"exp":"balance: A situation in which things receive appropriate attention.","hint":"A situation in which things receive appropriate attention."},
  {"id":7,"game":"billionaire","category":"","level":"B1+","tier":1,"tag":"vocab_everyday","q":"We will ______ your success with a family dinner tonight.","opts":["celebrate","complain","compete","collect"],"ans":0,"exp":"celebrate: Do something special to mark a happy event.","hint":"Do something special to mark a happy event."},
  {"id":8,"game":"billionaire","category":"","level":"B1+","tier":1,"tag":"vocab_everyday","q":"Before buying a laptop, ______ the prices in several shops.","opts":["compare","confirm","collect","connect"],"ans":0,"exp":"compare: Look at two or more things to find similarities and differences.","hint":"Look at two or more things to find similarities and differences."},
  {"id":9,"game":"billionaire","category":"","level":"B1+","tier":1,"tag":"vocab_everyday","q":"I respect your opinion, but I ______ with your conclusion.","opts":["disagree","depend","deal","dream"],"ans":0,"exp":"disagree: Have a different opinion.","hint":"Have a different opinion."},
  {"id":10,"game":"billionaire","category":"","level":"B1+","tier":1,"tag":"vocab_everyday","q":"Water and sleep are ______ for good health; we cannot do without them.","opts":["essential","optional","temporary","ordinary"],"ans":0,"exp":"essential: Completely necessary.","hint":"Completely necessary."},
  {"id":11,"game":"billionaire","category":"","level":"B1+","tier":1,"tag":"vocab_everyday","q":"The tune sounded ______, as if I had heard it many times before.","opts":["familiar","foreign","silent","rare"],"ans":0,"exp":"familiar: Known or easily recognised.","hint":"Known or easily recognised."},
  {"id":12,"game":"billionaire","category":"","level":"B1+","tier":1,"tag":"vocab_everyday","q":"She was ______ enough to share her last slice of pizza with me.","opts":["generous","greedy","strict","rude"],"ans":0,"exp":"generous: Willing to give or share.","hint":"Willing to give or share."},
  {"id":13,"game":"billionaire","category":"","level":"B1+","tier":2,"tag":"vocab_everyday","q":"The young pianist gave an ______ performance that amazed the audience.","opts":["impressive","ordinary","dreadful","careless"],"ans":0,"exp":"impressive: Making people admire something.","hint":"Making people admire something."},
  {"id":14,"game":"billionaire","category":"","level":"B1+","tier":2,"tag":"vocab_everyday","q":"Please ______ us if the train is cancelled, so we can change our plans.","opts":["inform","refuse","contain","hide"],"ans":0,"exp":"inform: Give someone information.","hint":"Give someone information."},
  {"id":15,"game":"billionaire","category":"","level":"B1+","tier":2,"tag":"vocab_everyday","q":"With the sky so dark, it is ______ to rain soon.","opts":["likely","unusual","impossible","unclear"],"ans":0,"exp":"likely: Probably going to happen.","hint":"Probably going to happen."},
  {"id":16,"game":"billionaire","category":"","level":"B1+","tier":2,"tag":"vocab_everyday","q":"Did you ______ that the bakery has changed its name?","opts":["notice","imagine","invent","announce"],"ans":0,"exp":"notice: Become aware of something by seeing or hearing it.","hint":"Become aware of something by seeing or hearing it."},
  {"id":17,"game":"billionaire","category":"","level":"B1+","tier":2,"tag":"vocab_everyday","q":"The exchange programme gives students an ______ to study abroad.","opts":["opportunity","excuse","instruction","obligation"],"ans":0,"exp":"opportunity: A chance to do something.","hint":"A chance to do something."},
  {"id":18,"game":"billionaire","category":"","level":"B1+","tier":2,"tag":"vocab_everyday","q":"It looked like an ______ notebook, with nothing special about it.","opts":["ordinary","luxurious","unusual","remarkable"],"ans":0,"exp":"ordinary: Normal, not special or unusual.","hint":"Normal, not special or unusual."},
  {"id":19,"game":"billionaire","category":"","level":"B2","tier":2,"tag":"vocab_b2","q":"She has an ______ goal: to open her own restaurant before she turns thirty.","opts":["ambitious","modest","accidental","pointless"],"ans":0,"exp":"ambitious: Showing a strong desire to achieve something difficult.","hint":"Showing a strong desire to achieve something difficult."},
  {"id":20,"game":"billionaire","category":"","level":"B2","tier":2,"tag":"vocab_b2","q":"Don't ______ the shop is closed just because the lights are off; check the opening hours.","opts":["assume","deny","announce","prove"],"ans":0,"exp":"assume: Accept something as true without proof.","hint":"Accept something as true without proof."},
  {"id":21,"game":"billionaire","category":"","level":"B2","tier":2,"tag":"vocab_b2","q":"Wear ______ clothing for your interview: a neat shirt and trousers rather than beachwear.","opts":["appropriate","unsuitable","informal","ridiculous"],"ans":0,"exp":"appropriate: Suitable for a particular situation.","hint":"Suitable for a particular situation."},
  {"id":22,"game":"billionaire","category":"","level":"B2","tier":2,"tag":"vocab_b2","q":"The photographer managed to ______ the exact moment the fireworks began.","opts":["capture","erase","avoid","destroy"],"ans":0,"exp":"capture: Record something in a photograph, film or sound.","hint":"Record something in a photograph, film or sound."},
  {"id":23,"game":"billionaire","category":"","level":"B2","tier":2,"tag":"vocab_b2","q":"Everyone can ______ to the discussion by sharing an idea.","opts":["contribute","interfere","object","withdraw"],"ans":0,"exp":"contribute: Give something to help a common purpose.","hint":"Give something to help a common purpose."},
  {"id":24,"game":"billionaire","category":"","level":"B2","tier":2,"tag":"vocab_b2","q":"Looking after three young children can be physically and mentally ______.","opts":["demanding","effortless","pointless","relaxing"],"ans":0,"exp":"demanding: Needing a great deal of effort and attention.","hint":"Needing a great deal of effort and attention."},
  {"id":25,"game":"billionaire","category":"","level":"B2","tier":3,"tag":"vocab_b2","q":"You can express your opinion clearly and firmly without being rude; try to be more ______.","opts":["assertive","aggressive","hesitant","passive"],"ans":0,"exp":"assertive: Confident in expressing your rights and views respectfully.","hint":"Confident in expressing your rights and views respectfully."},
  {"id":26,"game":"billionaire","category":"","level":"B2","tier":3,"tag":"vocab_b2","q":"The review only praises products from the writer's own company; it is clearly ______.","opts":["biased","balanced","neutral","objective"],"ans":0,"exp":"biased: Unfairly favouring one side.","hint":"Unfairly favouring one side."},
  {"id":27,"game":"billionaire","category":"","level":"B2","tier":3,"tag":"vocab_b2","q":"Her evidence was so ______ that nearly everyone changed their opinion.","opts":["compelling","irrelevant","weak","contradictory"],"ans":0,"exp":"compelling: Very persuasive or interesting.","hint":"Very persuasive or interesting."},
  {"id":28,"game":"billionaire","category":"","level":"B2","tier":3,"tag":"vocab_b2","q":"We are becoming more ______ of how much plastic we use every day.","opts":["conscious","ignorant","careless","doubtful"],"ans":0,"exp":"conscious: Aware of something.","hint":"Aware of something."},
  {"id":29,"game":"billionaire","category":"","level":"B2","tier":3,"tag":"vocab_b2","q":"The proposal was ______: it caused strong disagreement throughout the community.","opts":["controversial","routine","unanimous","unremarkable"],"ans":0,"exp":"controversial: Causing public disagreement or debate.","hint":"Causing public disagreement or debate."},
  {"id":30,"game":"billionaire","category":"","level":"B2","tier":3,"tag":"vocab_b2","q":"A report based on solid evidence from trusted sources is more ______ than an anonymous rumour.","opts":["credible","doubtful","fictional","absurd"],"ans":0,"exp":"credible: Believable and worthy of trust.","hint":"Believable and worthy of trust."},
  {"id":31,"game":"billionaire","category":"","level":"B2","tier":3,"tag":"vocab_b2","q":"He became ______ when I questioned his decision and immediately tried to justify it.","opts":["defensive","receptive","relaxed","indifferent"],"ans":0,"exp":"defensive: Quick to protect yourself from criticism.","hint":"Quick to protect yourself from criticism."},
  {"id":32,"game":"billionaire","category":"","level":"B2","tier":3,"tag":"vocab_b2","q":"The message was not sent accidentally; it was a ______ choice.","opts":["deliberate","random","unintentional","careless"],"ans":0,"exp":"deliberate: Done intentionally.","hint":"Done intentionally."},
  {"id":33,"game":"billionaire","category":"","level":"B2","tier":3,"tag":"vocab_b2","q":"The coach did not want one defeat to ______ the young players from trying again.","opts":["discourage","motivate","inspire","prepare"],"ans":0,"exp":"discourage: Make someone less confident or willing to do something.","hint":"Make someone less confident or willing to do something."},
  {"id":34,"game":"billionaire","category":"","level":"B2","tier":3,"tag":"vocab_b2","q":"The teacher placed special ______ on clear pronunciation rather than speed.","opts":["emphasis","pressure","doubt","restriction"],"ans":0,"exp":"emphasis: Special importance or attention given to something.","hint":"Special importance or attention given to something."},
  {"id":35,"game":"billionaire","category":"","level":"B2","tier":3,"tag":"vocab_b2","q":"The two accounts are ______ different; they have nothing in common.","opts":["entirely","slightly","partly","almost"],"ans":0,"exp":"entirely: Completely or totally.","hint":"Completely or totally."},
  {"id":36,"game":"billionaire","category":"","level":"B2","tier":3,"tag":"vocab_b2","q":"The plan was ______ because it relied on information that was not true.","opts":["flawed","perfect","foolproof","complete"],"ans":0,"exp":"flawed: Having a weakness or mistake.","hint":"Having a weakness or mistake."},
  {"id":37,"game":"monopoly","category":"","level":"B1+","tier":1,"tag":"vocab_everyday","q":"We have set a monthly ______ of $100 for entertainment.","opts":["budget","salary","receipt","loan"],"ans":0,"exp":"budget: A plan for how much money you can spend.","hint":"A plan for how much money you can spend."},
  {"id":38,"game":"monopoly","category":"","level":"B1+","tier":1,"tag":"vocab_everyday","q":"Does the hotel ______ extra for parking?","opts":["charge","lend","owe","refund"],"ans":0,"exp":"charge: Ask someone to pay a price for a service.","hint":"Ask someone to pay a price for a service."},
  {"id":39,"game":"monopoly","category":"","level":"B1+","tier":1,"tag":"vocab_everyday","q":"A ______ asked the shop assistant for help choosing a coat.","opts":["customer","supplier","employee","owner"],"ans":0,"exp":"customer: A person who buys goods or services.","hint":"A person who buys goods or services."},
  {"id":40,"game":"monopoly","category":"","level":"B1+","tier":1,"tag":"vocab_everyday","q":"Students receive a 20% ______ on museum tickets, so they pay less.","opts":["discount","deposit","fine","tax"],"ans":0,"exp":"discount: A reduction in the usual price.","hint":"A reduction in the usual price."},
  {"id":41,"game":"monopoly","category":"","level":"B1+","tier":1,"tag":"vocab_everyday","q":"She works on Saturdays to ______ extra money.","opts":["earn","spend","waste","lose"],"ans":0,"exp":"earn: Receive money for work you do.","hint":"Receive money for work you do."},
  {"id":42,"game":"monopoly","category":"","level":"B1+","tier":1,"tag":"vocab_everyday","q":"His monthly ______ from his job and other sources is enough to cover living costs.","opts":["income","rent","bill","debt"],"ans":0,"exp":"income: Money received regularly.","hint":"Money received regularly."},
  {"id":43,"game":"monopoly","category":"","level":"B1+","tier":1,"tag":"vocab_everyday","q":"They pay $600 in ______ each month to live in the flat.","opts":["rent","profit","tip","prize"],"ans":0,"exp":"rent: Money paid regularly to use a property.","hint":"Money paid regularly to use a property."},
  {"id":44,"game":"monopoly","category":"","level":"B1+","tier":1,"tag":"vocab_everyday","q":"Keep your ______ as proof that you paid for the shoes.","opts":["receipt","menu","passport","ticket"],"ans":0,"exp":"receipt: A document showing that payment has been made.","hint":"A document showing that payment has been made."},
  {"id":45,"game":"monopoly","category":"","level":"B1+","tier":1,"tag":"vocab_everyday","q":"The language course has a registration ______ of $25.","opts":["fee","reward","wage","bonus"],"ans":0,"exp":"fee: Money paid for a service or professional activity.","hint":"Money paid for a service or professional activity."},
  {"id":46,"game":"monopoly","category":"","level":"B1+","tier":1,"tag":"vocab_everyday","q":"I'm going to ______ for a new bicycle instead of spending all my pocket money.","opts":["save up","give away","pay back","throw out"],"ans":0,"exp":"save up: Keep money gradually for a future purchase.","hint":"Keep money gradually for a future purchase."},
  {"id":47,"game":"monopoly","category":"","level":"B1+","tier":1,"tag":"vocab_everyday","q":"She receives a fixed monthly ______ from the company she works for.","opts":["salary","discount","fare","deposit"],"ans":0,"exp":"salary: Regular payment from an employer.","hint":"Regular payment from an employer."},
  {"id":48,"game":"monopoly","category":"","level":"B1+","tier":1,"tag":"vocab_everyday","q":"The online shop offers free ______, so bringing the order to your home costs nothing.","opts":["delivery","advertising","storage","membership"],"ans":0,"exp":"delivery: Taking goods to the person who ordered them.","hint":"Taking goods to the person who ordered them."},
  {"id":49,"game":"monopoly","category":"","level":"B1+","tier":2,"tag":"vocab_everyday","q":"You can ______ your tickets online rather than buying them at the door.","opts":["purchase","sell","return","exchange"],"ans":0,"exp":"purchase: Buy something.","hint":"Buy something."},
  {"id":50,"game":"monopoly","category":"","level":"B1+","tier":2,"tag":"vocab_everyday","q":"The shop accepts ______ by cash or card.","opts":["payment","feedback","advice","delivery"],"ans":0,"exp":"payment: Money paid for something.","hint":"Money paid for something."},
  {"id":51,"game":"monopoly","category":"","level":"B1+","tier":2,"tag":"vocab_everyday","q":"The painting has increased in ______ since the artist became famous.","opts":["value","size","weight","length"],"ans":0,"exp":"value: The amount of money something is worth.","hint":"The amount of money something is worth."},
  {"id":52,"game":"monopoly","category":"","level":"B1+","tier":2,"tag":"vocab_everyday","q":"They started a small ______ selling handmade candles.","opts":["business","journey","hobby","holiday"],"ans":0,"exp":"business: An organised activity that provides goods or services for money.","hint":"An organised activity that provides goods or services for money."},
  {"id":53,"game":"monopoly","category":"","level":"B1+","tier":2,"tag":"vocab_everyday","q":"After borrowing money from the bank, he spent years paying off his ______.","opts":["debt","bonus","profit","salary"],"ans":0,"exp":"debt: Money that you owe to someone.","hint":"Money that you owe to someone."},
  {"id":54,"game":"monopoly","category":"","level":"B1+","tier":2,"tag":"vocab_everyday","q":"We booked six months in ______ so we could get the cheapest tickets.","opts":["advance","return","charge","detail"],"ans":0,"exp":"advance: Before a planned event or time.","hint":"Before a planned event or time."},
  {"id":55,"game":"monopoly","category":"","level":"B2","tier":2,"tag":"vocab_b2","q":"For many families, electricity is a major monthly ______.","opts":["expense","earning","reward","saving"],"ans":0,"exp":"expense: Money that must be spent.","hint":"Money that must be spent."},
  {"id":56,"game":"monopoly","category":"","level":"B2","tier":2,"tag":"vocab_b2","q":"We paid a small ______ to reserve the apartment and will pay the rest later.","opts":["deposit","fine","profit","tip"],"ans":0,"exp":"deposit: An initial payment to reserve or secure something.","hint":"An initial payment to reserve or secure something."},
  {"id":57,"game":"monopoly","category":"","level":"B2","tier":2,"tag":"vocab_b2","q":"The builder gave us an ______ of the repair cost, not a final bill.","opts":["estimate","invoice","receipt","guarantee"],"ans":0,"exp":"estimate: An approximate calculation.","hint":"An approximate calculation."},
  {"id":58,"game":"monopoly","category":"","level":"B2","tier":2,"tag":"vocab_b2","q":"The café decided to ______ in a new oven to improve its service.","opts":["invest","borrow","withdraw","owe"],"ans":0,"exp":"invest: Put money or resources into something for future benefit.","hint":"Put money or resources into something for future benefit."},
  {"id":59,"game":"monopoly","category":"","level":"B2","tier":2,"tag":"vocab_b2","q":"After paying all its costs, the shop made a ______ of $500.","opts":["profit","loss","debt","loan"],"ans":0,"exp":"profit: Money remaining after costs have been deducted.","hint":"Money remaining after costs have been deducted."},
  {"id":60,"game":"monopoly","category":"","level":"B2","tier":2,"tag":"vocab_b2","q":"The price was ______ for the quality of the meal; it wasn't too high.","opts":["reasonable","excessive","unfair","ridiculous"],"ans":0,"exp":"reasonable: Fair and not more than what is acceptable.","hint":"Fair and not more than what is acceptable."},
  {"id":61,"game":"monopoly","category":"","level":"B2","tier":3,"tag":"vocab_b2","q":"The company's delivery van is a valuable ______ that it owns and uses for work.","opts":["asset","liability","expense","tax"],"ans":0,"exp":"asset: Something valuable owned by a person or organisation.","hint":"Something valuable owned by a person or organisation."},
  {"id":62,"game":"monopoly","category":"","level":"B2","tier":3,"tag":"vocab_b2","q":"The hotel kept its prices ______ to attract guests away from similar hotels.","opts":["competitive","excessive","fixed","unaffordable"],"ans":0,"exp":"competitive: Able to compete favourably with others.","hint":"Able to compete favourably with others."},
  {"id":63,"game":"monopoly","category":"","level":"B2","tier":3,"tag":"vocab_b2","q":"A person buying food or clothing for personal use is a ______.","opts":["consumer","producer","retailer","landlord"],"ans":0,"exp":"consumer: Someone who purchases or uses goods and services.","hint":"Someone who purchases or uses goods and services."},
  {"id":64,"game":"monopoly","category":"","level":"B2","tier":3,"tag":"vocab_b2","q":"Both parties signed a legally binding ______ to set out their responsibilities.","opts":["contract","receipt","brochure","advertisement"],"ans":0,"exp":"contract: A formal agreement between parties.","hint":"A formal agreement between parties."},
  {"id":65,"game":"monopoly","category":"","level":"B2","tier":3,"tag":"vocab_b2","q":"The LED lighting was ______ because it saved enough electricity to justify its cost.","opts":["cost-effective","wasteful","extravagant","inefficient"],"ans":0,"exp":"cost-effective: Giving good results for the money spent.","hint":"Giving good results for the money spent."},
  {"id":66,"game":"monopoly","category":"","level":"B2","tier":3,"tag":"vocab_b2","q":"The store will ______ $10 from the total because of your voucher.","opts":["deduct","add","multiply","raise"],"ans":0,"exp":"deduct: Subtract an amount from a total.","hint":"Subtract an amount from a total."},
  {"id":67,"game":"monopoly","category":"","level":"B2","tier":3,"tag":"vocab_b2","q":"The firm sought ______ advice to solve its money problems.","opts":["financial","medical","legal","technical"],"ans":0,"exp":"financial: Connected with money management.","hint":"Connected with money management."},
  {"id":68,"game":"monopoly","category":"","level":"B2","tier":3,"tag":"vocab_b2","q":"Rather than paying the full price today, we will pay the final ______ next month.","opts":["instalment","receipt","discount","bonus"],"ans":0,"exp":"instalment: One of several payments made over a period of time.","hint":"One of several payments made over a period of time."},
  {"id":69,"game":"monopoly","category":"","level":"B2","tier":3,"tag":"vocab_b2","q":"Regular ______ keeps the elevator working and prevents breakdowns.","opts":["maintenance","demolition","neglect","replacement"],"ans":0,"exp":"maintenance: Work done to keep something in good condition.","hint":"Work done to keep something in good condition."},
  {"id":70,"game":"monopoly","category":"","level":"B2","tier":3,"tag":"vocab_b2","q":"The house and surrounding land are private ______.","opts":["property","income","salary","inventory"],"ans":0,"exp":"property: Land, buildings or other possessions owned by someone.","hint":"Land, buildings or other possessions owned by someone."},
  {"id":71,"game":"monopoly","category":"","level":"B2","tier":3,"tag":"vocab_b2","q":"The cinema's ticket sales are its main source of ______.","opts":["revenue","expenditure","debt","loss"],"ans":0,"exp":"revenue: Income received by a business or organisation.","hint":"Income received by a business or organisation."},
  {"id":72,"game":"monopoly","category":"","level":"B2","tier":3,"tag":"vocab_b2","q":"The small restaurant needs a ______ business model that it can maintain for years.","opts":["sustainable","temporary","short-lived","wasteful"],"ans":0,"exp":"sustainable: Able to be continued over a long period.","hint":"Able to be continued over a long period."},
  {"id":73,"game":"wheel","category":"","level":"B1+","tier":1,"tag":"vocab_everyday","q":"We were ______ by how quickly the children solved the puzzle.","opts":["amazed","bored","annoyed","upset"],"ans":0,"exp":"amazed: Very surprised and impressed.","hint":"Very surprised and impressed."},
  {"id":74,"game":"wheel","category":"","level":"B1+","tier":1,"tag":"vocab_everyday","q":"I was ______ when my neighbour played loud music at midnight.","opts":["annoyed","delighted","relaxed","satisfied"],"ans":0,"exp":"annoyed: Slightly angry or irritated.","hint":"Slightly angry or irritated."},
  {"id":75,"game":"wheel","category":"","level":"B1+","tier":1,"tag":"vocab_everyday","q":"It was ______ of her to speak in front of such a large audience despite her fear.","opts":["brave","careless","selfish","lazy"],"ans":0,"exp":"brave: Showing courage in a difficult situation.","hint":"Showing courage in a difficult situation."},
  {"id":76,"game":"wheel","category":"","level":"B1+","tier":1,"tag":"vocab_everyday","q":"The elephant was ______ compared with the tiny dog.","opts":["enormous","tiny","narrow","little"],"ans":0,"exp":"enormous: Extremely large.","hint":"Extremely large."},
  {"id":77,"game":"wheel","category":"","level":"B1+","tier":1,"tag":"vocab_everyday","q":"The students were ______ about the trip and couldn't wait to go.","opts":["enthusiastic","uninterested","reluctant","bored"],"ans":0,"exp":"enthusiastic: Showing strong interest and excitement.","hint":"Showing strong interest and excitement."},
  {"id":78,"game":"wheel","category":"","level":"B1+","tier":1,"tag":"vocab_everyday","q":"The bird managed to ______ through the open window.","opts":["escape","enter","remain","return"],"ans":0,"exp":"escape: Get away from a place or situation.","hint":"Get away from a place or situation."},
  {"id":79,"game":"wheel","category":"","level":"B1+","tier":1,"tag":"vocab_everyday","q":"He invented an ______ for being late instead of admitting he forgot the time.","opts":["excuse","appointment","invitation","achievement"],"ans":0,"exp":"excuse: A reason given to explain a fault or failure.","hint":"A reason given to explain a fault or failure."},
  {"id":80,"game":"wheel","category":"","level":"B1+","tier":1,"tag":"vocab_everyday","q":"We missed the bus, but ______ a friend offered us a lift.","opts":["fortunately","unfortunately","suddenly","silently"],"ans":0,"exp":"fortunately: As a result of good luck.","hint":"As a result of good luck."},
  {"id":81,"game":"wheel","category":"","level":"B1+","tier":1,"tag":"vocab_everyday","q":"Please be ______ and tell me exactly what happened, even if it is embarrassing.","opts":["honest","dishonest","secretive","confused"],"ans":0,"exp":"honest: Truthful and not trying to deceive.","hint":"Truthful and not trying to deceive."},
  {"id":82,"game":"wheel","category":"","level":"B1+","tier":1,"tag":"vocab_everyday","q":"The project will ______ students from all three classes; everyone will have a role.","opts":["involve","exclude","reject","prevent"],"ans":0,"exp":"involve: Include someone or something as part of an activity.","hint":"Include someone or something as part of an activity."},
  {"id":83,"game":"wheel","category":"","level":"B1+","tier":1,"tag":"vocab_everyday","q":"Did she ______ the new timetable during the meeting, or say nothing about it?","opts":["mention","invent","deny","hide"],"ans":0,"exp":"mention: Refer to something briefly.","hint":"Refer to something briefly."},
  {"id":84,"game":"wheel","category":"","level":"B1+","tier":1,"tag":"vocab_everyday","q":"I made a ______ in the address and sent the parcel to the wrong house.","opts":["mistake","decision","plan","choice"],"ans":0,"exp":"mistake: An error or something done incorrectly.","hint":"An error or something done incorrectly."},
  {"id":85,"game":"wheel","category":"","level":"B1+","tier":1,"tag":"vocab_everyday","q":"The school choir will ______ at the festival, singing three songs.","opts":["perform","practise","observe","attend"],"ans":0,"exp":"perform: Present music, drama or another act to an audience.","hint":"Present music, drama or another act to an audience."},
  {"id":86,"game":"wheel","category":"","level":"B1+","tier":1,"tag":"vocab_everyday","q":"He was ______ enough to say please and thank you to the server.","opts":["polite","rude","impatient","arrogant"],"ans":0,"exp":"polite: Showing good manners and respect.","hint":"Showing good manners and respect."},
  {"id":87,"game":"wheel","category":"","level":"B1+","tier":1,"tag":"vocab_everyday","q":"Because of the storm, we had to ______ the football match until Monday.","opts":["postpone","complete","attend","begin"],"ans":0,"exp":"postpone: Arrange for something to happen at a later time.","hint":"Arrange for something to happen at a later time."},
  {"id":88,"game":"wheel","category":"","level":"B1+","tier":1,"tag":"vocab_everyday","q":"Wearing a helmet can help ______ serious head injuries.","opts":["prevent","cause","increase","create"],"ans":0,"exp":"prevent: Stop something from happening.","hint":"Stop something from happening."},
  {"id":89,"game":"wheel","category":"","level":"B1+","tier":1,"tag":"vocab_everyday","q":"Her parents were ______ of her hard work and excellent results.","opts":["proud","ashamed","jealous","doubtful"],"ans":0,"exp":"proud: Feeling satisfaction about an achievement.","hint":"Feeling satisfaction about an achievement."},
  {"id":90,"game":"wheel","category":"","level":"B1+","tier":1,"tag":"vocab_everyday","q":"Can you ______ a good film for us to watch tonight?","opts":["recommend","criticise","avoid","cancel"],"ans":0,"exp":"recommend: Suggest something as a good choice.","hint":"Suggest something as a good choice."},
  {"id":91,"game":"wheel","category":"","level":"B2","tier":3,"tag":"vocab_b2","q":"A sponge can ______ water quickly.","opts":["absorb","release","produce","repel"],"ans":0,"exp":"absorb: Take in liquid, information or energy.","hint":"Take in liquid, information or energy."},
  {"id":92,"game":"wheel","category":"","level":"B2","tier":3,"tag":"vocab_b2","q":"I was ______ when my quiet friend won the singing contest; I had never heard him sing.","opts":["astonished","unconcerned","expecting","bored"],"ans":0,"exp":"astonished: Extremely surprised.","hint":"Extremely surprised."},
  {"id":93,"game":"wheel","category":"","level":"B2","tier":3,"tag":"vocab_b2","q":"With her training and experience, she is ______ of leading the entire project.","opts":["capable","incapable","unwilling","unaware"],"ans":0,"exp":"capable: Having the ability to do something.","hint":"Having the ability to do something."},
  {"id":94,"game":"wheel","category":"","level":"B2","tier":3,"tag":"vocab_b2","q":"Training for a marathon takes real ______ and regular effort over many months.","opts":["commitment","indifference","hesitation","distraction"],"ans":0,"exp":"commitment: A promise or willingness to give time and effort.","hint":"A promise or willingness to give time and effort."},
  {"id":95,"game":"wheel","category":"","level":"B2","tier":3,"tag":"vocab_b2","q":"After losing the keys and missing the train, he was ______ to find a way home.","opts":["desperate","content","indifferent","unconcerned"],"ans":0,"exp":"desperate: Feeling an urgent need for something or a solution.","hint":"Feeling an urgent need for something or a solution."},
  {"id":96,"game":"wheel","category":"","level":"B2","tier":3,"tag":"vocab_b2","q":"The building work will ______ lessons with noise and delays.","opts":["disrupt","assist","restore","complete"],"ans":0,"exp":"disrupt: Interrupt something and stop it running normally.","hint":"Interrupt something and stop it running normally."},
  {"id":97,"game":"wheel","category":"","level":"B2","tier":3,"tag":"vocab_b2","q":"She was absolutely ______ when her dream university accepted her.","opts":["ecstatic","miserable","impatient","unimpressed"],"ans":0,"exp":"ecstatic: Extremely happy and excited.","hint":"Extremely happy and excited."},
  {"id":98,"game":"wheel","category":"","level":"B2","tier":3,"tag":"vocab_b2","q":"The new system should ______ unnecessary paperwork completely.","opts":["eliminate","generate","increase","retain"],"ans":0,"exp":"eliminate: Remove something completely.","hint":"Remove something completely."},
  {"id":99,"game":"wheel","category":"","level":"B2","tier":3,"tag":"vocab_b2","q":"To be ______, I did not enjoy the film at all.","opts":["frank","vague","secretive","doubtful"],"ans":0,"exp":"frank: Honest and direct, even about unpleasant things.","hint":"Honest and direct, even about unpleasant things."},
  {"id":100,"game":"wheel","category":"","level":"B2","tier":3,"tag":"vocab_b2","q":"Do you think you can ______ the pressure of organising an event for 300 people?","opts":["handle","escape","deny","ignore"],"ans":0,"exp":"handle: Deal with a difficult situation successfully.","hint":"Deal with a difficult situation successfully."},
  {"id":101,"game":"wheel","category":"","level":"B2","tier":3,"tag":"vocab_b2","q":"The athlete's recovery in just two weeks seemed ______; nobody expected it.","opts":["incredible","predictable","ordinary","likely"],"ans":0,"exp":"incredible: Difficult to believe because it is so remarkable.","hint":"Difficult to believe because it is so remarkable."},
  {"id":102,"game":"wheel","category":"","level":"B2","tier":3,"tag":"vocab_b2","q":"Once the bus had broken down, a delay was ______; there was no way to avoid it.","opts":["inevitable","unlikely","optional","avoidable"],"ans":0,"exp":"inevitable: Certain to happen and impossible to prevent.","hint":"Certain to happen and impossible to prevent."},
  {"id":103,"game":"wheel","category":"","level":"B2","tier":3,"tag":"vocab_b2","q":"The musician was highly ______, inspiring a whole generation of artists.","opts":["influential","unknown","irrelevant","powerless"],"ans":0,"exp":"influential: Having a strong effect on other people or events.","hint":"Having a strong effect on other people or events."},
  {"id":104,"game":"wheel","category":"","level":"B2","tier":3,"tag":"vocab_b2","q":"We thought the meeting was cancelled, but that was a ______; it was only moved to another room.","opts":["misunderstanding","agreement","confirmation","solution"],"ans":0,"exp":"misunderstanding: A situation in which something is interpreted incorrectly.","hint":"A situation in which something is interpreted incorrectly."},
  {"id":105,"game":"wheel","category":"","level":"B2","tier":3,"tag":"vocab_b2","q":"Living abroad gave me a new ______ on my own culture.","opts":["perspective","schedule","routine","direction"],"ans":0,"exp":"perspective: A particular way of thinking about something.","hint":"A particular way of thinking about something."},
  {"id":106,"game":"wheel","category":"","level":"B2","tier":3,"tag":"vocab_b2","q":"He was ______ to try the unfamiliar dish and had to be persuaded.","opts":["reluctant","eager","keen","enthusiastic"],"ans":0,"exp":"reluctant: Unwilling or hesitant to do something.","hint":"Unwilling or hesitant to do something."},
  {"id":107,"game":"wheel","category":"","level":"B2","tier":3,"tag":"vocab_b2","q":"Despite several setbacks, she remained ______ and quickly recovered her confidence.","opts":["resilient","fragile","helpless","defeated"],"ans":0,"exp":"resilient: Able to recover from difficulties.","hint":"Able to recover from difficulties."},
  {"id":108,"game":"wheel","category":"","level":"B2","tier":3,"tag":"vocab_b2","q":"Don't ______ the time needed for the climb; it may take much longer than you think.","opts":["underestimate","overstate","measure","calculate exactly"],"ans":0,"exp":"underestimate: Think something is smaller or less difficult than it really is.","hint":"Think something is smaller or less difficult than it really is."},
  {"id":109,"game":"jeopardy","category":"People & Feelings","level":"B1+","tier":1,"tag":"vocab_everyday","q":"Even when the plane shook, he stayed ______ and did not panic.","opts":["calm","angry","nervous","excited"],"ans":0,"exp":"calm: Relaxed and not worried.","hint":"Relaxed and not worried."},
  {"id":110,"game":"jeopardy","category":"People & Feelings","level":"B1+","tier":1,"tag":"vocab_everyday","q":"My grandmother was ______ to see us after so many months apart.","opts":["delighted","disappointed","furious","lonely"],"ans":0,"exp":"delighted: Very pleased.","hint":"Very pleased."},
  {"id":111,"game":"jeopardy","category":"People & Feelings","level":"B1+","tier":1,"tag":"vocab_everyday","q":"The receptionist was ______, smiling and chatting with every visitor.","opts":["friendly","hostile","cold","unpleasant"],"ans":0,"exp":"friendly: Kind and pleasant towards other people.","hint":"Kind and pleasant towards other people."},
  {"id":112,"game":"jeopardy","category":"People & Feelings","level":"B1+","tier":1,"tag":"vocab_everyday","q":"He felt ______ when his best friend spent all her time with someone else.","opts":["jealous","grateful","satisfied","secure"],"ans":0,"exp":"jealous: Unhappy because you fear losing someone's attention or affection.","hint":"Unhappy because you fear losing someone's attention or affection."},
  {"id":113,"game":"jeopardy","category":"People & Feelings","level":"B1+","tier":1,"tag":"vocab_everyday","q":"Although only sixteen, he handled the disagreement in a very ______ way, like a responsible adult.","opts":["mature","childish","silly","thoughtless"],"ans":0,"exp":"mature: Behaving in a sensible, adult way.","hint":"Behaving in a sensible, adult way."},
  {"id":114,"game":"jeopardy","category":"People & Feelings","level":"B2","tier":3,"tag":"vocab_b2","q":"She dismissed everyone's ideas because she thought she was better than them; that was ______.","opts":["arrogant","modest","humble","courteous"],"ans":0,"exp":"arrogant: Believing that you are more important or able than others.","hint":"Believing that you are more important or able than others."},
  {"id":115,"game":"jeopardy","category":"People & Feelings","level":"B2","tier":3,"tag":"vocab_b2","q":"The nurse was ______ towards patients who were frightened or in pain.","opts":["compassionate","cruel","indifferent","harsh"],"ans":0,"exp":"compassionate: Showing sympathy and a wish to help people who suffer.","hint":"Showing sympathy and a wish to help people who suffer."},
  {"id":116,"game":"jeopardy","category":"People & Feelings","level":"B2","tier":3,"tag":"vocab_b2","q":"A good listener is ______ and tries to understand how the other person feels.","opts":["empathetic","judgemental","insensitive","apathetic"],"ans":0,"exp":"empathetic: Able to understand and share another person's feelings.","hint":"Able to understand and share another person's feelings."},
  {"id":117,"game":"jeopardy","category":"People & Feelings","level":"B2","tier":3,"tag":"vocab_b2","q":"She felt ______ about her abilities and constantly needed reassurance.","opts":["insecure","assured","confident","composed"],"ans":0,"exp":"insecure: Lacking confidence in yourself.","hint":"Lacking confidence in yourself."},
  {"id":118,"game":"jeopardy","category":"People & Feelings","level":"B2","tier":3,"tag":"vocab_b2","q":"He felt ______ after being unfairly blamed for a colleague's mistake.","opts":["resentful","thankful","content","forgiving"],"ans":0,"exp":"resentful: Feeling bitter or angry about unfair treatment.","hint":"Feeling bitter or angry about unfair treatment."},
  {"id":119,"game":"jeopardy","category":"Everyday Life","level":"B1+","tier":1,"tag":"vocab_everyday","q":"His desk was ______, with papers and cables scattered everywhere.","opts":["messy","tidy","empty","organised"],"ans":0,"exp":"messy: Untidy or disordered.","hint":"Untidy or disordered."},
  {"id":120,"game":"jeopardy","category":"Everyday Life","level":"B1+","tier":1,"tag":"vocab_everyday","q":"There are several parks and cafés in our ______, all within a short walk from home.","opts":["neighbourhood","country","continent","province"],"ans":0,"exp":"neighbourhood: An area around the place where someone lives.","hint":"An area around the place where someone lives."},
  {"id":121,"game":"jeopardy","category":"Everyday Life","level":"B1+","tier":1,"tag":"vocab_everyday","q":"Reading the news over breakfast is part of my daily ______.","opts":["routine","adventure","exception","accident"],"ans":0,"exp":"routine: A series of things you do regularly.","hint":"A series of things you do regularly."},
  {"id":122,"game":"jeopardy","category":"Everyday Life","level":"B1+","tier":1,"tag":"vocab_everyday","q":"We waited in a long ______ at the checkout before we could pay.","opts":["queue","crowd","circle","audience"],"ans":0,"exp":"queue: A line of people waiting for something.","hint":"A line of people waiting for something."},
  {"id":123,"game":"jeopardy","category":"Everyday Life","level":"B1+","tier":1,"tag":"vocab_everyday","q":"The market sells a wide ______ of fruit, from apples to mangoes.","opts":["variety","quantity","portion","weight"],"ans":0,"exp":"variety: A range of different types.","hint":"A range of different types."},
  {"id":124,"game":"jeopardy","category":"Everyday Life","level":"B2","tier":3,"tag":"vocab_b2","q":"These hiking boots are ______ enough to last for many years.","opts":["durable","delicate","disposable","fragile"],"ans":0,"exp":"durable: Able to last a long time without breaking.","hint":"Able to last a long time without breaking."},
  {"id":125,"game":"jeopardy","category":"Everyday Life","level":"B2","tier":3,"tag":"vocab_b2","q":"Having to fill out the same form three times was a real ______.","opts":["hassle","pleasure","privilege","reward"],"ans":0,"exp":"hassle: An annoying difficulty requiring effort.","hint":"An annoying difficulty requiring effort."},
  {"id":126,"game":"jeopardy","category":"Everyday Life","level":"B2","tier":3,"tag":"vocab_b2","q":"The survey asked how many people live in each ______ under the same roof.","opts":["household","community","district","nation"],"ans":0,"exp":"household: All the people living together in one home.","hint":"All the people living together in one home."},
  {"id":127,"game":"jeopardy","category":"Everyday Life","level":"B2","tier":3,"tag":"vocab_b2","q":"The map is ______: the new train line is missing.","opts":["outdated","current","up-to-date","recent"],"ans":0,"exp":"outdated: No longer suitable because it is old.","hint":"No longer suitable because it is old."},
  {"id":128,"game":"jeopardy","category":"Everyday Life","level":"B2","tier":3,"tag":"vocab_b2","q":"A ______ jacket can be worn for hiking, work and evenings out.","opts":["versatile","specialised","limited","impractical"],"ans":0,"exp":"versatile: Useful in many different situations.","hint":"Useful in many different situations."},
  {"id":129,"game":"jeopardy","category":"Work & Study","level":"B1+","tier":1,"tag":"vocab_everyday","q":"She will ______ for a summer job by sending her CV to the shop.","opts":["apply","resign","retire","dismiss"],"ans":0,"exp":"apply: Make a formal request for a job or opportunity.","hint":"Make a formal request for a job or opportunity."},
  {"id":130,"game":"jeopardy","category":"Work & Study","level":"B1+","tier":1,"tag":"vocab_everyday","q":"The school records students' ______ to check who comes to class each day.","opts":["attendance","homework","progress","grades"],"ans":0,"exp":"attendance: The act of being present at an event or place.","hint":"The act of being present at an event or place."},
  {"id":131,"game":"jeopardy","category":"Work & Study","level":"B1+","tier":1,"tag":"vocab_everyday","q":"Could you ______ how you found the answer, step by step?","opts":["explain","guess","copy","forget"],"ans":0,"exp":"explain: Make something clear or understandable.","hint":"Make something clear or understandable."},
  {"id":132,"game":"jeopardy","category":"Work & Study","level":"B1+","tier":1,"tag":"vocab_everyday","q":"A teaching certificate is a useful ______ for someone who wants to teach.","opts":["qualification","hobby","routine","preference"],"ans":0,"exp":"qualification: An official achievement showing a person's skills or knowledge.","hint":"An official achievement showing a person's skills or knowledge."},
  {"id":133,"game":"jeopardy","category":"Work & Study","level":"B1+","tier":1,"tag":"vocab_everyday","q":"Students should ______ the key topics before the exam to refresh their memory.","opts":["revise","ignore","skip","forget"],"ans":0,"exp":"revise: Study material again in preparation for a test.","hint":"Study material again in preparation for a test."},
  {"id":134,"game":"jeopardy","category":"Work & Study","level":"B2","tier":3,"tag":"vocab_b2","q":"The two design teams will ______ on a project instead of working separately.","opts":["collaborate","compete","separate","disagree"],"ans":0,"exp":"collaborate: Work together to achieve a shared goal.","hint":"Work together to achieve a shared goal."},
  {"id":135,"game":"jeopardy","category":"Work & Study","level":"B2","tier":3,"tag":"vocab_b2","q":"She is a ______ technician and can complete the job correctly without help.","opts":["competent","untrained","incapable","inexperienced"],"ans":0,"exp":"competent: Having enough ability to do something well.","hint":"Having enough ability to do something well."},
  {"id":136,"game":"jeopardy","category":"Work & Study","level":"B2","tier":3,"tag":"vocab_b2","q":"He showed ______ by fixing the problem before anyone asked him to.","opts":["initiative","dependence","indifference","reluctance"],"ans":0,"exp":"initiative: The ability to act independently without waiting for instructions.","hint":"The ability to act independently without waiting for instructions."},
  {"id":137,"game":"jeopardy","category":"Work & Study","level":"B2","tier":3,"tag":"vocab_b2","q":"The new software increased ______: employees completed more tasks in less time.","opts":["productivity","absenteeism","confusion","waste"],"ans":0,"exp":"productivity: The amount of work produced relative to time or resources.","hint":"The amount of work produced relative to time or resources."},
  {"id":138,"game":"jeopardy","category":"Work & Study","level":"B2","tier":3,"tag":"vocab_b2","q":"After medical school, she decided to ______ in children's health rather than general medicine.","opts":["specialise","generalise","retire","withdraw"],"ans":0,"exp":"specialise: Focus on a particular area of work or study.","hint":"Focus on a particular area of work or study."},
  {"id":139,"game":"jeopardy","category":"Travel & Leisure","level":"B1+","tier":1,"tag":"vocab_everyday","q":"We booked our ______ before travelling, so we knew where we would sleep.","opts":["accommodation","transport","entertainment","insurance"],"ans":0,"exp":"accommodation: A place to stay when travelling.","hint":"A place to stay when travelling."},
  {"id":140,"game":"jeopardy","category":"Travel & Leisure","level":"B1+","tier":1,"tag":"vocab_everyday","q":"After hours on the train, we finally reached our ______, Edinburgh.","opts":["destination","departure","origin","platform"],"ans":0,"exp":"destination: The place where someone is travelling to.","hint":"The place where someone is travelling to."},
  {"id":141,"game":"jeopardy","category":"Travel & Leisure","level":"B1+","tier":1,"tag":"vocab_everyday","q":"On our first day, we decided to ______ the old town and discover its hidden streets.","opts":["explore","leave","avoid","cross"],"ans":0,"exp":"explore: Travel around a place to learn about it.","hint":"Travel around a place to learn about it."},
  {"id":142,"game":"jeopardy","category":"Travel & Leisure","level":"B1+","tier":1,"tag":"vocab_everyday","q":"Passengers collected their ______ from the baggage carousel after landing.","opts":["luggage","tickets","boarding passes","passports"],"ans":0,"exp":"luggage: Bags and cases taken on a journey.","hint":"Bags and cases taken on a journey."},
  {"id":143,"game":"jeopardy","category":"Travel & Leisure","level":"B1+","tier":1,"tag":"vocab_everyday","q":"We spent the afternoon ______, visiting famous buildings and museums.","opts":["sightseeing","sunbathing","camping","shopping"],"ans":0,"exp":"sightseeing: Visiting interesting places as a tourist.","hint":"Visiting interesting places as a tourist."},
  {"id":144,"game":"jeopardy","category":"Travel & Leisure","level":"B2","tier":3,"tag":"vocab_b2","q":"We felt ______ enough to try rafting for the first time.","opts":["adventurous","cautious","timid","unwilling"],"ans":0,"exp":"adventurous: Willing to try exciting or unfamiliar experiences.","hint":"Willing to try exciting or unfamiliar experiences."},
  {"id":145,"game":"jeopardy","category":"Travel & Leisure","level":"B2","tier":3,"tag":"vocab_b2","q":"The little harbour was ______, with colourful houses beside the water.","opts":["picturesque","ugly","industrial","featureless"],"ans":0,"exp":"picturesque: Attractive in a way that resembles a picture.","hint":"Attractive in a way that resembles a picture."},
  {"id":146,"game":"jeopardy","category":"Travel & Leisure","level":"B2","tier":3,"tag":"vocab_b2","q":"The cool breeze after the hot hike was wonderfully ______.","opts":["refreshing","exhausting","stuffy","uncomfortable"],"ans":0,"exp":"refreshing: Making you feel less tired or hot.","hint":"Making you feel less tired or hot."},
  {"id":147,"game":"jeopardy","category":"Travel & Leisure","level":"B2","tier":3,"tag":"vocab_b2","q":"We took the ______ route through mountains and lakes rather than the motorway.","opts":["scenic","direct","industrial","underground"],"ans":0,"exp":"scenic: Having attractive natural views.","hint":"Having attractive natural views."},
  {"id":148,"game":"jeopardy","category":"Travel & Leisure","level":"B2","tier":3,"tag":"vocab_b2","q":"They chose a ______ beach far away from roads and crowds.","opts":["secluded","crowded","central","busy"],"ans":0,"exp":"secluded: Quiet and isolated from other people.","hint":"Quiet and isolated from other people."},
  {"id":149,"game":"jeopardy","category":"Phrasal Verbs","level":"B1+","tier":1,"tag":"vocab_everyday","q":"We need to ______ the bus before it leaves.","opts":["get on","get off","get over","get rid of"],"ans":0,"exp":"get on: Board a vehicle.","hint":"Board a vehicle."},
  {"id":150,"game":"jeopardy","category":"Phrasal Verbs","level":"B1+","tier":1,"tag":"vocab_everyday","q":"Don't ______ learning the piano just because the first lessons were difficult.","opts":["give up","take up","carry on","look after"],"ans":0,"exp":"give up: Stop trying to do something.","hint":"Stop trying to do something."},
  {"id":151,"game":"jeopardy","category":"Phrasal Verbs","level":"B1+","tier":1,"tag":"vocab_everyday","q":"Could you ______ my cat while I'm on holiday?","opts":["look after","look for","look into","look at"],"ans":0,"exp":"look after: Take care of someone or something.","hint":"Take care of someone or something."},
  {"id":152,"game":"jeopardy","category":"Phrasal Verbs","level":"B1+","tier":1,"tag":"vocab_everyday","q":"Can you ______ the parcel from the post office on your way home?","opts":["pick up","put down","give away","drop off"],"ans":0,"exp":"pick up: Collect someone or something.","hint":"Collect someone or something."},
  {"id":153,"game":"jeopardy","category":"Phrasal Verbs","level":"B1+","tier":1,"tag":"vocab_everyday","q":"We plan to ______ before sunrise to avoid the traffic.","opts":["set off","settle down","turn back","arrive"],"ans":0,"exp":"set off: Start a journey.","hint":"Start a journey."},
  {"id":154,"game":"jeopardy","category":"Phrasal Verbs","level":"B2","tier":3,"tag":"vocab_b2","q":"He agreed to the plan but decided to ______ just before the trip.","opts":["back out","join in","carry on","follow through"],"ans":0,"exp":"back out: Withdraw from an arrangement or promise.","hint":"Withdraw from an arrangement or promise."},
  {"id":155,"game":"jeopardy","category":"Phrasal Verbs","level":"B2","tier":3,"tag":"vocab_b2","q":"The new policy could ______ important changes in the school.","opts":["bring about","put off","turn down","rule out"],"ans":0,"exp":"bring about: Cause something to happen.","hint":"Cause something to happen."},
  {"id":156,"game":"jeopardy","category":"Phrasal Verbs","level":"B2","tier":3,"tag":"vocab_b2","q":"You might ______ a rare book while browsing the market.","opts":["come across","get rid of","look down on","pass on"],"ans":0,"exp":"come across: Find or meet something by chance.","hint":"Find or meet something by chance."},
  {"id":157,"game":"jeopardy","category":"Phrasal Verbs","level":"B2","tier":3,"tag":"vocab_b2","q":"She had to ______ a difficult period before she recovered.","opts":["go through","get away with","look down on","put off"],"ans":0,"exp":"go through: Experience a difficult situation.","hint":"Experience a difficult situation."},
  {"id":158,"game":"jeopardy","category":"Phrasal Verbs","level":"B2","tier":3,"tag":"vocab_b2","q":"I cannot ______ the constant noise outside my window any longer.","opts":["put up with","look forward to","depend on","make up for"],"ans":0,"exp":"put up with: Tolerate something unpleasant.","hint":"Tolerate something unpleasant."}
];

let usedQuestionIds = new Set();
const lastQuestionLevel = {};
function getFreshQuestion(game, filterFn = null) {
  const pool = Q_BANK.filter(q => q.game === game && (!filterFn || filterFn(q)));
  if (!pool.length) throw new Error('Empty question pool for ' + game);
  let avail = pool.filter(q => !usedQuestionIds.has(q.id));
  if (!avail.length) {
    pool.forEach(q => usedQuestionIds.delete(q.id));
    avail = pool;
  }
  const preferred = lastQuestionLevel[game] === 'B1+' ? 'B2' : 'B1+';
  const preferredItems = avail.filter(q => q.level === preferred);
  const chosen = shuffle(preferredItems.length ? preferredItems : avail)[0];
  usedQuestionIds.add(chosen.id);
  lastQuestionLevel[game] = chosen.level;
  const indices=shuffle(chosen.opts.map((_,i)=>i));
  return {...chosen,opts:indices.map(i=>chosen.opts[i]),ans:indices.indexOf(chosen.ans)};
}

/* =====================================================================
   3. GAME 1 (FLAGSHIP): BILLIONAIRE 2027 WITH ILLUSTRATED PICTURE LADDER
   ===================================================================== */
const BILL_RUNGS = [
  { amt: '$1,000', label: 'Hot Cocoa Mug', safe: false, svg: '<svg viewBox="0 0 28 28" width="24" height="24"><path d="M6 11h12v8a4 4 0 0 1-4 4h-4a4 4 0 0 1-4-4v-8z" fill="#f43f5e"/><path d="M18 13h2a2.5 2.5 0 0 1 0 5h-2" fill="none" stroke="#fde68a" stroke-width="2"/><path d="M9 8c0-2 2-2 2-4M14 8c0-2 2-2 2-4" stroke="#e0f2fe" stroke-width="1.6" fill="none" stroke-linecap="round"/></svg>' },
  { amt: '$5,000', label: 'Cozy Wool Scarf', safe: false, svg: '<svg viewBox="0 0 28 28" width="24" height="24"><rect x="5" y="7" width="18" height="6" rx="3" fill="#f43f5e"/><rect x="14" y="12" width="6" height="12" rx="2" fill="#fbbf24"/><line x1="15" y1="24" x2="15" y2="26" stroke="#fde68a" stroke-width="1.6"/><line x1="19" y1="24" x2="19" y2="26" stroke="#fde68a" stroke-width="1.6"/></svg>' },
  { amt: '$20,000', label: 'Snowboard', safe: false, svg: '<svg viewBox="0 0 28 28" width="24" height="24"><rect x="4" y="11" width="20" height="6" rx="3" transform="rotate(-28 14 14)" fill="#38bdf8" stroke="#e0f2fe" stroke-width="1.3"/><circle cx="11" cy="15.5" r="1.4" fill="#fbbf24"/><circle cx="17" cy="12.5" r="1.4" fill="#fbbf24"/></svg>' },
  { amt: '$50,000', label: 'Ski Chalet', safe: true, svg: '<svg viewBox="0 0 28 28" width="24" height="24"><polygon points="14,4 3,13 25,13" fill="#e0f2fe"/><rect x="6" y="13" width="16" height="11" fill="#b45309"/><rect x="11" y="17" width="6" height="7" fill="#fde68a"/><rect x="8" y="15" width="3" height="3" fill="#38bdf8"/></svg>' },
  { amt: '$150,000', label: 'Snowmobile', safe: false, svg: '<svg viewBox="0 0 28 28" width="24" height="24"><path d="M5 17h12l5-4-3-3h-6l-4 3H5z" fill="#38bdf8"/><rect x="4" y="19" width="11" height="3" rx="1.5" fill="#1e293b"/><path d="M17 21h7l2-2" stroke="#fbbf24" stroke-width="2" fill="none" stroke-linecap="round"/></svg>' },
  { amt: '$500,000', label: 'Luxury Winter Train', safe: false, svg: '<svg viewBox="0 0 28 28" width="24" height="24"><rect x="4" y="9" width="20" height="11" rx="3" fill="#f43f5e"/><rect x="7" y="11" width="5" height="4" rx="1" fill="#bae6fd"/><rect x="15" y="11" width="6" height="4" rx="1" fill="#bae6fd"/><circle cx="9" cy="22" r="2.2" fill="#fbbf24"/><circle cx="19" cy="22" r="2.2" fill="#fbbf24"/></svg>' },
  { amt: '$1,000,000', label: 'Private Jet', safe: false, svg: '<svg viewBox="0 0 28 28" width="24" height="24"><path d="M3 16l20-6-5 8-6 1-3 5-2-4-4-4z" fill="#e0f2fe" stroke="#38bdf8" stroke-width="1.2"/></svg>' },
  { amt: '$5,000,000', label: 'Alpine Mansion', safe: true, svg: '<svg viewBox="0 0 28 28" width="24" height="24"><rect x="6" y="12" width="16" height="12" fill="#38bdf8"/><polygon points="6,12 9,5 12,12" fill="#e0f2fe"/><polygon points="16,12 19,5 22,12" fill="#e0f2fe"/><polygon points="11,12 14,3 17,12" fill="#fde68a"/><rect x="12" y="18" width="4" height="6" fill="#071326"/></svg>' },
  { amt: '$25,000,000', label: 'Icebreaker Yacht', safe: false, svg: '<svg viewBox="0 0 28 28" width="24" height="24"><polygon points="3,18 25,18 21,23 7,23" fill="#fbbf24"/><polygon points="8,18 14,9 20,18" fill="#e0f2fe"/><rect x="13" y="6" width="2" height="5" fill="#f43f5e"/></svg>' },
  { amt: '$100,000,000', label: 'Golden Satellite', safe: false, svg: '<svg viewBox="0 0 28 28" width="24" height="24"><rect x="11" y="11" width="6" height="6" rx="1" fill="#fbbf24"/><rect x="3" y="12" width="7" height="4" fill="#38bdf8"/><rect x="18" y="12" width="7" height="4" fill="#38bdf8"/><line x1="14" y1="7" x2="14" y2="11" stroke="#e0f2fe" stroke-width="1.6"/></svg>' },
  { amt: '$500,000,000', label: 'Lunar Snow Base', safe: false, svg: '<svg viewBox="0 0 28 28" width="24" height="24"><path d="M5 21 a9 9 0 0 1 18 0 z" fill="#bae6fd" stroke="#fff" stroke-width="1.2"/><circle cx="14" cy="16" r="2.5" fill="#fbbf24"/><line x1="14" y1="8" x2="14" y2="12" stroke="#fde68a" stroke-width="1.6"/></svg>' },
  { amt: '$1,000,000,000', label: '2027 Golden Crown', safe: true, svg: '<svg viewBox="0 0 28 28" width="24" height="24"><polygon points="4,21 6,9 11,14 14,6 17,14 22,9 24,21" fill="#fbbf24" stroke="#fff" stroke-width="1.3"/><circle cx="14" cy="16" r="2" fill="#f43f5e"/></svg>' }
];

let billStep = 0;
let billQ = null;
let billSelected = -1;
let billLocked = false;
let billUsed = { ll50: false, llClass: false, llPhone: false };

function initBillionaire() {
  if(resolvingBill)return;
  billStep = 0;
  billUsed = { ll50: false, llClass: false, llPhone: false };
  document.getElementById('bll-5050').disabled = false;
  document.getElementById('bll-class').disabled = false;
  document.getElementById('bll-phone').disabled = false;
  renderBillLadder();
  loadBillionaireStep();
}

function renderBillLadder() {
  const container = document.getElementById('bill-ladder');
  const mascot = document.getElementById('climber-mascot');
  const rl = container.querySelector('.ladder-rail-left');
  const rr = container.querySelector('.ladder-rail-right');
  container.innerHTML = '';
  container.appendChild(rl);
  container.appendChild(rr);
  container.appendChild(mascot);

  BILL_RUNGS.forEach((r, i) => {
    const div = document.createElement('div');
    div.className = 'ladder-rung' + (r.safe ? ' safe' : '') + (i === billStep ? ' current' : i < billStep ? ' passed' : '');
    div.id = `rung-${i}`;
    div.innerHTML = `
      <div class="rung-left">
        <span class="rung-num">${i + 1}</span>
        <span class="rung-icon">${r.svg}</span>
        <span class="rung-info">
          <span class="rung-amt">${r.amt}</span>
          <span class="rung-label">${r.label}</span>
        </span>
      </div>
      ${r.safe ? `<span class="safe-tag">${i === 11 ? '👑 SUMMIT' : '🛡️ SAFE'}</span>` : ''}
    `;
    container.appendChild(div);
  });
  positionClimber(billStep, false);
}

function positionClimber(stepIdx, animClass = '') {
  const mascot = document.getElementById('climber-mascot');
  if (!mascot) return;
  mascot.classList.remove('climbing', 'nervous', 'parachuting', 'celebrate');
  const shortLadder=matchMedia('(min-width:901px) and (max-height:820px)').matches;
  const bottomPx = Math.max(0, stepIdx) * (shortLadder?42:50);
  mascot.dataset.step=stepIdx;
  mascot.style.bottom = bottomPx + 'px';
  if (animClass) {
    void mascot.offsetWidth;
    mascot.classList.add(animClass);
  }
}

function loadBillionaireStep() {
  $('bll-5050').disabled=billUsed.ll50;
  $('bll-class').disabled=billUsed.llClass;
  $('bll-phone').disabled=billUsed.llPhone;
  const tier = billStep < 4 ? 1 : billStep < 8 ? 2 : 3;
  billQ = getFreshQuestion('billionaire', q => q.tier === tier);
  $('bank').disabled=false;
  billSelected = -1;
  billLocked = false;
  renderBillLadder();
  document.getElementById('bill-step-label').textContent = `Rung ${billStep + 1} / 12 • ${BILL_RUNGS[billStep].amt}`;
  document.getElementById('bill-question').textContent = billQ.q;
  document.getElementById('bill-poll').className = 'poll-chart';
  document.getElementById('bill-phone-box').className = 'explain-box';
  document.getElementById('bill-explain').className = 'explain-box';
  document.getElementById('bill-lock-bar').style.display = 'none';
  document.getElementById('bill-next-btn').style.display = 'none';

  const wrap = document.getElementById('bill-options');
  wrap.innerHTML = '';
  const letters = ['A', 'B', 'C', 'D'];
  billQ.opts.forEach((opt, i) => {
    const b = document.createElement('button');
    b.className = 'opt-btn';
    b.innerHTML = `<span class="opt-letter">${letters[i]}</span><span>${opt}</span>`;
    b.onclick = () => selectBillionaireOpt(i);
    wrap.appendChild(b);
  });

  startTimer('bill-timer', () => {
    if (!billLocked) { billSelected = -1; resolveBillionaire(false); }
  });
}

function selectBillionaireOpt(i) {
  if (billLocked) return;
  billSelected = i;
  playSound('click');
  const btns = document.querySelectorAll('#bill-options .opt-btn');
  btns.forEach((b, idx) => b.classList.toggle('selected-amber', idx === i));
  document.getElementById('bill-lock-bar').style.display = 'flex';
  positionClimber(billStep, 'nervous');
}

function cancelBillionaireSelect() {
  if (billLocked) return;
  billSelected = -1;
  document.querySelectorAll('#bill-options .opt-btn').forEach(b => b.classList.remove('selected-amber'));
  document.getElementById('bill-lock-bar').style.display = 'none';
  positionClimber(billStep, '');
}

function lockBillionaireAnswer() {
  if (billLocked || billSelected < 0) return;
  billLocked = true;
  clearTimer();
  document.getElementById('bill-lock-bar').style.display = 'none';
  playSound('suspense');
  resolvingBill=true;
  $('bank').disabled=true;
  setTimeout(()=>{resolvingBill=false;resolveBillionaire(billSelected===billQ.ans)},reduced?0:620);
}

function resolveBillionaire(isCorrect) {
  $('bill-lock-bar').style.display='none';
  $('bank').disabled=!isCorrect || billStep===11;
  for(const id of ['bll-5050','bll-class','bll-phone'])$(id).disabled=true;
  billLocked = true;
  clearTimer();
  const btns = document.querySelectorAll('#bill-options .opt-btn');
  btns.forEach(b => { b.disabled = true; b.classList.remove('selected-amber'); });
  btns[billQ.ans].classList.add('correct');
  const exp = document.getElementById('bill-explain');

  if (isCorrect) {
    awardActiveTeam(100);
    if (billStep === 11) {
      awardActiveTeam(500);
      playSound('fanfare');
      triggerFireworks(10);
      positionClimber(11, 'celebrate');
      exp.className = 'explain-box show';
      exp.innerHTML = `<strong>👑 SUMMIT BILLIONAIRE! $1,000,000,000! (+600 Hub pts for ${escapeText(teams[activeTeamIdx].name)})</strong><br>${billQ.exp}`;
    } else {
      playSound('climb');
      if (billStep === 3 || billStep === 7) { triggerFireworks(4); playSound('fanfare'); }
      positionClimber(billStep, 'climbing');
      exp.className = 'explain-box show';
      exp.innerHTML = `<strong>✅ Correct! Unlocked ${BILL_RUNGS[billStep].label} (+100 Hub pts).</strong> ${billQ.exp}`;
      document.getElementById('bill-next-btn').style.display = 'inline-flex';
    }
  } else {
    if (billSelected >= 0) btns[billSelected].classList.add('wrong');
    playSound('wrong');
    const safeRung = billStep >= 8 ? 7 : billStep >= 4 ? 3 : 0;
    const safePts = billStep >= 8 ? 250 : billStep >= 4 ? 100 : 0;
    const safeText = billStep >= 8 ? '$5,000,000 (Alpine Mansion)' : billStep >= 4 ? '$50,000 (Ski Chalet)' : '$0';
    if (safePts > 0) awardActiveTeam(safePts);
    positionClimber(safeRung, 'parachuting');
    exp.className = 'explain-box show wrong-exp';
    exp.innerHTML = `<strong>🪂 Parachute Deployed! You glide safely to ${safeText}.</strong> ${billQ.exp}`;
    advanceTeamTurn();
  }
  if(!isCorrect || billStep===11){
    exp.innerHTML+='<div style="margin-top:10px"><button class="btn btn-gold" onclick="initBillionaire()">Start a new climb</button></div>';
  }
}

function nextBillionaireStep() {
  billStep++;
  loadBillionaireStep();
  positionClimber(billStep, 'climbing');
}

function walkAwayBillionaire() {
  clearTimer();
  const completed=billStep+(billLocked?1:0);
  const prize=completed?BILL_RUNGS[completed-1].amt:'$0';
  const bonus=completed*25;
  if (bonus > 0) awardActiveTeam(bonus);
  showToast(`${teams[activeTeamIdx].name} banked ${prize} (+${bonus} Hub pts)!`);
  playSound('fanfare');
  initBillionaire();
}

function billLifeline5050() {
  if (billUsed.ll50 || billLocked) return;
  billUsed.ll50 = true;
  document.getElementById('bll-5050').disabled = true;
  playSound('click');
  const wrongs=shuffle([0,1,2,3].filter(i=>i!==billQ.ans));
  const btns = document.querySelectorAll('#bill-options .opt-btn');
  if(wrongs.slice(0,2).includes(billSelected))cancelBillionaireSelect();
  btns[wrongs[0]].disabled=btns[wrongs[1]].disabled=true;
  btns[wrongs[0]].classList.add('eliminated');
  btns[wrongs[1]].classList.add('eliminated');
}

function billLifelineClass() {
  if (billUsed.llClass || billLocked) return;
  billUsed.llClass = true;
  document.getElementById('bll-class').disabled = true;
  playSound('click');
  const pct = [0, 0, 0, 0];
  const base = billStep < 4 ? 66 : billStep < 8 ? 54 : 42;
  pct[billQ.ans] = base + Math.floor(Math.random() * 18);
  let rem = 100 - pct[billQ.ans];
  const others = [0, 1, 2, 3].filter(i => i!==billQ.ans && !$('bill-options').children[i].disabled);
  others.forEach((o, i) => {
    if (i === others.length - 1) pct[o] = rem;
    else { const v = Math.floor(Math.random() * (rem + 1)); pct[o] = v; rem -= v; }
  });
  const letters = ['A', 'B', 'C', 'D'];
  document.getElementById('bill-poll-bars').innerHTML = pct.map((p, i) => `
    <div class="poll-col">
      <span style="font-size:0.78rem; font-weight:700; color:var(--gold-light);">${p}%</span>
      <div class="poll-bar" style="height:${Math.max(8, p)}%;"></div>
      <span style="font-weight:800;">${letters[i]}</span>
    </div>
  `).join('');
  document.getElementById('bill-poll').classList.add('show');
}

function billLifelinePhone() {
  if (billUsed.llPhone || billLocked) return;
  billUsed.llPhone = true;
  document.getElementById('bll-phone').disabled = true;
  playSound('click');
  const box = document.getElementById('bill-phone-box');
  box.className = 'explain-box show';
  box.innerHTML = `📞 <strong>Winter Mentor Hint:</strong> "${billQ.hint}"`;
}

/* =====================================================================
   4. GAME 2: NEW YEAR BINGO / TOMBALA 2027
   ===================================================================== */
const BINGO_POOL = [
  {"term":"Advice","clue":"An idea or suggestion about what someone should do.","level":"B1"},
  {"term":"Advantage","clue":"Something that puts you in a better position than others.","level":"B1"},
  {"term":"Ancestors","clue":"People in your family who lived a long time ago.","level":"B1"},
  {"term":"Audience","clue":"People watching or listening to a performance.","level":"B1"},
  {"term":"Bandage","clue":"A piece of cloth used to cover an injured part of the body.","level":"B1"},
  {"term":"Benefit","clue":"A good or helpful result of something.","level":"B1"},
  {"term":"Brilliant","clue":"Extremely good or clever.","level":"B1"},
  {"term":"Career","clue":"The type of work you do for many years.","level":"B1"},
  {"term":"Certificate","clue":"An official document showing that you have completed a course or passed a test.","level":"B1"},
  {"term":"Coach","clue":"A person who trains a sports team or player.","level":"B1"},
  {"term":"Get back","clue":"Return to the place where you started or where you live.","level":"B1"},
  {"term":"Competition","clue":"An event in which people try to win against one another.","level":"B1"},
  {"term":"Connect","clue":"Join two or more things together.","level":"B1"},
  {"term":"Container","clue":"An object such as a box or bottle used to hold things.","level":"B1"},
  {"term":"Contact","clue":"Communicate with someone by telephone, message or email.","level":"B1"},
  {"term":"Continue","clue":"Keep doing something instead of stopping.","level":"B1"},
  {"term":"Conversation","clue":"A talk between two or more people.","level":"B1"},
  {"term":"Crowd","clue":"A large group of people gathered together.","level":"B1"},
  {"term":"Deaf","clue":"Unable to hear sounds or able to hear very little.","level":"B1"},
  {"term":"Decoration","clue":"Something added to a place to make it look attractive.","level":"B1"},
  {"term":"Definitely","clue":"In a way that shows you are completely sure.","level":"B1"},
  {"term":"Depend on","clue":"Need someone or something for help or support.","level":"B1"},
  {"term":"Direct","clue":"Going straight from one place to another without stopping or changing direction.","level":"B1"},
  {"term":"Discover","clue":"Find something or learn about it for the first time.","level":"B1"},
  {"term":"Dislike","clue":"Not enjoy something or have a negative feeling about it.","level":"B1"},
  {"term":"Download","clue":"Copy a file from the internet to your device.","level":"B1"},
  {"term":"Emergency","clue":"A serious unexpected situation that needs immediate action.","level":"B1"},
  {"term":"Employment","clue":"The state of having paid work.","level":"B1"},
  {"term":"Equipment","clue":"The tools or objects needed for a particular activity.","level":"B1"},
  {"term":"Exchange","clue":"Give something and receive something else in return.","level":"B1"},
  {"term":"Expect","clue":"Think something is going to happen.","level":"B1"},
  {"term":"Factory","clue":"A building where products are made in large numbers.","level":"B1"},
  {"term":"Ferry","clue":"A boat that regularly carries people or vehicles across water.","level":"B1"},
  {"term":"Foreign","clue":"From or belonging to another country.","level":"B1"},
  {"term":"Friendship","clue":"A relationship between people who like and trust each other.","level":"B1"},
  {"term":"Put away","clue":"Return something to the place where it is normally kept.","level":"B1"},
  {"term":"Graduation","clue":"The event when students officially complete their studies.","level":"B1"},
  {"term":"Habit","clue":"Something you do regularly, often without thinking.","level":"B1"},
  {"term":"Work out","clue":"Calculate or find the solution to a problem.","level":"B1"},
  {"term":"Hiking","clue":"Walking a long distance in the countryside or mountains for pleasure.","level":"B1"},
  {"term":"Imagine","clue":"Form a picture or idea of something in your mind.","level":"B1"},
  {"term":"Instruction","clue":"Information telling you how to do something.","level":"B1"},
  {"term":"Interrupt","clue":"Stop someone while they are speaking or doing something.","level":"B1"},
  {"term":"Introduce","clue":"Tell two people each other's names when they first meet.","level":"B1"},
  {"term":"Knowledge","clue":"Information and understanding gained through learning or experience.","level":"B1"},
  {"term":"Fill in","clue":"Write the missing information on a form.","level":"B1"},
  {"term":"Lifestyle","clue":"The way a person lives, including daily habits and activities.","level":"B1"},
  {"term":"Location","clue":"The place where something is situated.","level":"B1"},
  {"term":"Find out","clue":"Learn the answer by asking or looking for information.","level":"B1"},
  {"term":"Nervous","clue":"Worried or slightly afraid before a difficult event.","level":"B1"},
  {"term":"Take off","clue":"Leave the ground, as an aeroplane does.","level":"B1"},
  {"term":"Try on","clue":"Put clothes on to see if they fit before buying them.","level":"B1"},
  {"term":"Passenger","clue":"A person travelling in a vehicle but not driving it.","level":"B1"},
  {"term":"Peaceful","clue":"Quiet and free from conflict or disturbance.","level":"B1"},
  {"term":"Look forward to","clue":"Feel happy and excited about something that will happen.","level":"B1"},
  {"term":"Purpose","clue":"The reason for doing something or for which something exists.","level":"B1"},
  {"term":"Receive","clue":"Get something that another person sends or gives you.","level":"B1"},
  {"term":"Regular","clue":"Happening repeatedly at equal or usual intervals.","level":"B1"},
  {"term":"Research","clue":"Careful study to find out facts about a subject.","level":"B1"},
  {"term":"Schedule","clue":"A plan listing the times when events or activities will take place.","level":"B1"},
  {"term":"Relieved","clue":"Feeling less worried after discovering your lost phone is safe.","level":"B1+"},
  {"term":"Affordable","clue":"Not too expensive for your budget.","level":"B1+"},
  {"term":"Exhausted","clue":"Completely out of energy after a long day.","level":"B1+"},
  {"term":"Convenient","clue":"Easy to use or arrange at a suitable time or place.","level":"B1+"},
  {"term":"Reservation","clue":"An arrangement to keep a seat or table for you.","level":"B1+"},
  {"term":"Refund","clue":"Money returned when you take a faulty purchase back.","level":"B1+"},
  {"term":"Reliable","clue":"Able to be trusted to do what is expected.","level":"B1+"},
  {"term":"Memorable","clue":"Worth remembering for a long time.","level":"B1+"},
  {"term":"Remote","clue":"Far away from towns or other populated places.","level":"B1+"},
  {"term":"Stubborn","clue":"Unwilling to change your mind despite good reasons.","level":"B1+"},
  {"term":"Catch up","clue":"Talk with someone about news you have missed.","level":"B1+"},
  {"term":"Run out of","clue":"Use all of a supply so that none remains.","level":"B1+"},
  {"term":"Call off","clue":"Cancel an event that was planned.","level":"B1+"},
  {"term":"Cheer up","clue":"Become happier after feeling sad.","level":"B1+"},
  {"term":"Turn down","clue":"Refuse an invitation or an offer.","level":"B1+"},
  {"term":"Admission","clue":"Permission to enter a place or institution.","level":"B1+"},
  {"term":"Apologise","clue":"Say you are sorry for something you did.","level":"B1+"},
  {"term":"Appointment","clue":"An arranged time to see a doctor or another professional.","level":"B1+"},
  {"term":"Aware","clue":"Knowing that something exists or is happening.","level":"B1+"},
  {"term":"Avoid","clue":"Stay away from something or prevent it from happening.","level":"B1+"},
  {"term":"Bargain","clue":"Something sold for an unusually low price.","level":"B1+"},
  {"term":"Behaviour","clue":"The way a person acts.","level":"B1+"},
  {"term":"Belongings","clue":"Personal things that someone owns.","level":"B1+"},
  {"term":"Borrow","clue":"Take something temporarily with the intention of returning it.","level":"B1+"},
  {"term":"Challenge","clue":"A task that tests someone's skills or ability.","level":"B1+"},
  {"term":"Complaint","clue":"An expression of dissatisfaction with a service or situation.","level":"B1+"},
  {"term":"Confident","clue":"Sure that you can do something successfully.","level":"B1+"},
  {"term":"Curious","clue":"Eager to learn or find out about something.","level":"B1+"},
  {"term":"Deadline","clue":"The latest time by which work must be finished.","level":"B1+"},
  {"term":"Delay","clue":"Make something happen later than planned.","level":"B1+"},
  {"term":"Embarrassed","clue":"Feeling uncomfortable because you did something silly in public.","level":"B1+"},
  {"term":"Encourage","clue":"Give someone support to help them try something.","level":"B1+"},
  {"term":"Entrance","clue":"The place where you go into a building.","level":"B1+"},
  {"term":"Environmental","clue":"Connected with the natural world around us.","level":"B1+"},
  {"term":"Experience","clue":"Knowledge or skill gained by doing something.","level":"B1+"},
  {"term":"Faulty","clue":"Not working properly because of a defect.","level":"B1+"},
  {"term":"Flexible","clue":"Able to change easily to suit different situations.","level":"B1+"},
  {"term":"Grateful","clue":"Feeling thankful for someone's help.","level":"B1+"},
  {"term":"Hesitate","clue":"Pause before acting because you are uncertain.","level":"B1+"},
  {"term":"Improve","clue":"Make something better than it was before.","level":"B1+"},
  {"term":"Independent","clue":"Able to manage without help from others.","level":"B1+"},
  {"term":"Injury","clue":"Physical harm caused by an accident.","level":"B1+"},
  {"term":"Invitation","clue":"A request for someone to attend an event.","level":"B1+"},
  {"term":"Journey","clue":"Travel from one place to another.","level":"B1+"},
  {"term":"Local","clue":"Connected with the area near where you live.","level":"B1+"},
  {"term":"Manage","clue":"Succeed in doing something difficult.","level":"B1+"},
  {"term":"Occasion","clue":"A particular event or special time.","level":"B1+"},
  {"term":"Participate","clue":"Take part in an activity.","level":"B1+"},
  {"term":"Patient","clue":"Able to wait without becoming annoyed.","level":"B1+"},
  {"term":"Permission","clue":"Approval allowing you to do something.","level":"B1+"},
  {"term":"Pleasant","clue":"Enjoyable or agreeable.","level":"B1+"},
  {"term":"Promise","clue":"A statement that you will definitely do something.","level":"B1+"},
  {"term":"Recognise","clue":"Identify someone or something you have seen before.","level":"B1+"},
  {"term":"Reduce","clue":"Make an amount smaller.","level":"B1+"},
  {"term":"Remind","clue":"Help someone remember something they need to do.","level":"B1+"},
  {"term":"Repair","clue":"Fix something that is broken.","level":"B1+"},
  {"term":"Request","clue":"An act of politely asking for something.","level":"B1+"},
  {"term":"Risk","clue":"The possibility that something bad may happen.","level":"B1+"},
  {"term":"Suitable","clue":"Right for a particular purpose or situation.","level":"B1+"},
  {"term":"Volunteer","clue":"A person who offers to help without being paid.","level":"B1+"},
  {"term":"Considerate","clue":"Taking other people's needs and feelings into account.","level":"B2"},
  {"term":"Breathtaking","clue":"So beautiful or impressive that it amazes you.","level":"B2"},
  {"term":"Awkward","clue":"Socially uncomfortable, like a silence when no one knows what to say.","level":"B2"},
  {"term":"Spontaneous","clue":"Done naturally without prior planning.","level":"B2"},
  {"term":"Worthwhile","clue":"Valuable enough to justify the time or effort.","level":"B2"},
  {"term":"Engaging","clue":"Interesting enough to hold someone's attention.","level":"B2"},
  {"term":"Distracting","clue":"Making it difficult to concentrate.","level":"B2"},
  {"term":"Vague","clue":"Lacking clear or specific details.","level":"B2"},
  {"term":"Overwhelmed","clue":"Feeling unable to cope with too many demands at once.","level":"B2"},
  {"term":"Thought-provoking","clue":"Making you think deeply about an issue.","level":"B2"},
  {"term":"Break the ice","clue":"Help strangers relax and start talking.","level":"B2"},
  {"term":"On cloud nine","clue":"Feeling extremely happy after receiving wonderful news.","level":"B2"},
  {"term":"Keep your word","clue":"Do what you promised to do.","level":"B2"},
  {"term":"Get the hang of","clue":"Learn how to perform a skill through practice.","level":"B2"},
  {"term":"Lose track of time","clue":"Become so absorbed that you stop noticing the passing hours.","level":"B2"},
  {"term":"Accomplish","clue":"Successfully finish something that required effort.","level":"B2"},
  {"term":"Accurate","clue":"Correct and free from errors.","level":"B2"},
  {"term":"Adaptable","clue":"Able to adjust readily to new conditions.","level":"B2"},
  {"term":"Adequate","clue":"Enough for a particular need or purpose.","level":"B2"},
  {"term":"Anticipate","clue":"Expect something and prepare for it in advance.","level":"B2"},
  {"term":"Appreciate","clue":"Recognise the value of something.","level":"B2"},
  {"term":"Compromise","clue":"An agreement in which each side gives up something it wants.","level":"B2"},
  {"term":"Consequence","clue":"A result or effect of an action.","level":"B2"},
  {"term":"Convincing","clue":"Able to make someone believe that something is true.","level":"B2"},
  {"term":"Crucial","clue":"Extremely important to the success of something.","level":"B2"},
  {"term":"Decline","clue":"Become lower in amount, number or quality.","level":"B2"},
  {"term":"Determined","clue":"Firmly decided to succeed despite difficulties.","level":"B2"},
  {"term":"Disappointed","clue":"Unhappy because something was not as good as expected.","level":"B2"},
  {"term":"Distinguish","clue":"Recognise the difference between two things.","level":"B2"},
  {"term":"Efficient","clue":"Producing results without wasting time or energy.","level":"B2"},
  {"term":"Exaggerate","clue":"Describe something as larger or more serious than it really is.","level":"B2"},
  {"term":"Exceptional","clue":"Unusually good or impressive.","level":"B2"},
  {"term":"Frustrated","clue":"Annoyed because you cannot achieve what you want.","level":"B2"},
  {"term":"Genuine","clue":"Real or sincere rather than fake.","level":"B2"},
  {"term":"Gradual","clue":"Happening slowly over a period of time.","level":"B2"},
  {"term":"Harmless","clue":"Not causing damage or danger.","level":"B2"},
  {"term":"Insight","clue":"A deep and clear understanding of something.","level":"B2"},
  {"term":"Intention","clue":"Something you plan or aim to do.","level":"B2"},
  {"term":"Misleading","clue":"Giving someone a false impression.","level":"B2"},
  {"term":"Negotiate","clue":"Discuss an issue in order to reach an agreement.","level":"B2"},
  {"term":"Obvious","clue":"Easy to see or understand without explanation.","level":"B2"},
  {"term":"Obstacle","clue":"Something that prevents or slows your progress.","level":"B2"},
  {"term":"Outcome","clue":"The final result of an event or process.","level":"B2"},
  {"term":"Persuade","clue":"Convince someone to do or believe something.","level":"B2"},
  {"term":"Precise","clue":"Exact and clearly defined.","level":"B2"},
  {"term":"Priority","clue":"Something that should receive attention before other things.","level":"B2"},
  {"term":"Resemble","clue":"Look or be similar to another person or thing.","level":"B2"},
  {"term":"Resourceful","clue":"Good at finding solutions with what is available.","level":"B2"},
  {"term":"Reveal","clue":"Make something previously secret or hidden known.","level":"B2"},
  {"term":"Sensible","clue":"Showing good practical judgement.","level":"B2"},
  {"term":"Significant","clue":"Important or large enough to be noticed.","level":"B2"},
  {"term":"Sufficient","clue":"As much as is needed, rather than too little.","level":"B2"},
  {"term":"Tempted","clue":"Attracted by the idea of doing something.","level":"B2"},
  {"term":"Thorough","clue":"Done carefully and completely without missing details.","level":"B2"},
  {"term":"Unexpected","clue":"Not predicted or planned beforehand.","level":"B2"},
  {"term":"Unpredictable","clue":"Impossible to know in advance what will happen.","level":"B2"},
  {"term":"Urgent","clue":"Needing immediate attention or action.","level":"B2"},
  {"term":"Willing","clue":"Ready and happy to do something if asked.","level":"B2"},
  {"term":"Withdraw","clue":"Take something back or stop taking part.","level":"B2"},
  {"term":"Witness","clue":"Someone who sees an event happen.","level":"B2"}
];

let bingoCount=0,bingoTeam=0,bingoBoards = [], currentBingoClue = null, bingoAllTeamsMode = false;
const drawnBingoTerms = new Set();
const BINGO_LEVELS = ['B1','B1+','B2','mixed'];
let bingoLevel = 'mixed';
const bingoLevelLabel = level => level==='mixed' ? 'Mixed B1+/B2' : level;

function paintBingoLevel() {
  BINGO_LEVELS.forEach((level,i)=>{
    const button=$('bingo-level-'+i);
    if(!button)return;
    const selected=level===bingoLevel;
    button.className='btn '+(selected?'btn-gold':'btn-ice');
    button.setAttribute('aria-pressed',String(selected));
  });
  const summary=$('bingo-level-summary');
  if(summary)summary.textContent= bingoLevelLabel(bingoLevel)+' · '+(bingoLevel==='mixed'?120:60)+' words · 15 per card';
}

function setBingoLevel(level) {
  if(!BINGO_LEVELS.includes(level)||level===bingoLevel)return;
  if(currentBingoClue)return showToast('Finish or reveal the current clue before changing level.');
  if(bingoCount&&!confirm('Switch to '+bingoLevelLabel(level)+' and deal new cards? Current card marks and Çinko progress will reset; team scores stay.'))return;
  if(initBingo(level))showToast(bingoLevelLabel(level)+' — new Tombala cards dealt.');
}
window.BingoGame={
  get teamNames(){return teams.map(t=>t.name)},
  paintPlayers:paintBingoPlayers,
  get clue(){return currentBingoClue?.clue||null},
  get cards(){return bingoBoards.map(b=>b.cells.map(c=>({term:c.term,stamped:c.stamped})))},
  pick:clickBingoCell,
  enableBuzz(){if(!bingoAllTeamsMode)toggleBingoMode()},
  reveal:revealBingoClue,
  notify:showToast
};

function toggleBingoMode() {
  if(window.LiveBuzzer?.active)return showToast('End the live room before changing mode.');
  if(currentBingoClue)return showToast('Match or reveal this clue before switching modes.');
  bingoAllTeamsMode = !bingoAllTeamsMode;
  renderBingoBoards();
  document.getElementById('bingo-mode-btn').textContent = bingoAllTeamsMode ? '⚡ Mode: Buzz-In (Any Team)' : '⚡ Mode: Turn-Based';
  showToast(bingoAllTeamsMode ? 'Buzz-In Mode: Click the matching tile on whichever team buzzes first!' : 'Turn-Based Mode: Only the highlighted active team stamps.');
}

// Six shared terms sustain buzz competition; nine unique terms make each
// ticket different. Single-level decks draw only from that level. The
// optional mixed deck retains eight B1+ and seven B2 entries per ticket.
function dealBingoCards(count,level=bingoLevel) {
  if(level!=='mixed'){
    const available=shuffle(BINGO_POOL.filter(q=>q.level===level));
    const shared=available.splice(0,6);
    return Array.from({length:count},()=>shuffle([...shared,...available.splice(0,9)])
      .map(item=>({term:item.term,stamped:false})));
  }
  const easy = shuffle(BINGO_POOL.filter(q=>q.level==='B1+'));
  const hard = shuffle(BINGO_POOL.filter(q=>q.level==='B2'));
  const sharedEasy = easy.splice(0,3), sharedHard = hard.splice(0,3);
  return Array.from({length:count},()=>{
    const b1 = shuffle([...sharedEasy,...easy.splice(0,5)]);
    const b2 = shuffle([...sharedHard,...hard.splice(0,4)]);
    const rowMix = shuffle([3,3,2]);
    return rowMix.flatMap(n=>shuffle([...b1.splice(0,n),...b2.splice(0,5-n)]))
      .map(item=>({term:item.term,stamped:false}));
  });
}

function initBingo(level=bingoLevel) {
  if(!BINGO_LEVELS.includes(level))return false;
  if(window.LiveBuzzer?.active&&!window.LiveBuzzer.canResolve())return false;
  bingoLevel=level;
  bingoBoards = dealBingoCards(teams.length,bingoLevel).map(cells=>({
    cells, cinko1:false,cinko2:false,tombala:false
  }));
  drawnBingoTerms.clear();
  bingoCount=0; $('draw').disabled=false;
  currentBingoClue = null;
  document.getElementById('tombala-ball').textContent = '❄️';
  document.getElementById('bingo-clue-tag').textContent = bingoLevelLabel(bingoLevel)+' · Ready to play Winter Tombala!';
  document.getElementById('bingo-clue-text').textContent = 'Click "Draw Next Clue" to roll a frosty Tombala ball.';
  document.getElementById('bingo-skip-btn').disabled = true;
  renderBingoBoards();
  paintBingoLevel();
  paintBingoPlayers();
  window.LiveBuzzer?.onResolved();
  return true;
}

function drawBingoClue() {
  if(currentBingoClue)return;
  if(window.LiveBuzzer?.active&&!window.LiveBuzzer.canDraw())return;
  const playable=new Set(bingoBoards.flatMap((board,i)=>
    (bingoAllTeamsMode||i===activeTeamIdx)?board.cells.filter(c=>!c.stamped).map(c=>c.term):[]));
  const pool=BINGO_POOL.filter(q=>playable.has(q.term));
  if(!pool.length)return showToast('Full card! Deal new cards to play again.');
  let fresh = pool.filter(q=>!drawnBingoTerms.has(q.term));
  if (!fresh.length) {
    pool.forEach(q=>drawnBingoTerms.delete(q.term));
    fresh=pool;
  }
  currentBingoClue=shuffle(fresh)[0]; bingoTeam=activeTeamIdx;
  drawnBingoTerms.add(currentBingoClue.term);
  bingoCount++; $('draw').disabled=true;
  const ball = document.getElementById('tombala-ball');
  ball.classList.remove('spin'); void ball.offsetWidth; ball.classList.add('spin');
  ball.textContent = '#' + (bingoCount);
  playSound('dice');
  document.getElementById('bingo-clue-tag').textContent = `Ball #${bingoCount} • ${bingoAllTeamsMode ? 'First Team to Match!' : teams[activeTeamIdx].name + "'s Turn"}`;
  document.getElementById('bingo-clue-text').textContent = currentBingoClue.clue;
  document.getElementById('bingo-skip-btn').disabled = false;
  window.LiveBuzzer?.onClue(currentBingoClue.clue);
}

function revealBingoClue() {
  if (!currentBingoClue) return;
  if(window.LiveBuzzer?.active&&!window.LiveBuzzer.canResolve())return;
  $('bingo-clue-tag').textContent='Answer · '+currentBingoClue.term;
  $('draw').disabled=false;
  if (!bingoAllTeamsMode) advanceTeamTurn();
  currentBingoClue = null;
  document.getElementById('bingo-skip-btn').disabled = true;
  window.LiveBuzzer?.onResolved('Answer: '+$('bingo-clue-tag').textContent.replace('Answer · ',''));
}

function renderBingoBoards() {
  const wrap = document.getElementById('bingo-boards');
  wrap.replaceChildren();
  bingoBoards.forEach((b,tIdx)=>{
    if(!teams[tIdx])return;
    const box=document.createElement('div');
    box.className='bingo-card-box'+(!bingoAllTeamsMode&&tIdx===activeTeamIdx?' active-board':'');
    window.TombalaCard.render(box,{cells:b.cells,name:teams[tIdx].token+' '+teams[tIdx].name,slot:tIdx,enabled:true,onPick:cIdx=>clickBingoCell(tIdx,cIdx)});
    wrap.appendChild(box);
  });
}

function clickBingoCell(tIdx, cIdx) {
  if (!currentBingoClue) { showToast('Click "Draw Next Clue" first!'); return; }
  if(window.LiveBuzzer?.active&&!window.LiveBuzzer.allowTile(tIdx))return;
  if (!bingoAllTeamsMode && tIdx !== activeTeamIdx) { showToast(`It is ${teams[activeTeamIdx].name}'s turn!`); return; }
  const cell = bingoBoards[tIdx]?.cells[cIdx];
  if (!cell || cell.stamped) return false;
  if (cell.term === currentBingoClue.term) {
    cell.stamped = true;
    playSound('correct');
    teams[tIdx].score += 100;
    renderScoreboard();
    checkBingoLines(tIdx);
    $('draw').disabled=bingoBoards[tIdx].tombala;
    currentBingoClue = null;
    window.LiveBuzzer?.onResolved((bingoBoards[tIdx].tombala?'TOMBALA! ':'Matched by ')+teams[tIdx].name+' — '+cell.term);
    document.getElementById('bingo-skip-btn').disabled = true;
    document.getElementById('bingo-clue-tag').textContent = `✅ Matched by ${teams[tIdx].name}! (+100 pts)`;
    if(bingoBoards[tIdx].tombala)$('bingo-clue-tag').textContent='Tombala! '+teams[tIdx].name+' won. Deal new cards to play again.';
    else if (!bingoAllTeamsMode) advanceTeamTurn();
    renderBingoBoards();
    return true;
  } else {
    playSound('wrong');
    showToast(`❌ Not "${cell.term}"!${window.LiveBuzzer?.active?'':' Try again or reveal answer.'}`);
    if(window.LiveBuzzer?.active)window.LiveBuzzer.onWrongTile(tIdx);
    return false;
  }
}

function checkBingoLines(tIdx) {
  const b = bingoBoards[tIdx];
  const lines=window.TombalaCard.completedRows(b.cells);
  if (lines >= 1 && !b.cinko1) { b.cinko1 = true; teams[tIdx].score += 250; playSound('fanfare'); triggerFireworks(3); showToast(`🏅 1. ÇİNKO! ${teams[tIdx].name} +250 pts!`); }
  if (lines >= 2 && !b.cinko2) { b.cinko2 = true; teams[tIdx].score += 400; playSound('fanfare'); triggerFireworks(4); showToast(`🥈 2. ÇİNKO! ${teams[tIdx].name} +400 pts!`); }
  if (lines===window.TombalaCard.ROWS && !b.tombala) { b.tombala = true; teams[tIdx].score += 1000; playSound('fanfare'); triggerFireworks(8); showToast(`🎆 TOMBALA!! ${teams[tIdx].name} WINS +1000 PTS!`); }
  renderScoreboard();
}

/* =====================================================================
   5. GAME 3: NEW YEAR MONOPOLY — WINTER METROPOLIS (20 SPACES)
   ===================================================================== */
const MONO_SPACES = [
  { id: 0, name: '2027 SNOW GATE', type: 'go', color: '#fbbf24', pos: [6, 6] },
  { id: 1, name: 'Kadıköy Ferry Pier', type: 'prop', price: 120, rent: 40, color: '#38bdf8', pos: [6, 5] },
  { id: 2, name: 'Snow Gift Card', type: 'chance', color: '#a855f7', pos: [6, 4] },
  { id: 3, name: 'Galata Snow Tower', type: 'prop', price: 140, rent: 45, color: '#38bdf8', pos: [6, 3] },
  { id: 4, name: 'İstiklal Tramway', type: 'prop', price: 160, rent: 55, color: '#38bdf8', pos: [6, 2] },
  { id: 5, name: 'BLIZZARD DELAY', type: 'jail', color: '#94a3b8', pos: [6, 1] },
  { id: 6, name: 'Uludağ Ski Resort', type: 'prop', price: 180, rent: 60, color: '#10b981', pos: [5, 1] },
  { id: 7, name: 'New Year Tax -$100', type: 'tax', amount: 100, color: '#f43f5e', pos: [4, 1] },
  { id: 8, name: 'Cappadocia Balloons', type: 'prop', price: 200, rent: 70, color: '#10b981', pos: [3, 1] },
  { id: 9, name: 'Palandöken Peak', type: 'prop', price: 220, rent: 80, color: '#10b981', pos: [2, 1] },
  { id: 10, name: 'HOT COCOA LOUNGE', type: 'parking', color: '#fbbf24', pos: [1, 1] },
  { id: 11, name: 'Lapland Village', type: 'prop', price: 260, rent: 90, color: '#f59e0b', pos: [1, 2] },
  { id: 12, name: 'Snow Gift Card', type: 'chance', color: '#a855f7', pos: [1, 3] },
  { id: 13, name: 'Swiss Alps Lodge', type: 'prop', price: 280, rent: 100, color: '#f59e0b', pos: [1, 4] },
  { id: 14, name: 'Vienna Winter Market', type: 'prop', price: 300, rent: 110, color: '#f59e0b', pos: [1, 5] },
  { id: 15, name: 'SNOWSTORM!', type: 'gotojail', color: '#f43f5e', pos: [1, 6] },
  { id: 16, name: 'Tokyo Shibuya', type: 'prop', price: 340, rent: 125, color: '#f43f5e', pos: [2, 6] },
  { id: 17, name: 'Pamukkale Springs', type: 'prop', price: 360, rent: 135, color: '#f43f5e', pos: [3, 6] },
  { id: 18, name: 'Bosphorus Palace', type: 'prop', price: 380, rent: 145, color: '#f43f5e', pos: [4, 6] },
  { id: 19, name: 'Grand Ice Hotel', type: 'prop', price: 420, rent: 170, color: '#f43f5e', pos: [5, 6] }
];

const MONO_CHANCE = [
  { text: 'You won the New Year Tombala! Collect $150.', fn: (p) => { p.cash += 150; } },
  { text: () => `Advance to 2027 SNOW GATE and collect $${monoGateIncome}!`, fn: (p) => { p.pos = 0; p.cash += monoGateIncome; } },
  { text: 'Host a Hot Cocoa Party! Pay $50 to each rival team.', fn: (p, idx) => { monoPlayers.forEach((op, oi) => { if (oi !== idx) { p.cash -= 50; op.cash += 50; } }); } },
  { text: 'B2 Vocabulary Scholarship! Collect $200.', fn: (p) => { p.cash += 200; } },
  { text: 'Buy winter fireworks for the class! Pay $100 to the Hot Cocoa Pot.', fn: (p) => { p.cash -= 100; monoPot += 100; } }
];

const MONO_LEVELS = ['Property', 'Winter Lodge', 'Grand Chalet'];
let monoPlayers = [], monoOwners = {}, monoPot = 200, monoRolling = false;
let monoStartCash = 1500, monoGateIncome = 200, monoConfigured = false, monoStarted = false;

function monoRent(sp, level=0) { return sp.rent * (1 + level*0.5); }
function monoUpgradeCost(sp) { return Math.ceil(sp.price / 2); }
function monoMoney(value) { return '$' + value.toLocaleString('en-US',{minimumFractionDigits:Number.isInteger(value)?0:2,maximumFractionDigits:2}); }

function openMonopolySetup() {
  if(monoRolling)return;
  openModal(`
    <div class="modal-top"><h3>Winter Metropolis · Game setup</h3><button class="btn btn-ice" onclick="closeModal()">Cancel</button></div>
    <div class="mono-setup-grid">
      <label for="mono-start-cash">Starting cash per team ($)<input id="mono-start-cash" type="number" min="0" max="1000000" step="1" value="${monoStartCash}" inputmode="numeric"></label>
      <label for="mono-gate-income">Income each time you reach or pass Snow Gate ($)<input id="mono-gate-income" type="number" min="0" max="1000000" step="1" value="${monoGateIncome}" inputmode="numeric"></label>
    </div>
    <p>Each correct upgrade question lets you build the next level for half the original purchase price. Lodges charge 150% rent, Grand Chalets 200%.</p>
    <p>Rent challenge: correct = half rent; wrong or time's up = double rent. Or pay normal rent without a question.</p>
    ${monoStarted ? '<p class="mono-risk">Starting a new board resets this game’s cash, positions and properties.</p>' : ''}
    <div class="buttons"><button class="btn btn-gold" onclick="applyMonopolySetup()">Start new board →</button></div>
  `);
}

function applyMonopolySetup() {
  const cashInput=$('mono-start-cash'), incomeInput=$('mono-gate-income');
  for(const input of [cashInput,incomeInput]){
    if(input.value.trim()==='' || !input.checkValidity()){
      input.reportValidity(); input.focus();
      showToast('Enter a whole dollar amount from 0 to 1,000,000.'); return;
    }
  }
  monoStartCash=Number(cashInput.value);
  monoGateIncome=Number(incomeInput.value);
  monoConfigured=true;
  closeModal();
  initMonopoly();
}

function finishMonopolyTurn(p) {
  p.upgradeUsed=false;
  closeModal();
  advanceTeamTurn();
  renderMonopoly();
}
function endMonopolyTurn() { finishMonopolyTurn(monoPlayers[activeTeamIdx]); }


function initMonopoly() {
  if(monoRolling)return;
  $('mono-roll-btn').disabled=false;
  monoStarted=false;
  $('mono-log').textContent='Roll to explore the board. Answer correctly to buy or upgrade a property.';
  $('die-1').textContent=$('die-2').textContent='🎲';
  monoPlayers = teams.map((t, i) => ({ idx: i, cash: monoStartCash, pos: 0, frozen: false, upgradeUsed: false }));
  monoOwners = {};
  monoPot = 200;
  monoRolling = false;
  renderMonopoly();
}

function renderMonopoly() {
  const board = document.getElementById('mono-board');
  const center = board.querySelector('.mono-center');
  board.innerHTML = '';
  board.appendChild(center);

  document.getElementById('mono-pot').textContent = monoPot;
  $('mono-economy').textContent = `Start ${monoMoney(monoStartCash)} · Gate +${monoMoney(monoGateIncome)}`;
  if (teams[activeTeamIdx]) {
    document.getElementById('mono-turn-banner').textContent = `${teams[activeTeamIdx].token} ${teams[activeTeamIdx].name}'s Turn`;
  }

  MONO_SPACES.forEach(sp => {
    const cell = document.createElement('div');
    cell.className = 'mono-space' + (['go', 'jail', 'parking', 'gotojail'].includes(sp.type) ? ' corner' : '');
    cell.style.gridRow = sp.pos[0];
    cell.style.gridColumn = sp.pos[1];
    const own = monoOwners[sp.id];
    const ownerHtml = own && teams[own.ownerIdx]
      ? `<span class="mono-owner-tag" style="background:${teams[own.ownerIdx].color};">${teams[own.ownerIdx].token}${'★'.repeat(own.level)}</span>`
      : '';
    const tokensHere = monoPlayers.filter(p => p.pos === sp.id && teams[p.idx]).map(p => teams[p.idx].token).join('');
    cell.innerHTML = `
      ${sp.type === 'prop' ? `<div class="mono-color-bar" style="background:${sp.color};"></div>` : ''}
      <div class="mono-space-name">${sp.name}</div>
      ${sp.type==='prop' ? `<div class="mono-space-price">${own ? 'Rent '+monoMoney(monoRent(sp,own.level)) : monoMoney(sp.price)}</div>` : sp.type==='go' ? `<div class="mono-space-price">+${monoMoney(monoGateIncome)}</div>` : ''}
      <div>${ownerHtml}</div>
      <div class="mono-tokens">${tokensHere}</div>
    `;
    board.appendChild(cell);
  });

  const side = document.getElementById('mono-sidebar');
  side.innerHTML = '<div style="font-weight:800; color:var(--gold-light); font-size:0.95rem;">❄️ Tycoon Portfolios</div>';
  monoPlayers.forEach((p, i) => {
    if (!teams[i]) return;
    const ownedList = Object.entries(monoOwners).filter(([_, v]) => v.ownerIdx === i).map(([id, v]) => {
      const sp = MONO_SPACES[Number(id)];
      const rent=monoRent(sp,v.level), cost=monoUpgradeCost(sp);
      const canUpgrade= i===activeTeamIdx && !monoRolling && !p.upgradeUsed && !p.frozen && v.level<MONO_LEVELS.length-1 && p.cash>=cost;
      return `<div class="mono-property">
        <div><span class="mono-property-dot" style="background:${sp.color}"></span><strong>${sp.name}</strong></div>
        <div class="mono-property-rent">${MONO_LEVELS[v.level]} · Rent ${monoMoney(rent)}</div>
        ${i===activeTeamIdx && v.level<MONO_LEVELS.length-1 ? `<button class="btn btn-ice mono-upgrade-btn" ${canUpgrade?'':'disabled'} onclick="offerMonopolyUpgrade(${sp.id},false)">Upgrade ${monoMoney(cost)} → Rent ${monoMoney(monoRent(sp,v.level+1))}</button>` : ''}
      </div>`;
    }).join('');
    const card = document.createElement('div');
    card.className = 'mono-team-card' + (i === activeTeamIdx ? ' active' : '');
    card.innerHTML = `
      <div style="display:flex; justify-content:space-between; font-weight:800; margin-bottom:4px;">
        <span>${teams[i].token} ${escapeText(teams[i].name)}</span>
        <span style="color:${p.cash<0?'var(--berry)':'var(--emerald)'};">${monoMoney(p.cash)}</span>
      </div>
      <div class="mono-portfolio-info">${p.frozen ? '❄️ Blizzard Delay · ' : ''}${i===activeTeamIdx && p.upgradeUsed ? 'Upgrade attempt used this turn' : 'Properties'}</div>
      ${ownedList || '<div class="mono-portfolio-info">None yet</div>'}
    `;
    side.appendChild(card);
  });
}

function rollMonopolyDice() {
  if (monoRolling || modalOpen()) return;
  if(!monoConfigured){openMonopolySetup();return;}
  const p = monoPlayers[activeTeamIdx];
  if (!p) return;
  monoStarted=true;
  if (p.frozen) {
    p.frozen = false;
    document.getElementById('mono-log').textContent = `❄️ ${teams[activeTeamIdx].name} cleared the snowstorm delay!`;
    finishMonopolyTurn(p); return;
  }

  monoRolling = true;
  document.getElementById('mono-roll-btn').disabled = true;
  const d1 = document.getElementById('die-1'), d2 = document.getElementById('die-2');
  d1.classList.add('rolling'); d2.classList.add('rolling');

  let ticks = 0;
  const rollInt = setInterval(() => {
    playSound('dice');
    d1.textContent = Math.floor(Math.random() * 6) + 1;
    d2.textContent = Math.floor(Math.random() * 6) + 1;
    ticks++;
    if (ticks >= 8) {
      clearInterval(rollInt);
      d1.classList.remove('rolling'); d2.classList.remove('rolling');
      const v1 = Math.floor(Math.random() * 6) + 1, v2 = Math.floor(Math.random() * 6) + 1;
      d1.textContent = v1; d2.textContent = v2;
      document.getElementById('mono-log').textContent = `${teams[activeTeamIdx].name} rolled ${v1} + ${v2} = ${v1 + v2}!`;
      stepMonopolyToken(p, v1 + v2);
    }
  }, 75);
}

function stepMonopolyToken(p, remaining) {
  if (remaining <= 0) {
    monoRolling = false;
    document.getElementById('mono-roll-btn').disabled = false;
    handleMonopolyLanding(p);
    return;
  }
  p.pos = (p.pos + 1) % 20;
  if (p.pos === 0) { p.cash += monoGateIncome; awardActiveTeam(50); showToast(`❄️ ${teams[p.idx].name} passed 2027 SNOW GATE! +${monoMoney(monoGateIncome)}`); }
  playSound('tick');
  renderMonopoly();
  setTimeout(() => stepMonopolyToken(p, remaining - 1), 185);
}

function handleMonopolyLanding(p) {
  const sp = MONO_SPACES[p.pos], tName = teams[p.idx].name;
  if (sp.type === 'go' || sp.type === 'jail') { document.getElementById('mono-log').textContent = `${tName} landed on ${sp.name}.`; finishMonopolyTurn(p); return; }
  if (sp.type === 'parking') {
    p.cash += monoPot; triggerFireworks(3); playSound('fanfare');
    document.getElementById('mono-log').textContent = `☕ ${tName} collected $${monoPot} from Hot Cocoa Lounge!`;
    monoPot = 100; finishMonopolyTurn(p); return;
  }
  if (sp.type === 'tax') {
    p.cash -= sp.amount; monoPot += sp.amount; playSound('wrong');
    document.getElementById('mono-log').textContent = `💸 ${tName} paid $${sp.amount} New Year Tax.`;
    finishMonopolyTurn(p); return;
  }
  if (sp.type === 'gotojail') {
    p.pos = 5; p.frozen = true; playSound('wrong');
    document.getElementById('mono-log').textContent = `🌨️ Snowstorm! ${tName} is delayed for 1 turn.`;
    finishMonopolyTurn(p); return;
  }
  if (sp.type === 'chance') {
    const card = MONO_CHANCE[Math.floor(Math.random() * MONO_CHANCE.length)];
    card.fn(p, p.idx); playSound('correct');
    openModal(`
      <div class="modal-top"><h3 style="color:var(--gold-light);">🎁 Snow Gift Card</h3></div>
      <div class="q-box" style="text-align:center;">${typeof card.text==='function'?card.text():card.text}</div>
      <button class="btn btn-gold" onclick="endMonopolyTurn()">Continue →</button>
    `);
    return;
  }

  const own = monoOwners[sp.id];
  if (!own) {
    openMonopolyQuestionModal(sp, getFreshQuestion('monopoly'), 'buy', p);
  } else if (own.ownerIdx === p.idx) {
    if (own.level<MONO_LEVELS.length-1 && !p.upgradeUsed && p.cash>=monoUpgradeCost(sp)) offerMonopolyUpgrade(sp.id,true);
    else { $('mono-log').textContent = `${tName} visited their ${MONO_LEVELS[own.level]} at ${sp.name}.`; finishMonopolyTurn(p); }
  } else {
    const rent = monoRent(sp,own.level);
    openModal(`
      <div class="modal-top"><h3 style="color:var(--berry);">🏨 Owned by ${escapeText(teams[own.ownerIdx].name)}!</h3></div>
      <div class="q-box">${escapeText(tName)} landed on <strong>${sp.name}</strong>${own.level ? ' ('+MONO_LEVELS[own.level]+')' : ''}.<br>Rent due: <strong style="color:var(--gold-light);">${monoMoney(rent)}</strong></div>
      <div class="mono-risk"><strong>Risk challenge</strong><br>Correct: pay ${monoMoney(rent/2)} (−50%) · Wrong or timeout: pay ${monoMoney(rent*2)} (2× rent).</div>
      <div class="buttons">
        <button class="btn btn-ice" onclick="payMonopolyRent(${p.idx}, ${own.ownerIdx}, ${rent})">Pay normal rent (${monoMoney(rent)})</button>
        <button class="btn btn-gold" onclick="startMonopolyRescue(${p.idx}, ${own.ownerIdx}, ${rent}, ${sp.id})">Take the risk →</button>
      </div>
    `);
  }
}

function settleMonopolyRent(fromIdx, toIdx, amount) {
  monoPlayers[fromIdx].cash -= amount;
  monoPlayers[toIdx].cash += amount;
  $('mono-log').textContent = `${teams[fromIdx].name} paid ${monoMoney(amount)} rent to ${teams[toIdx].name}.`;
  renderMonopoly();
}
function payMonopolyRent(fromIdx, toIdx, amount) {
  settleMonopolyRent(fromIdx,toIdx,amount);
  playSound('wrong');
  finishMonopolyTurn(monoPlayers[fromIdx]);
}
function offerMonopolyUpgrade(spId, onLanding) {
  const sp=MONO_SPACES[spId], own=monoOwners[spId], p=monoPlayers[activeTeamIdx];
  if(monoRolling || !own || own.ownerIdx!==p.idx || own.level>=MONO_LEVELS.length-1 || p.upgradeUsed || p.frozen || p.cash<monoUpgradeCost(sp))return;
  const cost=monoUpgradeCost(sp), next=own.level+1;
  openModal(`
    <div class="modal-top"><h3>Upgrade ${sp.name}</h3></div>
    <div class="q-box">${MONO_LEVELS[own.level]} → <strong>${MONO_LEVELS[next]}</strong><br>Rent: ${monoMoney(monoRent(sp,own.level))} → <strong>${monoMoney(monoRent(sp,next))}</strong><br>Upgrade cost: ${monoMoney(cost)} · Cash: ${monoMoney(p.cash)}</div>
    <p>Answer correctly to build and pay the upgrade cost. A wrong answer costs nothing, but uses your upgrade attempt for this turn.</p>
    <div class="buttons"><button class="btn btn-ice" onclick="${onLanding?'endMonopolyTurn()':'closeModal()'}">Skip upgrade</button><button class="btn btn-gold" onclick="startMonopolyUpgrade(${sp.id},${onLanding})">Answer to upgrade →</button></div>
  `);
}
function startMonopolyUpgrade(spId,onLanding) {
  const sp=MONO_SPACES[spId], own=monoOwners[spId], p=monoPlayers[activeTeamIdx];
  if(!own || own.ownerIdx!==p.idx || own.level>=MONO_LEVELS.length-1 || p.upgradeUsed || p.cash<monoUpgradeCost(sp))return;
  monoStarted=true;
  p.upgradeUsed=true;
  openMonopolyQuestionModal(sp,getFreshQuestion('monopoly',x=>x.tier>=2),'upgrade',p,{onLanding});
}
function continueMonopolyUpgrade(onLanding) {
  if(onLanding)endMonopolyTurn();
  else {closeModal();renderMonopoly();}
}

function startMonopolyRescue(fromIdx, toIdx, fullRent, spId) {
  openMonopolyQuestionModal(MONO_SPACES[spId], getFreshQuestion('monopoly',x => x.tier >= 2), 'rescue', monoPlayers[fromIdx], { toIdx, fullRent });
}

function openMonopolyQuestionModal(sp, q, mode, p, extra = {}) {
  const title = mode === 'buy' ? `🎩 Buy ${sp.name} (${monoMoney(sp.price)})` : mode === 'upgrade' ? `Upgrade ${sp.name} · ${MONO_LEVELS[monoOwners[sp.id].level+1]}` : `Rent risk challenge · Half or double`;
  const letters = ['A', 'B', 'C', 'D'];
  openModal(`
    <div class="modal-top">
      <h3 style="color:var(--gold-light);">${title}</h3>
      <span class="timer-badge" id="mono-q-timer" style="display:none;">⏱️ 25s</span>
    </div>
    ${mode==='rescue' ? `<div class="mono-risk">Correct: ${monoMoney(extra.fullRent/2)} · Wrong or timeout: ${monoMoney(extra.fullRent*2)}</div>` : ''}
    <div class="q-box">${q.q}</div>
    <div class="options-grid" id="mono-q-opts"></div>
    <div class="explain-box" id="mono-q-exp"></div>
    <div id="mono-q-actions" style="display:none; justify-content:flex-end; gap:10px;"></div>
  `);
  let locked = false;
  const optsEl = document.getElementById('mono-q-opts'), expEl = document.getElementById('mono-q-exp'), actEl = document.getElementById('mono-q-actions');

  function finish(isCorrect) {
    if (locked) return;
    locked = true; clearTimer();
    const btns = optsEl.querySelectorAll('.opt-btn');
    btns.forEach(b => b.disabled = true);
    btns[q.ans].classList.add('correct');
    actEl.style.display = 'flex';
    if (isCorrect) {
      playSound('correct'); awardActiveTeam(50);
      expEl.className = 'explain-box show';
      if (mode === 'buy') {
        expEl.innerHTML = `<strong>✅ Correct!</strong> ${q.exp}`;
        if(p.cash<sp.price)expEl.innerHTML+=' You don’t have enough cash to buy this property.';
        actEl.innerHTML = `<button class="btn btn-ice"  onclick="endMonopolyTurn()">Pass</button><button class="btn btn-gold" ${p.cash<sp.price?"disabled":""} onclick="confirmMonopolyBuy(${sp.id}, ${p.idx})">🏠 Buy for $${sp.price}</button>`;
      } else if (mode === 'upgrade') {
        const own=monoOwners[sp.id], cost=monoUpgradeCost(sp);
        own.level++; p.cash-=cost; triggerFireworks(2);renderMonopoly();
        $('mono-log').textContent = `${teams[p.idx].name} built a ${MONO_LEVELS[own.level]} at ${sp.name} for ${monoMoney(cost)}!`;
        expEl.innerHTML = `<strong>Upgrade built!</strong> Paid ${monoMoney(cost)}. New rent: ${monoMoney(monoRent(sp,own.level))}. ${q.exp}`;
        actEl.innerHTML = `<button class="btn btn-gold" onclick="continueMonopolyUpgrade(${extra.onLanding})">Continue →</button>`;
      } else {
        const half = extra.fullRent / 2;
        settleMonopolyRent(p.idx,extra.toIdx,half);
        expEl.innerHTML = `<strong>Correct! Half rent paid: ${monoMoney(half)}.</strong> ${q.exp}`;
        actEl.innerHTML = `<button class="btn btn-emerald" onclick="endMonopolyTurn()">Continue →</button>`;
      }
    } else {
      playSound('wrong');
      expEl.className = 'explain-box show wrong-exp';
      expEl.innerHTML = `<strong>❌ Incorrect!</strong> ${q.exp}`;
      if(mode==='rescue'){
        const penalty=extra.fullRent*2;
        settleMonopolyRent(p.idx,extra.toIdx,penalty);
        expEl.innerHTML = `<strong>Wrong or out of time! Double rent paid: ${monoMoney(penalty)}.</strong> ${q.exp}`;
      }
      actEl.innerHTML = mode==='upgrade'
        ? `<button class="btn btn-ice" onclick="continueMonopolyUpgrade(${extra.onLanding})">Continue →</button>`
        : '<button class="btn btn-ice" onclick="endMonopolyTurn()">Continue →</button>';
    }
  }

  q.opts.forEach((opt, i) => {
    const b = document.createElement('button');
    b.className = 'opt-btn';
    b.innerHTML = `<span class="opt-letter">${letters[i]}</span><span>${opt}</span>`;
    b.onclick = () => { if (i !== q.ans) b.classList.add('wrong'); finish(i === q.ans); };
    optsEl.appendChild(b);
  });
  startTimer('mono-q-timer', () => finish(false));
}

function confirmMonopolyBuy(spId, pIdx) {
  const sp = MONO_SPACES[spId];
  if(monoPlayers[pIdx].cash<sp.price)return showToast('Insufficient cash. Choose Pass to continue.');
  monoPlayers[pIdx].cash -= sp.price;
  monoOwners[spId] = { ownerIdx: pIdx, level: 0 };
  triggerFireworks(2); playSound('fanfare'); closeModal();
  document.getElementById('mono-log').textContent = `🏠 ${teams[pIdx].name} bought ${sp.name} for $${sp.price}!`;
  finishMonopolyTurn(monoPlayers[pIdx]);
}

function declareMonopolyTycoon() {
  if(monoRolling)return;
  const totals = monoPlayers.map((p, i) => {
    let propVal = 0;
    Object.entries(monoOwners).forEach(([id, v]) => { if (v.ownerIdx === i) propVal += MONO_SPACES[Number(id)].price + v.level*monoUpgradeCost(MONO_SPACES[Number(id)]); });
    return { name: teams[i].name, token: teams[i].token, cash: p.cash, propVal, total: p.cash + propVal };
  }).sort((a, b) => b.total - a.total);
  triggerFireworks(6); playSound('fanfare');
  openModal(`
    <div class="modal-top"><h3 style="color:var(--gold-light);">👑 Winter Metropolis Tycoon Results</h3></div>
    <div class="q-box" style="text-align:center;">🏆 ${totals[0].total===totals[1].total?'Tie':'Winner'}: <strong style="color:var(--gold-light);">${totals.filter(t=>t.total===totals[0].total).map(t=>t.token+' '+escapeText(t.name)).join(' &amp; ')}</strong> (${monoMoney(totals[0].total)})</div>
    ${totals.map((r, i) => `<div class="stat-pill" style="display:flex; justify-content:space-between;"><span>#${i+1} ${r.token} ${escapeText(r.name)}</span><span>Cash ${monoMoney(r.cash)} + Props ${monoMoney(r.propVal)} = <strong>${monoMoney(r.total)}</strong></span></div>`).join('')}
    <button class="btn btn-gold" onclick="closeModal()">Close</button>
  `);
}

/* =====================================================================
   6. GAME 4: SNOWFALL JEOPARDY 2027 (5x5)
   ===================================================================== */
const JEO_CATS = [
  {"name":"People & Feelings"},
  {"name":"Everyday Life"},
  {"name":"Work & Study"},
  {"name":"Travel & Leisure"},
  {"name":"Phrasal Verbs"}
];
let jeoGrid = [], jeoUsed = new Set(), jeoDD = new Set(), jeoPenalty = false;

function toggleJeoPenalty() { jeoPenalty = !jeoPenalty; document.getElementById('jeo-pen-btn').textContent = jeoPenalty ? '⚖️ Wrong Penalty: ON' : '⚖️ Wrong Penalty: OFF'; }

function initJeopardy() {
  jeoUsed.clear(); jeoDD.clear();
  while (jeoDD.size < 2) jeoDD.add(`${Math.floor(Math.random()*5)}-${Math.floor(Math.random()*5)}`);
  jeoGrid=JEO_CATS.map(cat=>{
    const candidates=Q_BANK.filter(q=>q.game==='jeopardy'&&q.category===cat.name);
    const select=(level,n)=>shuffle(candidates.filter(q=>q.level===level))
      .sort((a,b)=>Number(usedQuestionIds.has(a.id))-Number(usedQuestionIds.has(b.id))).slice(0,n);
    const selection=[...select('B1+',2),...select('B2',3)];
    const qs=selection.map((q,r)=>({pts:(r+1)*100,q:getFreshQuestion('jeopardy',item=>item.id===q.id)}));
    return {name:cat.name,qs};
  });
  renderJeopardy();
}

function renderJeopardy() {
  const board = document.getElementById('jeopardy-board');
  board.innerHTML = '';
  jeoGrid.forEach(c => { const h = document.createElement('div'); h.className = 'jeo-cat'; h.textContent = c.name; board.appendChild(h); });
  for (let r = 0; r < 5; r++) {
    for (let c = 0; c < 5; c++) {
      const key = `${c}-${r}`;
      const btn = document.createElement('button');
      btn.className = 'jeo-tile' + (jeoUsed.has(key) ? ' used' : '');
      btn.disabled = jeoUsed.has(key);
      btn.textContent = jeoUsed.has(key) ? '❄️' : '$' + jeoGrid[c].qs[r].pts;
      btn.onclick = () => openJeoTile(c, r);
      board.appendChild(btn);
    }
  }
}

function openJeoTile(c, r) {
  if(jeoUsed.has(c+'-'+r))return;
  const key = `${c}-${r}`, item = jeoGrid[c].qs[r];
  if (jeoDD.has(key)) {
    playSound('fanfare'); triggerFireworks(2);
    const maxWager = Math.max(500, item.pts*2, teams[activeTeamIdx].score);
    openModal(`
      <div class="modal-top"><h3 style="color:var(--gold-light);">❄️ DAILY DOUBLE SNOWFLAKE BONUS!</h3></div>
      <div class="q-box" style="text-align:center;">${escapeText(teams[activeTeamIdx].name)}, choose your wager (up to $${maxWager}):</div>
      <div style="display:flex; justify-content:center; gap:10px; flex-wrap:wrap;">
        <button class="btn btn-ice" onclick="showJeoQ(${c},${r},${item.pts})">Standard ($${item.pts})</button>
        ${item.pts*2<=maxWager?`<button class="btn btn-gold" onclick="showJeoQ(${c},${r},${item.pts*2})">Double ($${item.pts*2})</button>`:''}
        ${maxWager>item.pts*2?`<button class="btn btn-berry" onclick="showJeoQ(${c},${r},${maxWager})">Maximum ($${maxWager})</button>`:''}
      </div>
    `);
  } else showJeoQ(c, r, item.pts);
}

function showJeoQ(c, r, wager) {
  const key = `${c}-${r}`, q = jeoGrid[c].qs[r].q, letters = ['A', 'B', 'C', 'D'];
  let answered = false;
  openModal(`
    <div class="modal-top">
      <h3 style="color:var(--gold-light);">${jeoGrid[c].name} • $${wager}</h3>
      <div style="display:flex; gap:8px; align-items:center;">
        <span class="timer-badge" id="jeo-m-timer" style="display:none;">⏱️ 25s</span>
        <button class="ctrl-btn" onclick="closeModal()">✕ Close</button>
      </div>
    </div>
    <div class="q-box">${q.q}</div>
    <div class="options-grid" id="jeo-m-opts"></div>
    <div class="explain-box" id="jeo-m-exp"></div>
    <div style="display:flex; justify-content:space-between; flex-wrap:wrap; gap:8px;">
      <button class="btn btn-ice" id="jeo-oral-btn">👁️ Reveal Answer (Oral)</button>
      <button class="btn btn-gold" id="jeo-done-btn" style="display:none;" onclick="closeModal()">Back to Board →</button>
    </div>
  `);
  const optsEl = document.getElementById('jeo-m-opts'), expEl = document.getElementById('jeo-m-exp');
  function resolve(idx) {
    if (answered) return;
    answered = true; clearTimer(); jeoUsed.add(key);
    const btns = optsEl.querySelectorAll('.opt-btn');
    btns.forEach(b => b.disabled = true);
    btns[q.ans].classList.add('correct');
    if (idx === q.ans) {
      playSound('correct'); awardActiveTeam(wager); triggerFireworks(2);
      expEl.className = 'explain-box show';
      expEl.innerHTML = `<strong>✅ Correct! +$${wager} for ${escapeText(teams[activeTeamIdx].name)}!</strong> ${q.exp}`;
    } else {
      if (idx >= 0) btns[idx].classList.add('wrong');
      if(idx!==-2)playSound('wrong');
      if (jeoPenalty && idx !== -2) awardActiveTeam(-wager);
      expEl.className = 'explain-box show wrong-exp';
      expEl.innerHTML = `<strong>${idx === -2 ? '👁️ Revealed:' : (idx===-1?'Time’s up!':'❌ Incorrect!')+(jeoPenalty?' −'+wager+' pts.':'')} ${q.opts[q.ans]}</strong><br>${q.exp}`;
    }
    document.getElementById('jeo-oral-btn').style.display = 'none';
    document.getElementById('jeo-done-btn').style.display = 'inline-flex';
    advanceTeamTurn(); renderJeopardy();
    if(jeoUsed.size===25){expEl.innerHTML+='<br>Board complete! Reset the board to play again.';triggerFireworks(4);}
  }
  q.opts.forEach((opt, i) => {
    const b = document.createElement('button');
    b.className = 'opt-btn';
    b.innerHTML = `<span class="opt-letter">${letters[i]}</span><span>${opt}</span>`;
    b.onclick = () => resolve(i);
    optsEl.appendChild(b);
  });
  document.getElementById('jeo-oral-btn').onclick = () => resolve(-2);
  startTimer('jeo-m-timer', () => resolve(-1));
}

/* =====================================================================
   7. GAME 5: BLIZZARD WHEEL BLITZ (10 WEDGES)
   ===================================================================== */
const WHEEL_WEDGES = [
  { label: '+100 PTS', color: '#0369a1', type: 'pts', val: 100 },
  { label: '+200 PTS', color: '#1d4ed8', type: 'pts', val: 200 },
  { label: 'DOUBLE x2', color: '#b45309', type: 'double' },
  { label: '+300 PTS', color: '#047857', type: 'pts', val: 300 },
  { label: 'STEAL 200', color: '#be123c', type: 'steal' },
  { label: 'PASS +200', color: '#0f766e', type: 'gift' },
  { label: 'SNOWSTORM', color: '#334155', type: 'lose' },
  { label: '+500 PTS', color: '#7e22ce', type: 'pts', val: 500 },
  { label: 'GIFT +200', color: '#0284c7', type: 'gift' },
  { label: 'MYSTERY B2', color: '#9f1239', type: 'pts', val: 400 }
];
let wheelTeam=0, wheelAngle = 0, wheelSpinning = false, wheelDouble = false;

function drawWheel() {
  const canvas = document.getElementById('wheel-canvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  ctx.setTransform(2,0,0,2,0,0);
  const cx=170,cy=170,r=161;
  const n = WHEEL_WEDGES.length, arc = (Math.PI * 2) / n;
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  for (let i = 0; i < n; i++) {
    const start = wheelAngle + i * arc, end = start + arc;
    ctx.beginPath(); ctx.moveTo(cx, cy); ctx.arc(cx, cy, r, start, end); ctx.closePath();
    ctx.fillStyle = WHEEL_WEDGES[i].color; ctx.fill();
    ctx.lineWidth = 1; ctx.strokeStyle = '#ffe2a1'; ctx.stroke();
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(start + arc / 2);
    ctx.textAlign = 'right'; ctx.fillStyle = '#fff'; ctx.font = 'bold 12px sans-serif';
    ctx.fillText(WHEEL_WEDGES[i].label, r - 12, 4); ctx.restore();
  }
  ctx.beginPath();ctx.arc(cx,cy,r+3,0,2*Math.PI);ctx.lineWidth=7;ctx.strokeStyle='#e5ac50';ctx.stroke();
  for(let k=0;k<48;k++){
    ctx.beginPath();ctx.arc(cx+164*Math.cos(k*Math.PI/24),cy+164*Math.sin(k*Math.PI/24),1.8,0,Math.PI*2);
    ctx.fillStyle='#fff4cd';ctx.fill();
  }
  ctx.beginPath(); ctx.arc(cx, cy, 26, 0, Math.PI * 2);
  ctx.fillStyle = '#071326'; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = '#38bdf8'; ctx.stroke();
  ctx.fillStyle = '#fde68a'; ctx.font = 'bold 12px sans-serif'; ctx.textAlign = 'center';
  ctx.fillText('2027', cx, cy + 4);
}

function spinWheel() {
  if (wheelSpinning||wheelPending) return;
  wheelTeam=activeTeamIdx;
  wheelSpinning = true;
  document.getElementById('spin-btn').disabled = true;
  document.getElementById('wheel-status').textContent = 'Spinning...';
  const start=performance.now(), from=wheelAngle, travel=(3+Math.random())*Math.PI*2;
  let lastIdx=-1;
  function step(now) {
    const progress=reduced?1:Math.min(1,Math.max(0,(now-start)/6500));
    wheelAngle=from+travel*(1-(1-progress)**3);drawWheel();
    const n = WHEEL_WEDGES.length, arc = (Math.PI * 2) / n;
    const pAng = (Math.PI * 1.5 - (wheelAngle % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
    const idx = Math.floor(pAng / arc) % n;
    if (idx !== lastIdx) { playSound('tick'); lastIdx = idx; }
    if (progress<1) requestAnimationFrame(step);
    else { wheelSpinning = false; document.getElementById('spin-btn').disabled = false; handleWheelResult(WHEEL_WEDGES[idx]); }
  }
  requestAnimationFrame(step);
}

function handleWheelResult(w) {
  const card = document.getElementById('wheel-card');
  document.getElementById('wheel-status').textContent = `Landed on: ${w.label}!`;
  if(matchMedia('(max-width:980px)').matches){
    requestAnimationFrame(()=>card.scrollIntoView({block:'nearest',behavior:reduced?'instant':'smooth'}));
  }
  if (w.type === 'double') {
    wheelDouble = true; playSound('fanfare');
    card.innerHTML = `<div style="margin:auto; text-align:center;"><div style="font-size:2.4rem;">⚡</div><h3 style="color:var(--gold-light);">DOUBLE POINTS ACTIVE!</h3><p>Spin again. A question is worth double. Gifts, steals and snowstorms end the bonus.</p></div>`;
    return;
  }
  if (w.type === 'lose') {
    playSound('wrong'); wheelDouble = false;
    card.innerHTML = `<div style="margin:auto; text-align:center;"><div style="font-size:2.4rem;">🌨️</div><h3 style="color:var(--berry);">SNOWSTORM!</h3><p>${escapeText(teams[activeTeamIdx].name)} loses this turn.</p></div>`;
    advanceTeamTurn(); return;
  }
  if(w.type==='gift'||w.type==='steal')wheelDouble=false;
  if (w.type === 'gift') {
    playSound('fanfare'); triggerFireworks(3); awardActiveTeam(200);
    card.innerHTML = `<div style="margin:auto; text-align:center;"><div style="font-size:2.4rem;">🎁</div><h3 style="color:var(--emerald);">${w.label==='PASS +200'?'FREE PASS!':'WINTER GIFT BONUS!'}</h3><p>${escapeText(teams[activeTeamIdx].name)} receives +200 bonus points!</p></div>`;
    advanceTeamTurn(); return;
  }
  if (w.type === 'steal') {
    playSound('fanfare'); triggerFireworks(2);
    const victim = teams.map((t, i) => ({ t, i })).filter(x => x.i !== activeTeamIdx).sort((a, b) => b.t.score - a.t.score)[0];
    const amt = Math.min(200, Math.max(0, victim.t.score));
    victim.t.score -= amt; teams[activeTeamIdx].score += amt; renderScoreboard();
    card.innerHTML = `<div style="margin:auto; text-align:center;"><div style="font-size:2.4rem;">🥷</div><h3 style="color:var(--berry);">BLIZZARD STEAL!</h3><p>${escapeText(teams[activeTeamIdx].name)} stole <strong>${amt} pts</strong> from ${escapeText(victim.t.name)}!</p></div>`;
    advanceTeamTurn(); return;
  }
  const pts = wheelDouble ? w.val * 2 : w.val;
  wheelPending=true;
  $('spin-btn').disabled=true;
  const q=getFreshQuestion('wheel',w.label==='MYSTERY B2'?q=>q.level==='B2':null);
  card.innerHTML = `
    <div style="display:flex; justify-content:space-between; align-items:center;">
      <span class="stat-pill">Playing for +${pts} pts${wheelDouble ? ' (2x!)' : ''}</span>
      <strong style="color:var(--gold-light);">${escapeText(teams[activeTeamIdx].name)}</strong>
    </div>
    <div class="q-box">${q.q}</div>
    <div class="options-grid" id="w-opts"></div>
    <div class="explain-box" id="w-exp"></div>
  `;
  let done = false;
  const letters = ['A', 'B', 'C', 'D'], optsEl = document.getElementById('w-opts');
  q.opts.forEach((opt, i) => {
    const b = document.createElement('button');
    b.className = 'opt-btn';
    b.innerHTML = `<span class="opt-letter">${letters[i]}</span><span>${opt}</span>`;
    b.onclick = () => {
      if (done) return;
      done = true; clearTimer();
      const all = optsEl.querySelectorAll('.opt-btn');
      all.forEach(x => x.disabled = true);
      all[q.ans].classList.add('correct');
      const exp = document.getElementById('w-exp');
      if (i === q.ans) { playSound('correct'); awardActiveTeam(pts); triggerFireworks(2); exp.className = 'explain-box show'; exp.innerHTML = `<strong>✅ Correct! +${pts} pts!</strong> ${q.exp}`; }
      else { b.classList.add('wrong'); playSound('wrong'); exp.className = 'explain-box show wrong-exp'; exp.innerHTML = `<strong>❌ Not quite!</strong> ${q.exp}`; }
      wheelPending=wheelDouble=false; $('spin-btn').disabled=false; advanceTeamTurn();
    };
    optsEl.appendChild(b);
  });
  startTimer('wheel-timer', () => {
    if (!done) { done = true; playSound('wrong'); $('w-exp').className='explain-box show wrong-exp'; $('w-exp').textContent='Time’s up! '+q.exp; optsEl.querySelectorAll('.opt-btn').forEach((x, i) => { x.disabled = true; if (i === q.ans) x.classList.add('correct'); }); wheelPending=wheelDouble=false; $('spin-btn').disabled=false; advanceTeamTurn(); }
  });
}

/* =====================================================================
   8. GAME 6: FROSTY MEMORY SPARK (12 OR 16 CARDS, 2 DECKS)
   ===================================================================== */
const MEM_DECKS = {
  A: [
    {"term":"Active","clue":"Often moving or taking part","level":"B1+"},
    {"term":"Ancient","clue":"From a very distant past","level":"B1+"},
    {"term":"Available","clue":"Ready to be used","level":"B1+"},
    {"term":"Brief","clue":"Lasting a short time","level":"B1+"},
    {"term":"Correct","clue":"Without mistakes","level":"B1+"},
    {"term":"Crowded","clue":"Full of people","level":"B1+"},
    {"term":"Fierce","clue":"Very strong or aggressive","level":"B1+"},
    {"term":"Handy","clue":"Useful and easy to use","level":"B1+"},
    {"term":"Natural","clue":"Not made by humans","level":"B1+"},
    {"term":"Private","clue":"Not open to everyone","level":"B1+"},
    {"term":"Rare","clue":"Not often found","level":"B1+"},
    {"term":"Visible","clue":"Able to be seen","level":"B1+"},
    {"term":"Abundant","clue":"Existing in large quantities","level":"B2"},
    {"term":"Authentic","clue":"Truly as claimed","level":"B2"},
    {"term":"Cautious","clue":"Careful to avoid danger","level":"B2"},
    {"term":"Clumsy","clue":"Moving without coordination","level":"B2"},
    {"term":"Definite","clue":"Certain and clear","level":"B2"},
    {"term":"Devoted","clue":"Deeply loyal and loving","level":"B2"},
    {"term":"Diverse","clue":"Including many different types","level":"B2"},
    {"term":"Elegant","clue":"Graceful and stylish","level":"B2"},
    {"term":"Fragile","clue":"Easily broken or damaged","level":"B2"},
    {"term":"Massive","clue":"Very large and heavy","level":"B2"},
    {"term":"Obscure","clue":"Not well known","level":"B2"},
    {"term":"Portable","clue":"Easy to carry","level":"B2"}
  ],
  B: [
    {"term":"Admire","clue":"Respect someone for their qualities","level":"B1+"},
    {"term":"Announce","clue":"Tell the public something officially","level":"B1+"},
    {"term":"Attach","clue":"Fasten one thing to another","level":"B1+"},
    {"term":"Behave","clue":"Act in a particular way","level":"B1+"},
    {"term":"Collect","clue":"Gather things together","level":"B1+"},
    {"term":"Deliver","clue":"Take goods to a recipient","level":"B1+"},
    {"term":"Decorate","clue":"Make a place look more attractive","level":"B1+"},
    {"term":"Protect","clue":"Keep someone safe from harm","level":"B1+"},
    {"term":"Replace","clue":"Put something else in its place","level":"B1+"},
    {"term":"Rescue","clue":"Save someone from danger","level":"B1+"},
    {"term":"Select","clue":"Choose from several options","level":"B1+"},
    {"term":"Support","clue":"Give someone help","level":"B1+"},
    {"term":"Abandon","clue":"Leave something permanently","level":"B2"},
    {"term":"Adjust","clue":"Change slightly to fit","level":"B2"},
    {"term":"Assign","clue":"Give someone a specific task","level":"B2"},
    {"term":"Conceal","clue":"Keep something hidden","level":"B2"},
    {"term":"Detect","clue":"Discover something hard to notice","level":"B2"},
    {"term":"Enhance","clue":"Make quality or value better","level":"B2"},
    {"term":"Expand","clue":"Become larger or more extensive","level":"B2"},
    {"term":"Identify","clue":"Establish what something is","level":"B2"},
    {"term":"Preserve","clue":"Keep something in its original condition","level":"B2"},
    {"term":"Restore","clue":"Return something to a good condition","level":"B2"},
    {"term":"Retain","clue":"Continue to keep something","level":"B2"},
    {"term":"Tolerate","clue":"Accept something unpleasant without complaining","level":"B2"}
  ]
};
function resetStreak(){
  memStreak=0;
  $('mem-streak').textContent='0';
}
let memoryTeam=-1,flipTimeout, memDeck = 'A', memPairsCount = 8, memCards = [], memFlipped = [], memMatches = 0, memMoves = 0, memStreak = 0, memBusy = false;

function setMemoryDeck(d) {
  memDeck = d;
  document.getElementById('mem-deck-a').className = d === 'A' ? 'btn btn-gold' : 'btn btn-ice';
  document.getElementById('mem-deck-b').className = d === 'B' ? 'btn btn-gold' : 'btn btn-ice';
  initMemory();
}
function toggleMemorySize() {
  memPairsCount = memPairsCount === 8 ? 6 : 8;
  document.getElementById('mem-size-btn').textContent = `📐 Size: ${memPairsCount * 2} Cards`;
  initMemory();
}
function initMemory() {
  clearTimeout(flipTimeout);
  memMatches = 0; memMoves = 0; memStreak = 0; memFlipped = []; memBusy = false;
  document.getElementById('mem-matches').textContent = '0';
  document.getElementById('mem-total').textContent = memPairsCount;
  document.getElementById('mem-moves').textContent = '0';
  document.getElementById('mem-streak').textContent = '0';
  const deck=MEM_DECKS[memDeck], half=memPairsCount/2;
  const pairs=shuffle([...shuffle(deck.filter(p=>p.level==='B1+')).slice(0,half),
    ...shuffle(deck.filter(p=>p.level==='B2')).slice(0,half)]);
  memCards = [];
  pairs.forEach((p, id) => { memCards.push({ id, text: p.term, matched: false }); memCards.push({ id, text: p.clue, matched: false }); });
  memCards=shuffle(memCards);
  const grid = document.getElementById('memory-grid');
  grid.innerHTML = '';
  memCards.forEach((c, i) => {
    const el = document.createElement('button');
    el.setAttribute('aria-label','Card '+(i+1));
    el.className = 'mem-card'; el.id = `mc-${i}`; el.onclick = () => flipMem(i);
    el.innerHTML = `<div class="mem-inner"><div class="mem-face mem-back">${svg("snow")}</div><div class="mem-face mem-front">${c.text}</div></div>`;
    grid.appendChild(el);
  });
}
function flipMem(i) {
  if (memBusy || memCards[i].matched || memFlipped.includes(i)) return;
  playSound('click');
  document.getElementById(`mc-${i}`).classList.add('flipped');
  $('mc-'+i).setAttribute('aria-label',memCards[i].text);
  memFlipped.push(i);
  if (memFlipped.length === 2) {
    memMoves++; document.getElementById('mem-moves').textContent = memMoves;
    const [a, b] = memFlipped;
    if (memCards[a].id === memCards[b].id) {
      memCards[a].matched = memCards[b].matched = true;
      document.getElementById(`mc-${a}`).classList.add('matched');
      document.getElementById(`mc-${b}`).classList.add('matched');
      memoryTeam=activeTeamIdx;
      memMatches++; memStreak++;
      document.getElementById('mem-matches').textContent = memMatches;
      document.getElementById('mem-streak').textContent = memStreak;
      awardActiveTeam(100 + (memStreak > 1 ? 50 : 0));
      playSound('correct'); memFlipped = [];
      if (memMatches === memPairsCount) { triggerFireworks(6); playSound('fanfare'); showToast('❄️ Memory Board Cleared!'); }
    } else {
      memBusy = true; memStreak = 0; document.getElementById('mem-streak').textContent = '0';
      flipTimeout=setTimeout(() => {
        for(const id of [a,b])$('mc-'+id).setAttribute('aria-label','Card '+(id+1));
        document.getElementById(`mc-${a}`).classList.remove('flipped');
        document.getElementById(`mc-${b}`).classList.remove('flipped');
        memFlipped = []; memBusy = false; advanceTeamTurn();
      }, 800);
    }
  }
}

/* =====================================================================
   9. GAME 7: SNOWFLAKE SENTENCE FORGE (10 ROUNDS)
   ===================================================================== */
const FORGE_DATA = [
  {"term":"make progress","level":"B1+","cat":"B1+ Vocabulary & Phrases","clue":"Move closer to achieving a goal.","words":["We","made","steady","progress","with","the","renovation."],"dist":["did","over"]},
  {"term":"take part","level":"B1+","cat":"B1+ Vocabulary & Phrases","clue":"Participate in an event.","words":["Many","students","took","part","in","the","school","play."],"dist":["made","on"]},
  {"term":"pay attention","level":"B1+","cat":"B1+ Vocabulary & Phrases","clue":"Concentrate on what you are hearing.","words":["Please","pay","attention","to","the","safety","instructions."],"dist":["give","at"]},
  {"term":"take responsibility","level":"B1+","cat":"B1+ Vocabulary & Phrases","clue":"Accept that a task is yours to deal with.","words":["I","will","take","responsibility","for","the","final","report."],"dist":["make","about"]},
  {"term":"make friends","level":"B1+","cat":"B1+ Vocabulary & Phrases","clue":"Begin to have friendly relationships with people.","words":["She","made","new","friends","at","her","summer","camp."],"dist":["did","on"]},
  {"term":"have difficulty","level":"B1+","cat":"B1+ Vocabulary & Phrases","clue":"Find something challenging.","words":["He","had","difficulty","opening","the","heavy","door."],"dist":["made","on"]},
  {"term":"keep in touch","level":"B1+","cat":"B1+ Vocabulary & Phrases","clue":"Stay in contact with someone.","words":["We","kept","in","touch","after","leaving","school."],"dist":["took","at"]},
  {"term":"make a difference","level":"B1+","cat":"B1+ Vocabulary & Phrases","clue":"Have an effect that helps improve a situation.","words":["Small","actions","can","make","a","big","difference."],"dist":["do","many"]},
  {"term":"take place","level":"B1+","cat":"B1+ Vocabulary & Phrases","clue":"Happen at a particular time or location.","words":["The","festival","will","take","place","in","July."],"dist":["make","on"]},
  {"term":"get used to","level":"B1+","cat":"B1+ Vocabulary & Phrases","clue":"Become familiar with something new.","words":["I","soon","got","used","to","the","early","mornings."],"dist":["became","with"]},
  {"term":"have a look","level":"B1+","cat":"B1+ Vocabulary & Phrases","clue":"Examine something briefly.","words":["Can","you","have","a","look","at","my","design?"],"dist":["make","on"]},
  {"term":"make up one's mind","level":"B1+","cat":"B1+ Vocabulary & Phrases","clue":"Reach a decision after thinking.","words":["She","made","up","her","mind","to","study","abroad."],"dist":["did","of"]},
  {"term":"on purpose","level":"B1+","cat":"B1+ Vocabulary & Phrases","clue":"Do something intentionally.","words":["He","did","not","break","the","vase","on","purpose."],"dist":["by","in"]},
  {"term":"at least","level":"B1+","cat":"B1+ Vocabulary & Phrases","clue":"Indicate a minimum amount.","words":["The","trip","will","take","at","least","two","hours."],"dist":["on","most"]},
  {"term":"be in charge","level":"B1+","cat":"B1+ Vocabulary & Phrases","clue":"Have responsibility for running something.","words":["Our","teacher","is","in","charge","of","the","competition."],"dist":["on","from"]},
  {"term":"set an example","level":"B2","cat":"B2 Vocabulary & Phrases","clue":"Behave in a way that others can learn from.","words":["Older","students","should","set","a","good","example."],"dist":["make","an"]},
  {"term":"come to terms with","level":"B2","cat":"B2 Vocabulary & Phrases","clue":"Accept and learn to deal with a difficult reality.","words":["She","gradually","came","to","terms","with","the","news."],"dist":["went","at"]},
  {"term":"make ends meet","level":"B2","cat":"B2 Vocabulary & Phrases","clue":"Have enough money to cover basic expenses.","words":["They","worked","hard","to","make","ends","meet."],"dist":["do","join"]},
  {"term":"take into account","level":"B2","cat":"B2 Vocabulary & Phrases","clue":"Consider a factor before making a decision.","words":["We","must","take","everyone's","views","into","account."],"dist":["put","on"]},
  {"term":"draw a conclusion","level":"B2","cat":"B2 Vocabulary & Phrases","clue":"Reach a judgement based on the facts.","words":["They","drew","a","conclusion","from","the","results."],"dist":["made","at"]},
  {"term":"reach a consensus","level":"B2","cat":"B2 Vocabulary & Phrases","clue":"Arrive at a general agreement.","words":["The","committee","finally","reached","a","consensus."],"dist":["arrived","on"]},
  {"term":"raise awareness","level":"B2","cat":"B2 Vocabulary & Phrases","clue":"Make more people know about an important issue.","words":["The","campaign","raised","awareness","of","ocean","pollution."],"dist":["lifted","at"]},
  {"term":"come in handy","level":"B2","cat":"B2 Vocabulary & Phrases","clue":"Prove useful when needed.","words":["A","spare","charger","might","come","in","handy."],"dist":["go","on"]},
  {"term":"go the extra mile","level":"B2","cat":"B2 Vocabulary & Phrases","clue":"Make an additional effort beyond what is expected.","words":["Our","guide","went","the","extra","mile","for","us."],"dist":["did","kilometre"]},
  {"term":"get carried away","level":"B2","cat":"B2 Vocabulary & Phrases","clue":"Become so excited that you lose control.","words":["I","got","carried","away","during","the","celebration."],"dist":["took","off"]},
  {"term":"miss the point","level":"B2","cat":"B2 Vocabulary & Phrases","clue":"Fail to understand the main idea.","words":["You","missed","the","point","of","his","argument."],"dist":["lost","at"]},
  {"term":"have second thoughts","level":"B2","cat":"B2 Vocabulary & Phrases","clue":"Begin to doubt a previous decision.","words":["She","had","second","thoughts","about","the","offer."],"dist":["made","on"]},
  {"term":"take something for granted","level":"B2","cat":"B2 Vocabulary & Phrases","clue":"Fail to appreciate something because it seems certain.","words":["We","often","take","clean","water","for","granted."],"dist":["make","given"]},
  {"term":"keep someone in the loop","level":"B2","cat":"B2 Vocabulary & Phrases","clue":"Keep someone informed about what is happening.","words":["Please","keep","me","in","the","loop","about","changes."],"dist":["take","on"]},
  {"term":"stand a chance","level":"B2","cat":"B2 Vocabulary & Phrases","clue":"Have a possibility of succeeding.","words":["Our","team","still","stands","a","chance","of","winning."],"dist":["sits","to"]}
];
let fSolved=false, fIdx = 0, fDone = 0, fRail = [], fBank = [], fChecked = false;
let forgeRounds=[];

function initForge() {
  const easy=shuffle(FORGE_DATA.filter(q=>q.level==='B1+')).slice(0,5);
  const hard=shuffle(FORGE_DATA.filter(q=>q.level==='B2')).slice(0,5);
  forgeRounds=easy.flatMap((item,i)=>[item,hard[i]]);
  fIdx=0; fDone=0; $('forge-done').textContent='0'; loadForge();
}
function loadForge() {
  fSolved=false;
  $('forge-next-btn').textContent=fIdx===forgeRounds.length-1?'Finish →':'Next round →';
  document.querySelectorAll('.forge-panel .btn').forEach(b=>b.disabled=false);
  const r = forgeRounds[fIdx]; fChecked = false; fRail = [];
  fBank = shuffle([...r.words,...r.dist]);
  document.getElementById('forge-round').textContent = fIdx + 1;
  document.getElementById('forge-cat').textContent = r.cat;
  document.getElementById('forge-clue').textContent = '❄️ Clue: ' + r.clue;
  document.getElementById('forge-explain').className = 'explain-box';
  document.getElementById('forge-next-btn').style.display = 'none';
  renderForge();
}
function renderForge() {
  if(!fChecked)$('forge-explain').className='explain-box';
  const target = forgeRounds[fIdx].words, rail = document.getElementById('forge-rail'), bank = document.getElementById('forge-bank');
  rail.innerHTML = fRail.length ? '' : '<span style="color:var(--muted); font-size:0.88rem;">Click icy tiles below to build the sentence...</span>';
  fRail.forEach((w, i) => {
    const t = document.createElement('button');
    t.disabled=fSolved;
    t.className = 'word-tile' + (fChecked ? (w === target[i] ? ' tile-correct' : ' tile-wrong') : '');
    t.textContent = w;
    t.onclick = () => { fChecked = false; fBank.push(fRail.splice(i, 1)[0]); playSound('click'); renderForge(); };
    rail.appendChild(t);
  });
  bank.innerHTML = '';
  fBank.forEach((w, i) => {
    const t = document.createElement('button');
    t.disabled=fSolved;
    t.className = 'word-tile'; t.textContent = w;
    t.onclick = () => { fChecked = false; fRail.push(fBank.splice(i, 1)[0]); playSound('click'); renderForge(); };
    bank.appendChild(t);
  });
}
function checkForge() {
  if(fSolved)return;
  const target = forgeRounds[fIdx].words; fChecked = true; renderForge();
  const exp = document.getElementById('forge-explain');
  if (fRail.length === target.length && fRail.every((w, i) => w === target[i])) {
    fSolved=true;
    document.querySelectorAll('.forge-panel button:not(#forge-next-btn)').forEach(b=>b.disabled=true);
    playSound('correct'); awardActiveTeam(100); triggerFireworks(3);
    if (document.getElementById('forge-next-btn').style.display === 'none') { fDone++; document.getElementById('forge-done').textContent = fDone; }
    exp.className = 'explain-box show';
    exp.innerHTML = `<strong>✅ Perfect! +100 pts for ${escapeText(teams[activeTeamIdx].name)}!</strong> "${target.join(' ')}"`;
    document.getElementById('forge-next-btn').style.display = 'inline-flex';
  } else {
    playSound('wrong'); exp.className = 'explain-box show wrong-exp';
    exp.innerHTML = '<strong>❌ Almost there!</strong> Green tiles are in the right spot; fix the red tiles and leave the 2 distractor words in the bank.';
  }
}
function hintForge() {
  const target = forgeRounds[fIdx].words;
  let p = 0; while (p < target.length && fRail[p] === target[p]) p++;
  if (p >= target.length) return;
  const need = target[p], bi = fBank.indexOf(need);
  if (bi !== -1) { fBank.splice(bi, 1); fRail.splice(p, 0, need); }
  else { const ri = fRail.indexOf(need, p); if (ri !== -1) { fRail.splice(ri, 1); fRail.splice(p, 0, need); } }
  fChecked = false; playSound('click'); renderForge();
}
function clearForge() { fBank.push(...fRail); fRail = []; fChecked = false; renderForge(); }
function shuffleForgeBank() { fBank=shuffle(fBank); playSound('click'); renderForge(); }
function nextForgeRound() {
  if (fIdx < forgeRounds.length - 1) { fIdx++; advanceTeamTurn(); loadForge(); }
  else { triggerFireworks(6); playSound('fanfare'); showToast('All 10 sentences complete!'); initForge(); showScreen('hub'); }
}

/* ================= BOOT ================= */
window.addEventListener('resize', ()=>{
  resizeFx();
  const mascot=$('climber-mascot');
  if(billQ)positionClimber(Number(mascot.dataset.step),['celebrate','parachuting','nervous'].find(c=>mascot.classList.contains(c)));
});
initBackdrops();
resizeFx();
snowLabel();
animateFx();
renderScoreboard();
initBingo();
initMonopoly();
initMemory();
initForge();

