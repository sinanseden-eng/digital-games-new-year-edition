import { firebaseConfig } from './firebase-config.js';
const SDK = 'https://www.gstatic.com/firebasejs/13.5.1/';
const BASE = 'tombalaRoomsV1/', MULTI_BASE = 'tombalaRoomsV2/';
let loading;
export const configured = () => !!(firebaseConfig?.apiKey && firebaseConfig?.appId && firebaseConfig?.projectId && firebaseConfig?.databaseURL);
export const roomCode = value => String(value || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
export const multiCode = value => /^M[A-Z2-9]{10}$/.test(value);
export const validCode = value => /^[A-Z2-9]{10}$/.test(value) || multiCode(value);
export const validSlot = slot => Number.isInteger(slot) && slot>=0 && slot<4;
export const isExcluded = (round,slot) => round?.excludedMask!==undefined
  ? (round.excludedMask & (1<<slot))!==0 : round?.excluded===slot;
const namesObject=names=>Object.fromEntries(names.map((name,i)=>[i,String(name||'Team '+(i+1)).slice(0,40)]));
const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const randomCode = multi => (multi?'M':'')+Array.from(crypto.getRandomValues(new Uint8Array(10)), n => alphabet[n % alphabet.length]).join('');
export const newRound = (phase = 'idle', clue = '', excluded = -1, tablet = false, multi = false) => ({
  id: crypto.randomUUID(), phase, clue, ...(multi?{excludedMask:excluded===-1?0:excluded}:{excluded}),
  winner: -1, ...(tablet||multi?{pick:-1}:{})
});
// The teacher's observed Firebase lock is the authoritative answer deadline.
export const ANSWER_SECONDS = 6;
export function createAnswerClock(now = () => performance.now()) {
  let id = null, deadline = 0;
  return {
    sync(round) {
      const next = round?.phase === 'locked' ? round.id : null;
      if (next !== id) { id = next; deadline = id ? now() + ANSWER_SECONDS * 1000 : 0; }
    },
    get id() { return id; },
    get milliseconds() { return id ? Math.max(0, deadline - now()) : 0; },
    get seconds() { return Math.ceil(this.milliseconds / 1000); }
  };
}
export function buzzUpdate(round, id, slot) {
  if (!round || !validSlot(slot) || round.id !== id || round.phase !== 'open' || round.winner !== -1 || isExcluded(round,slot)) return;
  return {...round, phase: 'locked', winner: slot};
}
// A winning tablet can submit exactly one tile, only for the same locked round.
export function pickUpdate(round,id,slot,index) {
  if(!round||round.id!==id||round.phase!=='locked'||round.winner!==slot||round.pick!==-1||
     !Number.isInteger(index)||index<0||index>=15)return;
  return {...round,pick:index};
}
export function connect() {
  if (!configured()) return Promise.reject(new Error('Firebase setup required. Add the web app configuration to firebase-config.js.'));
  if (!loading) loading = (async () => {
    const [a,u,d] = await Promise.all([import(SDK+'firebase-app.js'),import(SDK+'firebase-auth.js'),import(SDK+'firebase-database.js')]);
    const app = a.getApps().find(x => x.name === 'tombala-live') || a.initializeApp(firebaseConfig,'tombala-live');
    const auth = u.getAuth(app);
    await auth.authStateReady();
    if (!auth.currentUser) await u.signInAnonymously(auth);
    const uid = auth.currentUser.uid, db = d.getDatabase(app);
    const base = code => d.ref(db,(multiCode(code)?MULTI_BASE:BASE)+code);
    const child = (code,path) => d.child(base(code),path);
    const assertCode = code => {if (!validCode(code)) throw Error('Enter the 10- or 11-character room code.');};
    return {
      uid,
      watchConnection: callback => d.onValue(d.ref(db,'.info/connected'), s => callback(s.val() === true)),
      watchRoom: (code, callback, error) => d.onValue(base(code), s => callback(s.val()), error),
      async createRoom(names,cards) {
        if (![2,3,4].includes(names.length)) throw Error('Choose 2, 3 or 4 players.');
        const multi=names.length>2;
        if(multi&&!cards)throw Error('Three or four players require the multiplayer tablet-card rules.');
        for (let attempts=0; attempts<3; attempts++) {
          const code = randomCode(multi);
          const state = {host:uid,expiresAt:Date.now()+3*60*60*1000,names:namesObject(names),
            ...(multi?{count:names.length}:{}),round:newRound('idle','',-1,!!cards,multi),...(cards?{cards}:{})};
          const transaction = await d.runTransaction(base(code), current => current ? undefined : state, {applyLocally:false});
          if (transaction.committed) return {code,state:transaction.snapshot.val()};
        }
        throw Error('Could not create a room. Try again.');
      },
      async join(code,slot) {
        assertCode(code);
        if(!validSlot(slot)) throw Error('Choose your assigned team.');
        const s = await d.get(base(code)), state = s.val();
        if(!state || state.expiresAt <= Date.now()) throw Error('Room not found or expired. Ask the teacher for a new link.');
        const count=multiCode(code)?state.count:2;
        if(![2,3,4].includes(count)||slot>=count)throw Error('This player is not part of the room. Choose the assigned player.');
        if(state.host===uid) throw Error('This device is the host. Open the link on a different device.');
        if(Object.entries(state.players||{}).some(([i,player])=>Number(i)!==slot&&player===uid)) throw Error('This device already joined another player.');
        if(state.players?.[slot] && state.players[slot]!==uid) throw Error('That team already has a device. Ask the teacher to release it.');
        const result=await d.runTransaction(child(code,'players/'+slot),current => !current || current===uid ? uid : undefined,{applyLocally:false});
        if(!result.committed) throw Error('That team already has a device.');
        return (await d.get(base(code))).val();
      },
      async buzz(code,slot,roundId) {
        assertCode(code);
        return d.runTransaction(child(code,'round'),state => buzzUpdate(state,roundId,slot),{applyLocally:false});
      },
      async pick(code,slot,roundId,index) {
        assertCode(code);
        return d.runTransaction(child(code,'round'),state=>pickUpdate(state,roundId,slot,index),{applyLocally:false});
      },
      setRound: (code,round,cards) => cards ? d.update(base(code),{round,cards}) : d.set(child(code,'round'),round),
      setNames: (code,names) => d.set(child(code,'names'),namesObject(names)),
      release: (code,slot) => d.remove(child(code,'players/'+slot)),
      close: code => d.remove(base(code))
    };
  })().catch(e => {loading=null;throw e});
  return loading;
}
