# Activate Live iPad Buzzer (Tombala)
The original single-computer game works without Firebase. The optional live room requires a Firebase project.

## Firebase Console (one-time setup)
1. Open https://console.firebase.google.com/ and choose the Firebase project. Use a dedicated project if possible.
2. Under **Build → Authentication → Sign-in method**, enable **Anonymous**. The students will not need accounts.
3. Under **Build → Realtime Database**, create a Realtime Database in a suitable region, with locked-down rules. Copy the **Database URL**, not a Firestore URL.
4. Open **Project settings → General → Your apps**. Register a web app if necessary. Select **Config** and copy the public web app configuration into `firebase-config.js`, including `databaseURL`. Use `export const firebaseConfig = { ... };`. Never include a service-account key, private key, or Admin SDK credentials.
5. In **Realtime Database → Rules**, publish the contents of `firebase.database.rules.json` if this is a new dedicated database. If the Firebase project already has an application, **merge only the `tombalaRoomsV1` subtree** into its existing rules; do not replace unrelated rules. **Important:** Realtime Database read/write rules cascade. A permissive ancestor rule (such as root `.read: true` or `.write: true`, or a root wildcard granting all users access) cannot be tightened by a child rule. If the existing database has such rules, do not use it for live rooms. Use a dedicated database instance or Firebase project, or have its rules safely redesigned first. The included rules permit anonymous room participants to atomically claim an open round once; only the creator can control the round and release a device. Rooms are private by unguessable invite code, not discoverable by listing the database.
6. If the Firebase project requires authorised domains, add the actual site's domain in Authentication → Settings. Deploy the updated GitHub repo to the existing host. No build step or Firebase Hosting migration is required.

## Play
- Set exactly two teams. Open **Tombala → Live iPad Buzzer → Create live room**.
- Scan Team A's QR with its iPad and Team B's QR with the other. If QR creation is blocked, copy the separate links or open `buzzer.html` on each iPad, enter the 10-character code and choose the assigned team.
- Wait until both have joined. **Draw Next Clue** arms the buzzers and mirrors the clue on the tablets. The first accepted database transaction is the winner; only that team's correct tile can be stamped.
- When the teacher receives the winning Firebase lock, a **6-second** answer clock starts; the winning iPad also shows a countdown. The teacher's clock is authoritative. Stamp the tile before time expires. If their answer is wrong, tap **Wrong answer — other team**. After the first team's timeout, the other team is automatically offered a buzz; if they also time out, the answer is revealed. No database rule change is needed.
- Close the room when finished. Use **Release this device** between clues if a tablet needs replacing. Refreshing a participant page preserves its anonymous identity on the same browser; do not use a different browser mid-game unless the teacher releases that seat.
- For a real-world fairness check, connect both iPads to the same Wi-Fi. The first signal **received by Firebase** wins, not necessarily the exact first finger touch. Differences in network latency can affect very close ties.
- Rooms expire after three hours. The host's **End live room** removes the room; if offline, removal is best-effort and the expiry still prevents further access. Expired abandoned rooms can be deleted in the Firebase console periodically. Normal Tombala can be used without creating a live room.

## Tests
The client is a static website using Firebase modular CDN libraries. Verify configuration, database rules and authorised domains with a real test room on all three devices before using it in class. The rules are designed to prevent a participant from changing round controls or claiming the other team's seat; a dedicated Firebase project is recommended for simple management.
