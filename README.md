# Riftbound Brawlers

An original, fully playable 2D platform fighter for desktop and mobile browsers, built with a custom zero-dependency JavaScript + Canvas engine. All characters, weapons, arenas, art, audio and branding are original — no third-party or copyrighted assets.

## Quick start

```bash
npm install        # no dependencies — instant
npm run dev        # play: http://localhost:8080
```

Other commands:

```bash
npm start          # online multiplayer matchmaking + relay server (ws://localhost:8787)
npm test           # run the 38-test suite (game logic, physics, combat, netcode)
PORT=9000 npm run dev   # serve the game on a custom port
```

Requires Node.js 18+. Open the game URL in any modern browser; on phones, add it to the home screen for fullscreen landscape play.

## Game modes

- **1v1, 2v2, Free-for-All** — local versus with shared-keyboard controls or versus AI
- **Training** — infinite-time sandbox with a stationary, respawnable dummy
- **Tournament** — 4 or 8 fighter single-elimination bracket
- **Online** — room-code matchmaking with a host-authoritative snapshot/relay architecture
- **AI opponents** — five difficulty levels (Easy / Medium / Hard / Insane / Dummy) with distinct reaction time, aggression, dodge IQ and recovery skill

## Combat system

- **Damage % + knockback** — damage accumulates per hit; knockback scales with damage, attacker strength and victim weight, launching fighters toward the KO blast zones
- **Light combos** — every weapon has a 3-hit ground chain with a timing window to queue the next swing, plus air attacks in every direction
- **Signatures** — two unique signature attacks (side + down) per weapon, per character stats
- **Dodge** — spot/air dodge with invulnerability frames and cooldown
- **Movement** — double jump, fast-fall, drop-through soft platforms, and a directional recovery move when out of jumps
- **Weapons** — sword, dual blades, spear, hammer, axe, bow, scythe, gauntlets, cannon, katars; each with unique reach, combos, projectiles and effects. Weapons spawn on stage, can be thrown as projectiles, and picked up while unarmed
- **Game feel** — hit-stop freeze frames, screen shake, particles, slash trails, wall bounces, edge-warning indicators and KO blasts

## Controls (default, keyboard)

| Action | P1 | P2 |
|---|---|---|
| Move | A / D | ← / → |
| Jump / double jump / recover | W | ↑ |
| Fast fall / drop through / down sigs | S | ↓ |
| Light attack / pickup / chain | J | , (comma) |
| Signature | K | . (period) |
| Dodge | L | / (slash) |
| Throw weapon | I | M |

Full keybinds are configurable in **Settings**. Gamepads are supported. On touch devices a virtual joystick plus attack/jump/dodge/sig/throw buttons appear automatically, with a drag-to-reposition layout editor persisted to local storage.

## Architecture

```
index.html            entry shell
server/index.js       zero-dependency WebSocket matchmaking + relay (RFC 6455)
tools/dev-server.js   zero-dependency static file server
src/
  engine/             loop (fixed 60 Hz timestep), input, camera, particles,
                      WebAudio synth (all SFX + music generated procedurally), math, RNG, events
  game/
    constants.js      tuning: physics, combat, input maps
    data/             12 fighters, 10 weapons (~80 moves), 8 arenas — pure data + validators
    physics.js        AABB solids, one-way platforms, gravity, blast zones
    fighter.js        per-fighter state machine: attacks, chains, dodges, hurt, KO
    match.js          mode orchestration, stocks/timer, projectiles, items, pickups, elimination
    ai.js             difficulty-tiered AI controller
    effects.js        match-event → particles/audio/shake router
    net.js            client netcode (NetClient / NetSession)
  render/             procedural skeletal poses, weapon art, fighter/stage rendering, HUD
  ui/                 canvas widget toolkit, touch controls, full screen flow
tests/                38 tests: data integrity, physics, combat, match flow, netcode
```

Design notes:

- **Fixed timestep** — simulation always advances in exact 1/60 s steps with an accumulator, so gameplay is deterministic across devices (a requirement for the snapshot-based netcode)
- **Data-driven combat** — every move is a plain object (startup / active / recovery, damage, knockback angle + scaling, hitbox, pose, effects), so weapons and signatures are defined declaratively
- **Procedural everything** — fighters are drawn with forward-kinematics skeletons blended between pose keyframes; all audio is synthesized at runtime with WebAudio; backgrounds are seeded per-stage. No image or sound files, instant load
- **Online netcode** — the server is a pure Node relay: guests stream inputs to the host, the host streams authoritative snapshots back; the WebSocket implementation is written from scratch (no npm packages anywhere)

## Testing

```bash
npm test
```

Covers: weapon/character/stage data validation, platform collision and blast zones, hit application (damage, knockback, hitstun, hitstop), team no-friendly-fire, attack chains, dodge, weapon throw/pickup round trip, KO + respawn + stock loss, elimination and time-limit results, AI-vs-AI headless simulation on every stage, and the full online flow (create/join/lobby/pick/input relay/snapshot relay) against a real server instance.

## License

MIT.
