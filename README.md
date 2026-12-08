# Saltwake: Open Ocean

An original browser vehicle-action roguelike built on the supplied Three.js sailing simulator. Explore a textured, multi-ridge mainland and a wide archipelago of palm islands, with grass cover, marked asphalt roads, a harbor, coastal town, broadleaf forests, rocky shorelines, and Echo Relays. Walk, drive, sail, and fly; fight AI raiders, recover salvage, solve the relay sequence with your crew, and survive escalating waves. The on-foot captain uses a rigged, animated male or female model with selectable hair, skin tone, jacket color, and accessories. The chase camera can tilt vertically with pointer drag. The tank model uses a skeleton-aware clone so its articulated tracks and turret stay intact. Terrain uses sourced diffuse and normal maps while vertex colors preserve grass, sand, and rock biomes; broadleaf trees use textured bark and opacity-mapped leaves. Bundled licensed models are used for vehicles, town buildings, houses, trees, palms, and enemy sailboats, with procedural buildings and trees as loading fallbacks. Downloaded Krew.io assets are not used.

## 3D asset credits and licenses

- **Caravel Ship** by Ginny Sutton, via [Sketchfab](https://sketchfab.com/3d-models/caravel-ship-c9819a0e8a57429f888b74978219fb7a), licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
- **Sports Car**, **Tank**, **House**, **Trees** (legacy bundled model), **Palm Tree**, and **Sail Boat** by [Quaternius](https://poly.pizza/u/Quaternius), via [Poly Pizza](https://poly.pizza/), each released under [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/). The original model pages are linked here: [Sports Car](https://poly.pizza/m/1mkmFkAz5v), [Tank](https://poly.pizza/m/FA5daiyZQq), [House](https://poly.pizza/m/roqiHdrpgc), [Trees](https://poly.pizza/m/etFGNvsiFv), [Palm Tree](https://poly.pizza/m/A6cKJYFsIb), [Sail Boat](https://poly.pizza/m/BgSZXwmm7k).
- **Tree Small 02** by [Poly Haven](https://polyhaven.com/a/tree_small_02), released under [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/). Its bundled runtime model is simplified for instancing; the original bark, branch, and leaf textures are retained, and the matching leaf opacity map is included separately.
- **Grass Ground** diffuse and normal textures by [Poly Haven](https://polyhaven.com/a/grass_ground), released under [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/).
- **Airplane** by Poly by Google, via [Poly Pizza](https://poly.pizza/m/8ciDd9k8wha), licensed under [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/).
- **Rigged captain characters and animations** by Kayquer, from [scitizia-pessoas-64](https://github.com/kayquer/scitizia-pessoas-64), released under [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/).
- **Small city buildings and garage** by Kenney, from [Starter Kit: City Builder](https://github.com/KenneyNL/Starter-Kit-City-Builder), released under [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/).

## Publish on GitHub Pages

In the [ShipWreck repository](https://github.com/DigitalRage1/ShipWreck), open **Settings > Pages** and select **Deploy from a branch**, branch `main`, folder `/ (root)`. GitHub Pages will deploy the site and update it whenever `main` changes. The game will appear at `https://digitalrage1.github.io/ShipWreck/`. No local-host URL or custom room server is required. The Three.js/UI libraries still load from CDNs, so players need internet access.

## Direct peer-to-peer multiplayer

GitHub Pages is static hosting, so it cannot run a multiplayer server. Saltwake instead exchanges WebRTC invite/answer codes manually:

1. Everyone opens the same GitHub Pages URL.
2. The host optionally enters a room password and clicks **Create invite**. They copy the generated code and send it directly to one guest.
3. The guest enters the same password, pastes the invite, and clicks **Join invite**. They send the generated answer code back to the host.
4. The host pastes that answer and clicks **Apply guest answer**. Repeat with a new invite for each guest.

The password is not embedded in either code; it is checked over WebRTC's encrypted data channel. Position, vehicle, appearance, health, and chat are shared between the host and guests, with the host forwarding updates. Crew members appear as distinct moving avatars and can greet, spar, and activate Echo Relays together. There is no matchmaking or built-in relay. Several public STUN services help discover direct routes, but restrictive NATs or firewalls can still block a direct connection. If that happens, both players can enter credentials for a TURN service they trust under **Advanced: optional TURN relay**. TURN relays encrypted WebRTC traffic and is opt-in; GitHub Pages does not provide TURN. Invite codes are temporary and work only while the host page remains open.

Raider waves, enemy health, salvage, and upgrades still run locally on each player's game; multiplayer is peer-to-peer presence and interaction, not a fully authoritative co-op campaign. Sparring hits and Echo Relay sequence progress are shared crew interactions.

## Controls and run loop

- Open **Controls > Captain appearance** to customize your avatar. Changes are saved in that browser and shared with connected peers. Open **Keyboard bindings** to change movement, vehicle, combat, and camera keys; **Restore defaults** resets them. Arrow keys remain alternate movement controls.
- On foot, **W / A / S / D** move, **Shift** sprints, **Space** jumps, and **E** enters or leaves the nearby vehicle. The **1–4** shortcuts and Garage buttons enter a matching vehicle only when you are close to it.
- In a boat, **W / S** trim sails and **A / D** steer. In a car, **W / S** drive and **A / D** steer; **Shift** drifts, while **Q / Z** shift through gears 1–4. In a tank, **W / S** drive, **A / D** steer, **Q / E** aim the turret, **R / F** raise or lower the gun, **Space** fires, and **X** exits. In a plane, **W / S** pitches nose-down/up, **A / D** banks, **Q / E** controls rudder, **Shift / Ctrl** adjusts throttle, **Space** fires, and **X** exits. All bindings are editable in **Controls**.
- **E** activates nearby Echo Relays or greets a nearby crewmate; solve the Tide → Gale → Ember sequence for a gold reward. **F** fires from boats/cars or spars with a nearby crew member; **Space** fires tank/plane weapons; **R** repairs outside tanks, where it raises the gun; **U** upgrades weapons. Recover floating salvage, clear waves for a bonus, and face a boss every fifth wave.
- **C** cycle cameras, **G** walk the boat deck, **H** hide/show the HUD. Drag vertically in chase mode to tilt the camera up or down.
- Choose Low, Medium, High, or Ultra graphics in the Realism bar. Low starts selected for Chromebook-friendly play, and grass density scales up with the preset.
- Use **FPS: Unlocked** in the Realism bar to render as fast as the browser and hardware allow; switch to **FPS: 60 cap** to limit rendering and simulation updates. The counter shows the uncapped loop rate, frames drawn, and frames skipped by the cap. A display can only present frames up to its own refresh rate.
- Open **Deck radio • MP3 player** for the bundled soundtrack in `assets/music/`. Use **Loop** to repeat the current track or **Shuffle** to randomize track advancement. Selecting files from your device appends them to the playlist; those local selections stay in your browser and are never uploaded or shared.
