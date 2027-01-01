# Activate Live iPad Buzzer (Tombala)

Regular Tombala (2–4 players or teams on one computer) does not need Firebase.
For live devices, use your Firebase project with Anonymous Authentication and Realtime Database enabled.

## Enable 3 or 4 live players

The existing 2-player room uses `tombalaRoomsV1` exactly as before. The new 3/4-player rooms use `tombalaRoomsV2`, with a separate 11-character room code and new rules. Adding these rules does not change the existing two-player permission model.

1. Open [Firebase Console](https://console.firebase.google.com/), select your existing project, then open **Realtime Database → Rules**.
2. Back up the current rules (copy them into a local text file).
3. If the currently published rules still consist only of `users`, `publicPosts`, `tombalaRoomsV1` and default-deny root read/write rules, use [firebase.multiplayer.merged.rules.json](./firebase.multiplayer.merged.rules.json). This full copy preserves those original paths and adds `tombalaRoomsV2`. Check it against your current rules before replacing.
4. If other applications or paths have been added, preserve them. Instead copy only the `"tombalaRoomsV2": {...}` property from [firebase.multiplayer.rules.json](./firebase.multiplayer.rules.json) into the top-level `"rules"` object of your existing rules, with correct commas. Keep `tombalaRoomsV1` and all other rules unchanged.
5. Click **Publish**. Never open the whole database to public reads/writes. You do not need a new Firebase account, web app, or API key.
6. Refresh the game hub and devices. Choose **3** or **4** in the **Players / teams** selector, open **Live iPad Buzzer**, and create a new room. Scan each player's separate QR code or open the link on that player's device.

Two-player live rooms remain compatible with the older V1 rules. If V2 rules are not yet published, the host displays a setup message when a 3/4-player live room cannot be created; local 3/4-player Tombala still works.

## New dedicated Firebase project (one-time setup)

1. Open Firebase Console and choose a project. A dedicated project/database is recommended.
2. Under **Authentication → Sign-in method**, enable **Anonymous**.
3. Under **Realtime Database**, create a database with default-deny rules.
4. Copy the public web app configuration from **Project settings → General → Your apps** into `firebase-config.js`, including `databaseURL` (the Realtime Database URL, not Firestore). Use `export const firebaseConfig = { ... };`. Never include service-account keys or private keys.
5. For a fresh dedicated database, publish [firebase.database.rules.json](./firebase.database.rules.json). For a shared database, merge only the Tombala subtrees. Firebase read/write permissions cascade: a permissive ancestor cannot be tightened by a more specific child rule. Keep root permissions restricted.
6. If required, add the site's actual domain to Authentication → Settings → authorised domains.

## Play

- Choose the number of players (2, 3 or 4) and the vocabulary level (B1, B1+, B2 or Mixed). A new card is dealt to each player or team. The global hub's team count changes as well.
- For a live room, open the buzzer panel and create a room. Each player uses a different physical device/browser identity, with a unique card and buzzer. Scan or copy the corresponding invitation. Manual entry accepts a 10-character two-player room code or 11-character multiplayer room code beginning with M.
- Wait until all selected players have joined. Draw a clue. The first transaction received by Firebase locks the round to one player. The teacher's PC is authoritative and starts a six-second timer.
- The winning player taps a matching tile. Correct answers stamp the player's card and score points. Incorrect answers or timeouts reopen the buzzers to the remaining players, with every player allowed at most one attempt per clue. When everyone has failed, the answer is revealed. The teacher can pass the chance manually or reveal the answer.
- The live room keeps its player count fixed. End the room before choosing a different number of players. Changes to the vocabulary level between clues deal new cards to all connected devices.
- Use **Release this device** between clues if you need to replace a device. A seat is bound to one anonymous Firebase identity. Rejoining from the same browser retains that identity.
- The first signal **received by Firebase** wins; different network latency can affect very close races. Connect all devices to the same reliable Wi-Fi when practical.
- End the room when finished. Rooms expire after three hours. Expired abandoned rooms can be cleaned up in the Firebase console.

## Security and tests

V2 permissions are restricted to authenticated devices holding the unpredictable invite code. The room host alone creates, publishes or deletes cards, resets rounds, or releases seats. Participants can claim only an eligible, empty or already-owned seat, lock an open round once, and submit one tile for the same locked round. Participant writes cannot change exclusions, names, cards, the host, or expiry. None can list all rooms under the default-deny configuration.

Use the Firebase Rules playground/emulator and a real 3/4-device test room once you publish your rules. Local simulation tests exercise all player counts, multi-chance answers and timeouts, card syncing and the legacy two-player path.
