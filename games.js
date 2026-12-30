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
function changeTeams(delta){
  if(window.LiveBuzzer?.active)return showToast('End the live room before changing the number of teams.');
  if(wheelPending || wheelDouble || memFlipped.length || currentBingoClue){
    return showToast('Finish the open turn in '+(wheelPending||wheelDouble?'Wheel Blitz':memFlipped.length?'Memory':'Tombala')+' first.');
  }
  if((bingoCount || Object.keys(monoOwners).length || monoStarted) &&
     !confirm('Restart Tombala and Winter Metropolis to change teams?'))return;
  if(delta>0)addTeam();else removeTeam();
  manageTeams();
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

function addTeam() {
  if (teams.length >= 4) { showToast('Maximum 4 teams reached!'); return; }
  const i = teams.length;
  teams.push({ name: DEFAULT_NAMES[i], score: 0, color: TEAM_COLORS[i], token: TEAM_TOKENS[i] });
  renderScoreboard();
  initBingo();
  initMonopoly();
  showToast(`${DEFAULT_NAMES[i]} joined the Winter Gala!`);
}

function removeTeam() {
  if (teams.length <= 2) { showToast('Minimum 2 teams required!'); return; }
  teams.pop();
  if (activeTeamIdx >= teams.length) activeTeamIdx = 0;
  renderScoreboard();
  initBingo();
  initMonopoly();
}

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
   2. 90-QUESTION NON-REPEATING BANK (GENERAL B2 VOCABULARY & CULTURE)
   ===================================================================== */
const Q_BANK = [
  {"id":1,"tag":"vocab_everyday","tier":1,"q":"The café is always packed on Saturday mornings. What does packed mean here?","opts":["very crowded","extremely expensive","newly decorated","completely silent"],"ans":0,"exp":"Packed describes a place full of people.","hint":"There is hardly any room to move."},
  {"id":2,"tag":"vocab_everyday","tier":1,"q":"I was ______ when I realised my lost phone was safely in my bag.","opts":["relieved","jealous","furious","guilty"],"ans":0,"exp":"Relieved means no longer worried after a problem ends.","hint":"The worry disappears."},
  {"id":3,"tag":"vocab_everyday","tier":1,"q":"This jacket is stylish, but at that price it isn't ______ for me.","opts":["affordable","comfortable","available","suitable"],"ans":0,"exp":"Affordable means not too expensive for someone's budget.","hint":"Think about being able to pay."},
  {"id":4,"tag":"vocab_everyday","tier":1,"q":"My neighbour always offers to help carry heavy shopping bags. She's very ______.","opts":["considerate","careless","impatient","selfish"],"ans":0,"exp":"Considerate people think about other people's needs.","hint":"She thinks about others."},
  {"id":5,"tag":"vocab_everyday","tier":1,"q":"After cycling all afternoon, we were absolutely ______ and ready for bed.","opts":["exhausted","delighted","embarrassed","confused"],"ans":0,"exp":"Exhausted means extremely tired.","hint":"You have no energy left."},
  {"id":6,"tag":"vocab_everyday","tier":1,"q":"The instructions were so ______ that we assembled the shelf in ten minutes.","opts":["straightforward","complicated","vague","misleading"],"ans":0,"exp":"Straightforward means easy to understand or do.","hint":"There was nothing difficult about the instructions."},
  {"id":7,"tag":"vocab_everyday","tier":1,"q":"Our hotel was a short walk from the station, which was really ______.","opts":["convenient","isolated","ordinary","unpleasant"],"ans":0,"exp":"Convenient means useful and easy to access or arrange.","hint":"It made the journey easier."},
  {"id":8,"tag":"vocab_everyday","tier":2,"q":"When nobody spoke at the party, an ______ silence filled the room.","opts":["awkward","peaceful","pleasant","relaxing"],"ans":0,"exp":"Awkward describes an uncomfortable social situation.","hint":"Nobody knew what to say."},
  {"id":9,"tag":"vocab_everyday","tier":2,"q":"Mia refuses to change her mind even when everyone proves her wrong. She's ______.","opts":["stubborn","flexible","generous","sensible"],"ans":0,"exp":"Stubborn means unwilling to change your mind.","hint":"She will not listen to other opinions."},
  {"id":10,"tag":"vocab_everyday","tier":2,"q":"The new restaurant was fully booked, so we needed a ______.","opts":["reservation","receipt","refund","discount"],"ans":0,"exp":"A reservation is an arrangement to keep a table or place for you.","hint":"Book ahead next time."},
  {"id":11,"tag":"vocab_everyday","tier":2,"q":"We all laughed at the costume, but Leo felt ______ because everyone was looking at him.","opts":["embarrassed","determined","confident","grateful"],"ans":0,"exp":"Embarrassed means feeling uncomfortable or ashamed in front of others.","hint":"He wished nobody were looking."},
  {"id":12,"tag":"vocab_everyday","tier":2,"q":"I bought these shoes yesterday, but they're damaged. I'd like a ______, please.","opts":["refund","reward","fine","fare"],"ans":0,"exp":"A refund is money returned after a purchase.","hint":"You want your money back."},
  {"id":13,"tag":"vocab_everyday","tier":2,"q":"Don't worry about the stain; it's only ______ and will wash out easily.","opts":["temporary","permanent","valuable","serious"],"ans":0,"exp":"Temporary means lasting for only a limited time.","hint":"It won't stay forever."},
  {"id":14,"tag":"vocab_everyday","tier":2,"q":"I'm looking for a ______ laptop that won't keep breaking down.","opts":["reliable","fashionable","delicate","ordinary"],"ans":0,"exp":"Reliable things work as expected and can be depended on.","hint":"It should keep working."},
  {"id":15,"tag":"vocab_everyday","tier":3,"q":"We didn't plan to go to the cinema. It was a completely ______ decision.","opts":["spontaneous","deliberate","predictable","routine"],"ans":0,"exp":"Spontaneous decisions are made without planning.","hint":"It happened on the spur of the moment."},
  {"id":16,"tag":"vocab_everyday","tier":3,"q":"After a long day of noisy shops, a quiet evening at home sounded ______.","opts":["appealing","exhausting","irritating","demanding"],"ans":0,"exp":"Appealing means attractive or enjoyable to think about.","hint":"It sounds like something you would like."},
  {"id":17,"tag":"vocab_everyday","tier":3,"q":"I knew the route was long, but the beautiful views made the hike ______.","opts":["worthwhile","pointless","unbearable","unsuitable"],"ans":0,"exp":"Worthwhile means worth the time or effort spent.","hint":"The reward made the effort worth it."},
  {"id":18,"tag":"vocab_everyday","tier":3,"q":"The speaker was so ______ that the audience stayed interested for the whole hour.","opts":["engaging","dull","distant","defensive"],"ans":0,"exp":"Engaging means interesting and able to hold someone's attention.","hint":"Nobody got bored."},
  {"id":19,"tag":"vocab_everyday","tier":3,"q":"The queue kept getting longer, and the customers grew increasingly ______.","opts":["impatient","grateful","cheerful","relaxed"],"ans":0,"exp":"Impatient means annoyed because you have to wait.","hint":"They wanted things to happen faster."},
  {"id":20,"tag":"vocab_everyday","tier":3,"q":"The comedy show was ______; I laughed so hard my stomach hurt.","opts":["hilarious","gloomy","disappointing","predictable"],"ans":0,"exp":"Hilarious means extremely funny.","hint":"It made you laugh a lot."},
  {"id":21,"tag":"vocab_b2","tier":1,"q":"The scenery from the top of the mountain was so beautiful that we stopped talking. It was ______.","opts":["breathtaking","ordinary","crowded","uncomfortable"],"ans":0,"exp":"Breathtaking means extremely impressive or beautiful.","hint":"The view took your breath away."},
  {"id":22,"tag":"vocab_b2","tier":1,"q":"I can't hear the teacher because the constant notifications are so ______.","opts":["distracting","reassuring","refreshing","inspiring"],"ans":0,"exp":"Distracting things take your attention away from what matters.","hint":"You cannot concentrate."},
  {"id":23,"tag":"vocab_b2","tier":1,"q":"She is very ______ to finish her first marathon, even when training gets tough.","opts":["determined","indifferent","hesitant","unwilling"],"ans":0,"exp":"Determined means strongly wanting to achieve something.","hint":"She refuses to give up."},
  {"id":24,"tag":"vocab_b2","tier":1,"q":"The little guesthouse had a warm, friendly ______ that made us feel at home.","opts":["atmosphere","appointment","agreement","advertisement"],"ans":0,"exp":"Atmosphere is the feeling or mood of a place.","hint":"Think about the way a place feels."},
  {"id":25,"tag":"vocab_b2","tier":1,"q":"The new video game is so ______ that I keep wanting to play another round.","opts":["addictive","outdated","confusing","ordinary"],"ans":0,"exp":"Addictive describes something you find hard to stop doing.","hint":"Just one more round!"},
  {"id":26,"tag":"vocab_b2","tier":1,"q":"Our coach gave us some ______ advice before the match: stay calm and work together.","opts":["valuable","useless","inaccurate","irrelevant"],"ans":0,"exp":"Valuable advice is useful and important.","hint":"The advice helped."},
  {"id":27,"tag":"vocab_b2","tier":1,"q":"The trip was ______; we'll still be talking about it in ten years.","opts":["memorable","forgettable","routine","temporary"],"ans":0,"exp":"Memorable means worth remembering for a long time.","hint":"You won't forget it."},
  {"id":28,"tag":"vocab_b2","tier":2,"q":"You can change the date of your ticket without paying extra. The booking is ______.","opts":["flexible","permanent","strict","limited"],"ans":0,"exp":"Flexible arrangements can be changed to suit your needs.","hint":"The date is not fixed."},
  {"id":29,"tag":"vocab_b2","tier":2,"q":"The directions I received were so ______ that I couldn't tell which bus I needed.","opts":["vague","precise","detailed","clear"],"ans":0,"exp":"Vague information is not clear or specific enough.","hint":"It lacks important details."},
  {"id":30,"tag":"vocab_b2","tier":2,"q":"The room was full of strangers, but our friendly host immediately put us ______.","opts":["at ease","under pressure","on hold","in charge"],"ans":0,"exp":"Put someone at ease means make them feel comfortable and relaxed.","hint":"The host helped everyone relax."},
  {"id":31,"tag":"vocab_b2","tier":2,"q":"We need to take our own food because there are very few shops in this ______ village.","opts":["remote","central","busy","coastal"],"ans":0,"exp":"Remote means far away from towns or other places.","hint":"It is difficult to reach."},
  {"id":32,"tag":"vocab_b2","tier":2,"q":"The documentary was very ______; it made me question my everyday habits.","opts":["thought-provoking","irrelevant","shallow","monotonous"],"ans":0,"exp":"Thought-provoking describes something that makes you think deeply.","hint":"It made you reflect."},
  {"id":33,"tag":"vocab_b2","tier":2,"q":"I was ______ by all the choices on the menu and couldn't decide what to order.","opts":["overwhelmed","satisfied","relieved","convinced"],"ans":0,"exp":"Overwhelmed means feeling there is too much to deal with.","hint":"There were too many choices."},
  {"id":34,"tag":"vocab_b2","tier":2,"q":"He forgot my birthday, but I knew it wasn't ______. He'd simply been busy.","opts":["intentional","reasonable","avoidable","expected"],"ans":0,"exp":"Intentional means done on purpose.","hint":"It was an accident."},
  {"id":35,"tag":"vocab_b2","tier":3,"q":"It's a busy weekend, so booking your train tickets in ______ is a good idea.","opts":["advance","return","private","person"],"ans":0,"exp":"In advance means before something happens or is needed.","hint":"Buy them before you travel."},
  {"id":36,"tag":"vocab_b2","tier":3,"q":"The coach was ______: she understood why I was nervous and helped me practise.","opts":["reassuring","judgemental","unpredictable","aggressive"],"ans":0,"exp":"Reassuring means making someone feel less worried.","hint":"She helped calm your nerves."},
  {"id":37,"tag":"culture_tr","tier":1,"q":"In which Turkish province is the 11,000-year-old site of Göbeklitepe located?","opts":["Şanlıurfa","Konya","Nevşehir","Mardin"],"ans":0,"exp":"Göbeklitepe in Şanlıurfa is one of the world’s oldest known temple complexes.","hint":"A southeastern city also famous for Balıklıgöl."},
  {"id":38,"tag":"culture_tr","tier":1,"q":"Which Turkish scientist won the 2015 Nobel Prize in Chemistry for DNA repair?","opts":["Prof. Dr. Aziz Sancar","Cahit Arf","Oktay Sinanoğlu","Gazi Yaşargil"],"ans":0,"exp":"Aziz Sancar won the 2015 Nobel Prize in Chemistry for mapping cellular DNA repair.","hint":"He was born in Savur, Mardin."},
  {"id":39,"tag":"culture_tr","tier":1,"q":"What is the highest mountain peak in Türkiye (5,137 m)?","opts":["Mount Ağrı (Ararat)","Mount Erciyes","Mount Uludağ","Mount Kaçkar"],"ans":0,"exp":"Mount Ağrı (Ağrı Dağı) in eastern Türkiye is the country’s highest peak.","hint":"Located in the far east of Türkiye."},
  {"id":40,"tag":"culture_tr","tier":1,"q":"Which classic Turkish family board game is played across Türkiye every New Year’s Eve?","opts":["Tombala","Okey 101","Mangala","Backgammon"],"ans":0,"exp":"Tombala (Turkish Bingo) is the most iconic New Year’s Eve family game in Türkiye.","hint":"You shout \"Çinko!\" when you finish a row."},
  {"id":41,"tag":"culture_tr","tier":1,"q":"Türkiye’s women’s national volleyball team (\"Filenin Sultanları\") won which major title in 2023?","opts":["CEV European Championship","Winter Olympics","Copa América","Wimbledon"],"ans":0,"exp":"Filenin Sultanları won both the 2023 FIVB Nations League and the 2023 European Championship.","hint":"They defeated Serbia in a thrilling 5-set final in Brussels."},
  {"id":42,"tag":"culture_tr","tier":1,"q":"Which region of Türkiye is famous worldwide for its \"fairy chimneys\" (Peri Bacaları)?","opts":["Cappadocia","Bodrum","Rize","Edirne"],"ans":0,"exp":"Cappadocia in Central Anatolia is famous for volcanic rock formations and hot-air balloons.","hint":"Nevşehir and Göreme are right in the heart of it."},
  {"id":43,"tag":"culture_tr","tier":2,"q":"Who won the 2003 Eurovision Song Contest for Türkiye with \"Everyway That I Can\"?","opts":["Sertab Erener","Tarkan","Hadise","Sezen Aksu"],"ans":0,"exp":"Sertab Erener won Eurovision 2003 in Riga with \"Everyway That I Can\".","hint":"Her victory brought the 2004 Eurovision contest to Istanbul."},
  {"id":44,"tag":"culture_tr","tier":2,"q":"Which legendary Turkish weightlifter was nicknamed \"Pocket Hercules\" (Cep Herkülü)?","opts":["Naim Süleymanoğlu","Hamza Yerlikaya","Mete Gazoz","Taha Akgül"],"ans":0,"exp":"Naim Süleymanoğlu won three consecutive Olympic gold medals and broke 46 world records.","hint":"A hit Turkish biopic film was made about his life in 2019."},
  {"id":45,"tag":"culture_tr","tier":2,"q":"Which Turkish novelist won the 2006 Nobel Prize in Literature?","opts":["Orhan Pamuk","Sabahattin Ali","Yaşar Kemal","Elif Şafak"],"ans":0,"exp":"Orhan Pamuk became the first Turkish Nobel laureate in 2006.","hint":"He wrote \"My Name Is Red\" and \"Snow\"."},
  {"id":46,"tag":"culture_tr","tier":2,"q":"Which of these is NOT one of the three suspension bridges across the Istanbul Bosphorus?","opts":["Osmangazi Bridge","15 July Martyrs Bridge","Fatih Sultan Mehmet Bridge","Yavuz Sultan Selim Bridge"],"ans":0,"exp":"The Osmangazi Bridge crosses the Gulf of İzmit, not the Bosphorus Strait.","hint":"One of these crosses the Gulf of İzmit on the way to Bursa."},
  {"id":47,"tag":"culture_tr","tier":2,"q":"Which beloved Anatolian rock musician hosted \"7’den 77’ye\" and sang \"Dağlar Dağlar\"?","opts":["Barış Manço","Cem Karaca","Erkin Koray","Haluk Levent"],"ans":0,"exp":"Barış Manço was a cultural icon whose songs and TV program united generations.","hint":"Famous for his long hair, rings, and \"Adam Olacak Çocuk\"."},
  {"id":48,"tag":"culture_tr","tier":3,"q":"Mimar Sinan famously called which mosque in Edirne his \"masterpiece\" (ustalık eserim)?","opts":["Selimiye Mosque","Süleymaniye Mosque","Şehzade Mosque","Blue Mosque"],"ans":0,"exp":"Completed in 1575 in Edirne, the Selimiye Mosque is a UNESCO World Heritage Site.","hint":"Built for Sultan Selim II in Edirne."},
  {"id":49,"tag":"culture_world","tier":1,"q":"In Spain, people eat 12 of which fruit at midnight on New Year’s Eve for good luck?","opts":["Grapes","Olives","Cherries","Figs"],"ans":0,"exp":"Spaniards eat 12 lucky grapes—one for each chime of the clock at midnight.","hint":"Small, round fruits that grow in bunches."},
  {"id":50,"tag":"culture_world","tier":1,"q":"Which major city’s Harbour Bridge is among the very first in the world to celebrate New Year’s fireworks?","opts":["Sydney","London","New York","Rio de Janeiro"],"ans":0,"exp":"Because of its eastern time zone, Sydney, Australia welcomes the New Year hours before Europe.","hint":"Located right next to a famous white-sailed Opera House."},
  {"id":51,"tag":"culture_world","tier":1,"q":"Who wrote the dystopian classic novel \"1984\"?","opts":["George Orwell","William Shakespeare","Charles Dickens","J.K. Rowling"],"ans":0,"exp":"George Orwell published \"1984\" in 1949, introducing \"Big Brother\".","hint":"He also wrote \"Animal Farm\"."},
  {"id":52,"tag":"culture_world","tier":1,"q":"What is the capital city of Japan?","opts":["Tokyo","Kyoto","Osaka","Seoul"],"ans":0,"exp":"Tokyo has been Japan’s capital since 1868.","hint":"Famous for Shibuya Crossing."},
  {"id":53,"tag":"culture_world","tier":2,"q":"In Japan’s \"Joya no Kane\" New Year tradition, how many times are Buddhist temple bells rung?","opts":["108 times","12 times","50 times","365 times"],"ans":0,"exp":"Bells ring 108 times to symbolize cleansing the 108 earthly desires.","hint":"Just over one hundred."},
  {"id":54,"tag":"culture_world","tier":2,"q":"Who wrote the famous tragedies \"Hamlet\", \"Macbeth\", and \"Romeo and Juliet\"?","opts":["William Shakespeare","Victor Hugo","Leo Tolstoy","Jane Austen"],"ans":0,"exp":"English playwright William Shakespeare wrote all three plays.","hint":"Known as the Bard of Avon."},
  {"id":55,"tag":"culture_world","tier":2,"q":"In Türkiye and Greece, smashing which fruit on the doorstep at New Year symbolizes abundance?","opts":["Pomegranate","Watermelon","Lemon","Peach"],"ans":0,"exp":"Smashing a pomegranate (nar kırmak) spreads its many seeds to symbolize prosperity.","hint":"Filled with hundreds of ruby-red seeds."},
  {"id":56,"tag":"culture_world","tier":2,"q":"Which South American country is home to the ancient Incan citadel of Machu Picchu?","opts":["Peru","Brazil","Argentina","Chile"],"ans":0,"exp":"Machu Picchu sits high in the Andes Mountains of Peru.","hint":"Its capital is Lima."},
  {"id":57,"tag":"culture_world","tier":3,"q":"What is the capital city of Australia?","opts":["Canberra","Sydney","Melbourne","Brisbane"],"ans":0,"exp":"Canberra was chosen as Australia’s capital in 1908 as a compromise between Sydney and Melbourne.","hint":"Careful—it is NOT Sydney or Melbourne!"},
  {"id":58,"tag":"culture_world","tier":3,"q":"In which Italian city did the European Renaissance famously begin in the 14th century?","opts":["Florence","Venice","Milan","Naples"],"ans":0,"exp":"Florence (Firenze), backed by the Medici family, was the birthplace of the Renaissance.","hint":"Home to Michelangelo’s David."},
  {"id":59,"tag":"science_tech","tier":1,"q":"What is the chemical symbol for Gold on the periodic table?","opts":["Au","Ag","Gd","Go"],"ans":0,"exp":"\"Au\" comes from the Latin word for gold, \"aurum\".","hint":"Ag is silver; gold starts with A-u."},
  {"id":60,"tag":"science_tech","tier":1,"q":"Which process allows green plants to turn sunlight into chemical energy?","opts":["Photosynthesis","Evaporation","Respiration","Gravity"],"ans":0,"exp":"Photosynthesis converts light, water, and CO₂ into glucose and oxygen.","hint":"\"Photo\" means light, \"synthesis\" means putting together."},
  {"id":61,"tag":"science_tech","tier":2,"q":"Who was the first person to win two Nobel Prizes in two different sciences (Physics & Chemistry)?","opts":["Marie Curie","Albert Einstein","Isaac Newton","Nikola Tesla"],"ans":0,"exp":"Marie Curie won the Nobel Prize in Physics (1903) and Chemistry (1911).","hint":"She discovered polonium and radium."},
  {"id":62,"tag":"science_tech","tier":2,"q":"Which space telescope launched in 2021 captures deep infrared images of the early universe?","opts":["James Webb Space Telescope","Apollo 11","Voyager 2","Sputnik 1"],"ans":0,"exp":"The James Webb Space Telescope (JWST) observes distant galaxies in infrared light.","hint":"It has a famous golden hexagonal mirror."},
  {"id":63,"tag":"science_tech","tier":2,"q":"Which British mathematician is known as the father of theoretical computer science and AI?","opts":["Alan Turing","Charles Darwin","Alexander Fleming","Galileo Galilei"],"ans":0,"exp":"Alan Turing formalized computation and proposed the famous Turing Test.","hint":"Featured in the movie \"The Imitation Game\"."},
  {"id":64,"tag":"science_tech","tier":2,"q":"Which 17th-century Italian astronomer improved the telescope and discovered Jupiter’s four largest moons?","opts":["Galileo Galilei","Johannes Kepler","Archimedes","Louis Pasteur"],"ans":0,"exp":"Galileo Galilei observed Jupiter’s moons in 1610, transforming astronomy.","hint":"Queen mentions his name in \"Bohemian Rhapsody\"!"},
  {"id":65,"tag":"science_tech","tier":3,"q":"Which planet in our solar system rotates on its side at an extreme 98-degree tilt?","opts":["Uranus","Mars","Venus","Mercury"],"ans":0,"exp":"Uranus is an ice giant that effectively rolls around the Sun on its side.","hint":"The seventh planet from the Sun."},
  {"id":66,"tag":"science_tech","tier":3,"q":"What is the spiral-ladder shape of a DNA molecule called?","opts":["Double helix","Triple ring","Carbon prism","Ionic lattice"],"ans":0,"exp":"DNA consists of two complementary strands twisted into a double helix.","hint":"Two intertwined spirals."},
  {"id":67,"tag":"vocab_b2","tier":3,"q":"Joining a music club helped me meet ______ people who shared my interests.","opts":["like-minded","absent-minded","short-tempered","narrow-minded"],"ans":0,"exp":"Like-minded people share similar opinions or interests.","hint":"They are interested in the same things."},
  {"id":68,"tag":"vocab_b2","tier":3,"q":"He made a ______ remark about my outfit and really hurt my feelings.","opts":["tactless","thoughtful","complimentary","encouraging"],"ans":0,"exp":"Tactless means saying something without considering its effect on others.","hint":"He did not think before speaking."},
  {"id":69,"tag":"vocab_b2","tier":3,"q":"Even though the delay was frustrating, she remained ______ and waited for the next train.","opts":["composed","reckless","furious","panicked"],"ans":0,"exp":"Composed means calm and in control of your emotions.","hint":"She kept her cool."},
  {"id":70,"tag":"vocab_b2","tier":3,"q":"Nobody had predicted the sudden attention when the video went viral; it was an ______ consequence.","opts":["unforeseen","planned","predictable","expected"],"ans":0,"exp":"Unforeseen means not expected or predicted in advance.","hint":"She had not expected this consequence."},
  {"id":71,"tag":"idioms_phrasal","tier":1,"q":"We have no milk left. We've ______ it.","opts":["run out of","looked after","come across","put up with"],"ans":0,"exp":"Run out of means use all of something so none is left.","hint":"The milk is finished."},
  {"id":72,"tag":"idioms_phrasal","tier":1,"q":"I haven't seen Sara for months. Let's meet for coffee and ______.","opts":["catch up","give up","turn up","break up"],"ans":0,"exp":"Catch up means talk about what has happened since you last met.","hint":"Share your news."},
  {"id":73,"tag":"idioms_phrasal","tier":1,"q":"We had to ______ the picnic because of the heavy rain.","opts":["call off","bring up","carry on","join in"],"ans":0,"exp":"Call off means cancel an arranged event.","hint":"The picnic won't take place."},
  {"id":74,"tag":"idioms_phrasal","tier":1,"q":"The first joke helped ______ at our party, and soon everyone was talking.","opts":["break the ice","keep a secret","miss the boat","take a risk"],"ans":0,"exp":"Break the ice means help people relax in a new social situation.","hint":"It ends the uncomfortable silence."},
  {"id":75,"tag":"idioms_phrasal","tier":1,"q":"Ben was disappointed about losing, so we tried to ______ him.","opts":["cheer up","let down","show off","turn down"],"ans":0,"exp":"Cheer someone up means make them feel happier.","hint":"Help him feel better."},
  {"id":76,"tag":"idioms_phrasal","tier":1,"q":"I didn't understand the word, so I decided to ______ in a dictionary.","opts":["look it up","put it off","give it away","take it back"],"ans":0,"exp":"Look something up means search for information about it.","hint":"Use a dictionary."},
  {"id":77,"tag":"idioms_phrasal","tier":1,"q":"The concert tickets were expensive, but I decided to ______ and buy one.","opts":["take a chance","make a mistake","keep a secret","break a promise"],"ans":0,"exp":"Take a chance means try something even when there is some risk.","hint":"You decide to risk it."},
  {"id":78,"tag":"idioms_phrasal","tier":2,"q":"Our coach told us to ______ instead of letting one defeat ruin the season.","opts":["keep going","give in","back out","fall behind"],"ans":0,"exp":"Keep going means continue despite a difficulty.","hint":"Do not stop."},
  {"id":79,"tag":"idioms_phrasal","tier":2,"q":"I promised to help with the party, and I always ______.","opts":["keep my word","lose my temper","change the subject","miss my chance"],"ans":0,"exp":"Keep your word means do what you promised to do.","hint":"Think of being trustworthy."},
  {"id":80,"tag":"idioms_phrasal","tier":2,"q":"When I got the lead role in the play, I was ______ for the rest of the day.","opts":["on cloud nine","under the weather","out of touch","at a loss"],"ans":0,"exp":"On cloud nine means extremely happy.","hint":"You feel as if you are floating."},
  {"id":81,"tag":"idioms_phrasal","tier":2,"q":"The maths puzzle looked difficult, but it turned out to be ______.","opts":["a piece of cake","a long shot","a close call","a blessing in disguise"],"ans":0,"exp":"A piece of cake means very easy.","hint":"It required little effort."},
  {"id":82,"tag":"idioms_phrasal","tier":2,"q":"The offer was tempting, but I ______ because I already had other plans.","opts":["turned it down","took it up","passed it on","brought it up"],"ans":0,"exp":"Turn something down means refuse an offer or invitation.","hint":"You said no."},
  {"id":83,"tag":"idioms_phrasal","tier":2,"q":"We finally managed to ______ a solution that worked for everyone.","opts":["come up with","get away with","run out of","look down on"],"ans":0,"exp":"Come up with means think of an idea or solution.","hint":"You invented a plan."},
  {"id":84,"tag":"idioms_phrasal","tier":2,"q":"Mert and I disagree sometimes, but we generally ______ each other very well.","opts":["get along with","look up to","catch up with","fall out with"],"ans":0,"exp":"Get along with means have a friendly relationship.","hint":"You enjoy each other's company."},
  {"id":85,"tag":"idioms_phrasal","tier":3,"q":"I was about to give up on learning guitar, but I decided to ______ for another month.","opts":["stick with it","brush it off","turn it away","let it go"],"ans":0,"exp":"Stick with something means continue doing it despite difficulties.","hint":"Give it more time."},
  {"id":86,"tag":"idioms_phrasal","tier":3,"q":"When our teacher asked for volunteers, everyone ______ until Elif finally raised her hand.","opts":["kept quiet","lost track","made a fuss","took a break"],"ans":0,"exp":"Keep quiet means remain silent.","hint":"No one said anything."},
  {"id":87,"tag":"idioms_phrasal","tier":3,"q":"I accidentally told Leyla about the surprise party. I really ______!","opts":["let the cat out of the bag","hit the nail on the head","broke the ice","kept it under wraps"],"ans":0,"exp":"Let the cat out of the bag means reveal a secret accidentally.","hint":"You spoiled the surprise."},
  {"id":88,"tag":"idioms_phrasal","tier":3,"q":"I had so much fun with my cousins that I ______ time and missed the last bus.","opts":["lost track of","made room for","took care of","got rid of"],"ans":0,"exp":"Lose track of time means stop noticing how much time has passed.","hint":"You forgot to check the clock."},
  {"id":89,"tag":"idioms_phrasal","tier":3,"q":"We can finish the project faster if we ______ and divide the tasks fairly.","opts":["pull together","stand out","fall apart","back down"],"ans":0,"exp":"Pull together means work as a team towards a shared goal.","hint":"Cooperation is the key."},
  {"id":90,"tag":"idioms_phrasal","tier":3,"q":"I was nervous about the climbing wall at first, but once I ______, I couldn't wait to try it again.","opts":["got the hang of it","ran out of time","took it for granted","made up my mind"],"ans":0,"exp":"Get the hang of something means learn how to do it through practice.","hint":"It starts to feel easier."}
];

let usedQuestionIds = new Set();
function getFreshQuestion(filterFn = null) {
  let pool = filterFn ? Q_BANK.filter(filterFn) : Q_BANK;
  let avail = pool.filter(q => !usedQuestionIds.has(q.id));
  if (avail.length === 0) {
    pool.forEach(q => usedQuestionIds.delete(q.id));
    avail = pool;
  }
  const chosen = avail[Math.floor(Math.random() * avail.length)];
  usedQuestionIds.add(chosen.id);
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
  billQ = getFreshQuestion(q => q.tier === tier);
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
  {"term":"Relieved","clue":"Feeling less worried after finding your missing bag."},
  {"term":"Considerate","clue":"Someone who notices other people's needs and tries to help."},
  {"term":"Breathtaking","clue":"The mountain view was so impressive that everyone stopped to stare."},
  {"term":"Affordable","clue":"A price low enough for you to pay."},
  {"term":"Exhausted","clue":"Completely out of energy after a long day."},
  {"term":"Convenient","clue":"A delivery time that fits easily into your busy schedule."},
  {"term":"Awkward","clue":"An uncomfortable silence when no one knows what to say."},
  {"term":"Stubborn","clue":"Unwilling to change your mind even when given good reasons."},
  {"term":"Reservation","clue":"An arrangement to keep a table for you at a restaurant."},
  {"term":"Refund","clue":"Money returned to you after you take a faulty item back."},
  {"term":"Reliable","clue":"A person or object that you can depend on."},
  {"term":"Spontaneous","clue":"A decision made without planning in advance."},
  {"term":"Worthwhile","clue":"An activity that is worth the effort or time."},
  {"term":"Engaging","clue":"So interesting that it holds your attention."},
  {"term":"Distracting","clue":"Notifications that stop you from concentrating."},
  {"term":"Memorable","clue":"A trip that you know you will never forget."},
  {"term":"Vague","clue":"Directions that lack clear or specific details."},
  {"term":"Remote","clue":"A village far away from towns."},
  {"term":"Overwhelmed","clue":"Feeling unable to deal with too many demands at once."},
  {"term":"Thought-provoking","clue":"A film that makes you think deeply about an issue."},
  {"term":"Catch up","clue":"Meet an old friend and share each other's news."},
  {"term":"Run out of","clue":"Use your entire supply and have none left."},
  {"term":"Call off","clue":"Cancel a planned event."},
  {"term":"Cheer up","clue":"Become happier after feeling sad."},
  {"term":"Break the ice","clue":"Help strangers feel comfortable enough to start talking."},
  {"term":"On cloud nine","clue":"Extremely happy after receiving great news."},
  {"term":"Keep your word","clue":"Do what you promised to do."},
  {"term":"Turn down","clue":"Refuse an invitation or offer."},
  {"term":"Get the hang of","clue":"Learn how to do something through practice."},
  {"term":"Lose track of time","clue":"Become so absorbed in something that you forget the time."},
  {"term":"Göbeklitepe","clue":"Türkiye Culture: 11,000-year-old ancient temple site in Şanlıurfa"},
  {"term":"Aziz Sancar","clue":"Türkiye Culture: 2015 Nobel Prize winner in Chemistry for DNA repair"},
  {"term":"Cappadocia","clue":"Türkiye Culture: Famous region of fairy chimneys and hot-air balloons"},
  {"term":"Mount Ağrı","clue":"Türkiye Culture: The highest mountain peak in Türkiye (5,137 m)"},
  {"term":"Sertab Erener","clue":"Türkiye Culture: Won Eurovision 2003 with \"Everyway That I Can\""},
  {"term":"12 Grapes","clue":"New Year Tradition: Eaten at midnight in Spain for 12 lucky months"},
  {"term":"Pomegranate","clue":"New Year Tradition: Smashed on the doorstep in Türkiye for abundance"},
  {"term":"108 Bells","clue":"New Year Tradition: Rung in Japanese Buddhist temples on New Year’s Eve"},
  {"term":"Au (Gold)","clue":"Science: Chemical symbol for Gold on the periodic table"},
  {"term":"Marie Curie","clue":"Science: First person to win two Nobel Prizes in Physics & Chemistry"}
];

let bingoCount=0,bingoTeam=0,bingoBoards = [], currentBingoClue = null, bingoAllTeamsMode = false;
window.BingoGame={
  get teamNames(){return teams.map(t=>t.name)},
  get clue(){return currentBingoClue?.clue||null},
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

function initBingo() {
  if(window.LiveBuzzer?.active&&!window.LiveBuzzer.canResolve())return;
  bingoBoards = teams.map(() => ({
    cells: shuffle(BINGO_POOL).slice(0, 16).map(item => ({ term: item.term, stamped: false })),
    cinko1: false, cinko2: false, tombala: false
  }));
  bingoCount=0; $('draw').disabled=false;
  currentBingoClue = null;
  document.getElementById('tombala-ball').textContent = '❄️';
  document.getElementById('bingo-clue-tag').textContent = 'Ready to play Winter Tombala!';
  document.getElementById('bingo-clue-text').textContent = 'Click "Draw Next Clue" to roll a frosty Tombala ball.';
  document.getElementById('bingo-skip-btn').disabled = true;
  renderBingoBoards();
  window.LiveBuzzer?.onResolved();
}

function drawBingoClue() {
  if(currentBingoClue)return;
  if(window.LiveBuzzer?.active&&!window.LiveBuzzer.canDraw())return;
  const playable=new Set(bingoBoards.flatMap((board,i)=>
    (bingoAllTeamsMode||i===activeTeamIdx)?board.cells.filter(c=>!c.stamped).map(c=>c.term):[]));
  const pool=BINGO_POOL.filter(q=>playable.has(q.term));
  if(!pool.length)return showToast('Full card! Deal new cards to play again.');
  currentBingoClue=shuffle(pool)[0]; bingoTeam=activeTeamIdx;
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
  window.LiveBuzzer?.onResolved();
}

function renderBingoBoards() {
  const wrap = document.getElementById('bingo-boards');
  wrap.innerHTML = '';
  bingoBoards.forEach((b, tIdx) => {
    if (!teams[tIdx]) return;
    const box = document.createElement('div');
    box.className = 'bingo-card-box' + (!bingoAllTeamsMode && tIdx === activeTeamIdx ? ' active-board' : '');
    const badges = [b.cinko1 ? '🏅 1. Çinko' : '', b.cinko2 ? '🥈 2. Çinko' : '', b.tombala ? '🎆 TOMBALA!' : ''].filter(Boolean).join(' ');
    box.innerHTML = `
      <div class="bingo-card-head">
        <span>${teams[tIdx].token} ${escapeText(teams[tIdx].name)}</span>
        <span style="font-size:0.78rem; color:var(--emerald);">${badges || '0 Lines'}</span>
      </div>
      <div class="bingo-grid-4x4" id="bingo-grid-${tIdx}"></div>
    `;
    wrap.appendChild(box);
    const grid = box.querySelector(`#bingo-grid-${tIdx}`);
    b.cells.forEach((cell, cIdx) => {
      const btn = document.createElement('button');
      btn.className = 'bingo-cell' + (cell.stamped ? ' stamped' : '');
      btn.textContent = cell.term;
      btn.onclick = () => clickBingoCell(tIdx, cIdx);
      grid.appendChild(btn);
    });
  });
}

function clickBingoCell(tIdx, cIdx) {
  if (!currentBingoClue) { showToast('Click "Draw Next Clue" first!'); return; }
  if(window.LiveBuzzer?.active&&!window.LiveBuzzer.allowTile(tIdx))return;
  if (!bingoAllTeamsMode && tIdx !== activeTeamIdx) { showToast(`It is ${teams[activeTeamIdx].name}'s turn!`); return; }
  const cell = bingoBoards[tIdx].cells[cIdx];
  if (cell.stamped) return;
  if (cell.term === currentBingoClue.term) {
    cell.stamped = true;
    playSound('correct');
    teams[tIdx].score += 100;
    renderScoreboard();
    checkBingoLines(tIdx);
    $('draw').disabled=bingoBoards[tIdx].tombala;
    currentBingoClue = null;
    window.LiveBuzzer?.onResolved();
    document.getElementById('bingo-skip-btn').disabled = true;
    document.getElementById('bingo-clue-tag').textContent = `✅ Matched by ${teams[tIdx].name}! (+100 pts)`;
    if(bingoBoards[tIdx].tombala)$('bingo-clue-tag').textContent='Tombala! '+teams[tIdx].name+' won. Deal new cards to play again.';
    else if (!bingoAllTeamsMode) advanceTeamTurn();
    renderBingoBoards();
  } else {
    playSound('wrong');
    showToast(`❌ Not "${cell.term}"! Try again or reveal answer.`);
  }
}

function checkBingoLines(tIdx) {
  const b = bingoBoards[tIdx];
  const s = b.cells.map(c => c.stamped);
  let lines = 0;
  for (let r = 0; r < 4; r++) if (s[r*4] && s[r*4+1] && s[r*4+2] && s[r*4+3]) lines++;
  for (let c = 0; c < 4; c++) if (s[c] && s[c+4] && s[c+8] && s[c+12]) lines++;
  if (s[0] && s[5] && s[10] && s[15]) lines++;
  if (s[3] && s[6] && s[9] && s[12]) lines++;
  if (lines >= 1 && !b.cinko1) { b.cinko1 = true; teams[tIdx].score += 250; playSound('fanfare'); triggerFireworks(3); showToast(`🏅 1. ÇİNKO! ${teams[tIdx].name} +250 pts!`); }
  if (lines >= 2 && !b.cinko2) { b.cinko2 = true; teams[tIdx].score += 400; playSound('fanfare'); triggerFireworks(4); showToast(`🥈 2. ÇİNKO! ${teams[tIdx].name} +400 pts!`); }
  if (s.every(Boolean) && !b.tombala) { b.tombala = true; teams[tIdx].score += 1000; playSound('fanfare'); triggerFireworks(8); showToast(`🎆 TOMBALA!! ${teams[tIdx].name} WINS +1000 PTS!`); }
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
    openMonopolyQuestionModal(sp, getFreshQuestion(), 'buy', p);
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
  openMonopolyQuestionModal(sp,getFreshQuestion(x=>x.tier>=2),'upgrade',p,{onLanding});
}
function continueMonopolyUpgrade(onLanding) {
  if(onLanding)endMonopolyTurn();
  else {closeModal();renderMonopoly();}
}

function startMonopolyRescue(fromIdx, toIdx, fullRent, spId) {
  openMonopolyQuestionModal(MONO_SPACES[spId], getFreshQuestion(x => x.tier >= 2), 'rescue', monoPlayers[fromIdx], { toIdx, fullRent });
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
  { name: 'Everyday B2', tags: ['vocab_everyday', 'vocab_b2'] },
  { name: 'Idioms & Phrases', tags: ['idioms_phrasal'] },
  { name: 'Türkiye Culture', tags: ['culture_tr'] },
  { name: 'World & Science', tags: ['science_tech', 'culture_world'] },
  { name: 'New Year Trivia', tags: ['culture_world', 'culture_tr'] }
];
let jeoGrid = [], jeoUsed = new Set(), jeoDD = new Set(), jeoPenalty = false;

function toggleJeoPenalty() { jeoPenalty = !jeoPenalty; document.getElementById('jeo-pen-btn').textContent = jeoPenalty ? '⚖️ Wrong Penalty: ON' : '⚖️ Wrong Penalty: OFF'; }

function initJeopardy() {
  jeoUsed.clear(); jeoDD.clear();
  while (jeoDD.size < 2) jeoDD.add(`${Math.floor(Math.random()*5)}-${Math.floor(Math.random()*5)}`);
  const traditions=[40,49,50,53,55];
  jeoGrid=JEO_CATS.map((cat,col)=>{
    const candidates=Q_BANK.filter(q=>col===4?traditions.includes(q.id):cat.tags.includes(q.tag)&&!traditions.includes(q.id));
    const selection=shuffle(candidates).sort((a,b)=>Number(usedQuestionIds.has(a.id))-Number(usedQuestionIds.has(b.id)))
      .slice(0,5).sort((a,b)=>a.tier-b.tier);
    const qs=selection.map((q,r)=>({pts:(r+1)*100,q:getFreshQuestion(item=>item.id===q.id)}));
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
  const q=getFreshQuestion(w.label==='MYSTERY B2'?q=>q.tag==='vocab_b2':null);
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
  A: [["Relieved","No longer worried"],["Considerate","Thinks of others"],["Spontaneous","Done without planning"],["Worthwhile","Worth the effort"],["Breathtaking","Extremely impressive"],["Vague","Not clear or specific"],["Reliable","Can be depended on"],["Overwhelmed","Too much to handle"],["Awkward","Socially uncomfortable"],["Stubborn","Unwilling to change"],["Refund","Money returned"],["Memorable","Easy to remember"],["Composed","Calm and in control"],["Like-minded","Shares your interests"],["Catch up","Share recent news"],["Call off","Cancel an event"],["Turn down","Refuse an offer"],["On cloud nine","Extremely happy"],["Break the ice","Ease social tension"],["Pull together","Work as a team"]],
  B: [["Göbeklitepe","Şanlıurfa"],["Aziz Sancar","Nobel Chemistry"],["Cappadocia","Fairy Chimneys"],["Mount Ağrı","5,137 m Peak"],["Sertab Erener","Eurovision 2003"],["12 Grapes","Spain Midnight"],["108 Bells","Japan New Year"],["Marie Curie","2 Nobel Prizes"]]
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
  const pairs = shuffle(MEM_DECKS[memDeck]).slice(0, memPairsCount);
  memCards = [];
  pairs.forEach((p, id) => { memCards.push({ id, text: p[0], matched: false }); memCards.push({ id, text: p[1], matched: false }); });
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
  {"cat":"B2 Idiom","clue":"Make a fresh start and improve your habits.","words":["I","will","turn","over","a","new","leaf","in","2027."],"dist":["page","turning"]},
  {"cat":"Phrasal Verb","clue":"Invent an idea for the New Year celebration.","words":["She","came","up","with","a","brilliant","party","idea."],"dist":["went","into"]},
  {"cat":"B2 Collocation","clue":"Making an effort to continue a friendship.","words":["We","should","make","an","effort","to","stay","in","touch."],"dist":["do","on"]},
  {"cat":"Türkiye Culture","clue":"2015 Nobel Prize winner in Chemistry.","words":["Aziz","Sancar","won","the","Nobel","Prize","in","Chemistry."],"dist":["Physics","wins"]},
  {"cat":"New Year Tradition","clue":"Turkish family game on New Year’s Eve.","words":["Families","in","Türkiye","play","Tombala","on","New","Year’s","Eve."],"dist":["playing","at"]},
  {"cat":"B2 Vocabulary","clue":"A view that is extremely impressive or beautiful.","words":["The","view","from","our","hotel","was","absolutely","breathtaking."],"dist":["ordinary","at"]},
  {"cat":"B2 Idiom","clue":"Feeling extremely happy about winning the contest.","words":["I","was","on","cloud","nine","after","winning","the","contest."],"dist":["at","seven"]},
  {"cat":"B2 Vocabulary","clue":"The concert was worth the time and effort.","words":["The","concert","was","definitely","worth","the","long","journey."],"dist":["worthy","an"]},
  {"cat":"New Year Tradition","clue":"Spanish midnight countdown custom.","words":["People","in","Spain","eat","twelve","grapes","at","midnight."],"dist":["ten","olives"]},
  {"cat":"Phrasal Verb","clue":"Learning to do something through practice.","words":["I","finally","got","the","hang","of","playing","the","guitar."],"dist":["took","in"]}
];
let fSolved=false, fIdx = 0, fDone = 0, fRail = [], fBank = [], fChecked = false;

function initForge() { fIdx = 0; fDone = 0; document.getElementById('forge-done').textContent = '0'; loadForge(); }
function loadForge() {
  fSolved=false;
  $('forge-next-btn').textContent=fIdx===FORGE_DATA.length-1?'Finish →':'Next round →';
  document.querySelectorAll('.forge-panel .btn').forEach(b=>b.disabled=false);
  const r = FORGE_DATA[fIdx]; fChecked = false; fRail = [];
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
  const target = FORGE_DATA[fIdx].words, rail = document.getElementById('forge-rail'), bank = document.getElementById('forge-bank');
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
  const target = FORGE_DATA[fIdx].words; fChecked = true; renderForge();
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
  const target = FORGE_DATA[fIdx].words;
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
  if (fIdx < FORGE_DATA.length - 1) { fIdx++; advanceTeamTurn(); loadForge(); }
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
