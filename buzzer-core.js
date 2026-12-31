import { firebaseConfig } from './firebase-config.js';
const SDK = 'https://www.gstatic.com/firebasejs/13.5.1/';
const BASE = 'tombalaRoomsV1/';
let loading;
export const configured = () => !!(firebaseConfig?.apiKey && firebaseConfig?.appId && firebaseConfig?.projectId && firebaseConfig?.databaseURL);
export const roomCode = value => String(value || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
export const validCode = value => /^[A-Z2-9]{10}$/.test(value);
const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const randomCode = () => Array.from(crypto.getRandomValues(new Uint8Array(10)), n => alphabet[n % alphabet.length]).join('');
export const newRound = (phase = 'idle', clue = '', excluded = -1, tablet = false) => ({
  id: crypto.randomUUID(), phase, clue, excluded, winner: -1, ...(tablet?{pick:-1}:{})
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
  if (!round || round.id !== id || round.phase !== 'open' || round.winner !== -1 || round.excluded === slot) return;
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
    const base = code => d.ref(db,BASE+code);
    const child = (code,path) => d.child(base(code),path);
    const assertCode = code => {if (!validCode(code)) throw Error('Enter the 10-character room code.');};
    return {
      uid,
      watchConnection: callback => d.onValue(d.ref(db,'.info/connected'), s => callback(s.val() === true)),
      watchRoom: (code, callback, error) => d.onValue(base(code), s => callback(s.val()), error),
      async createRoom(names,cards) {
        if (names.length !== 2) throw Error('Live buzzer requires exactly two teams.');
        for (let attempts=0; attempts<3; attempts++) {
          const code = randomCode();
          const state = {host:uid,expiresAt:Date.now()+3*60*60*1000,names:{0:String(names[0]).slice(0,40),1:String(names[1]).slice(0,40)},round:newRound('idle','',-1,!!cards),...(cards?{cards}:{})};
          const transaction = await d.runTransaction(base(code), current => current ? undefined : state, {applyLocally:false});
          if (transaction.committed) return {code,state:transaction.snapshot.val()};
        }
        throw Error('Could not create a room. Try again.');
      },
      async join(code,slot) {
        assertCode(code);
        if(slot!==0 && slot!==1) throw Error('Choose Team A or B.');
        const s = await d.get(base(code)), state = s.val();
        if(!state || state.expiresAt <= Date.now()) throw Error('Room not found or expired. Ask the teacher for a new link.');
        if(state.host===uid) throw Error('This device is the host. Open the link on a different device.');
        if(state.players?.[1-slot]===uid) throw Error('This device already joined the other team.');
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
      setNames: (code,names) => d.set(child(code,'names'),{0:String(names[0]).slice(0,40),1:String(names[1]).slice(0,40)}),
      release: (code,slot) => d.remove(child(code,'players/'+slot)),
      close: code => d.remove(base(code))
    };
  })().catch(e => {loading=null;throw e});
  return loading;
}
