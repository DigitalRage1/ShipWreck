# Saltwake: Open Ocean

An original browser vehicle-action roguelike built on the supplied Three.js sailing simulator. Sail the Caravel, explore the coastal city in a car or tank, fly over the island, fight AI raiders, recover salvage, and survive escalating waves. The terrain and roads are procedural, with bundled models for vehicles, houses, trees, and sailboats. Downloaded Krew.io assets are not used.

## 3D asset credits and licenses

- **Caravel Ship** by Ginny Sutton, via [Sketchfab](https://sketchfab.com/3d-models/caravel-ship-c9819a0e8a57429f888b74978219fb7a), licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
- **Sports Car**, **Tank**, **House**, **Trees**, **Palm Tree**, and **Sail Boat** by [Quaternius](https://poly.pizza/u/Quaternius), via [Poly Pizza](https://poly.pizza/), each released under [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/). The original model pages are linked here: [Sports Car](https://poly.pizza/m/1mkmFkAz5v), [Tank](https://poly.pizza/m/FA5daiyZQq), [House](https://poly.pizza/m/roqiHdrpgc), [Trees](https://poly.pizza/m/etFGNvsiFv), [Palm Tree](https://poly.pizza/m/A6cKJYFsIb), [Sail Boat](https://poly.pizza/m/BgSZXwmm7k).
- **Airplane** by Poly by Google, via [Poly Pizza](https://poly.pizza/m/8ciDd9k8wha), licensed under [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/).

## Publish on GitHub Pages

In the [ShipWreck repository](https://github.com/DigitalRage1/ShipWreck), open **Settings → Pages** and select **Deploy from a branch**, branch `main`, folder `/ (root)`. GitHub Pages will deploy the site and update it whenever `main` changes. The game will appear at `https://digitalrage1.github.io/ShipWreck/`. No local host URL or custom room server is required. The Three.js/UI libraries still load from CDNs, so players need internet access.

## Direct peer-to-peer multiplayer

GitHub Pages is static hosting, so it cannot run a multiplayer server. Saltwake instead exchanges WebRTC invite/answer codes manually:

1. Everyone opens the same GitHub Pages URL.
2. The host optionally enters a room password and clicks **Create invite**. They copy the generated code and send it directly to one guest.
3. The guest enters the same password, pastes the invite, and clicks **Join invite**. They send the generated answer code back to the host.
4. The host pastes that answer and clicks **Apply guest answer**. Repeat with a new invite for each guest.

The password is not embedded in either code; it is checked over WebRTC's encrypted data channel. Player movement, selected vehicle, and chat are sent directly between the host and guests, with the host forwarding updates to other guests. There is no matchmaking or game-data relay. A public STUN service is used only to discover possible network routes; it does not carry game data. Because there is no TURN relay, some restrictive networks may prevent a direct connection. Invite codes are temporary and work only while the host page remains open.

Combat, enemy waves, salvage, and upgrades currently run locally on each player's game; the multiplayer link shares player movement and chat rather than a synchronized co-op campaign.

## Controls and run loop

- **W / S** move or trim sails; **A / D** steer. Choose boat, car, tank, or plane with **1–4** or the Garage buttons. Cars and tanks drive on the island; **Space / Shift** changes plane altitude.
- **F** fire; **R** spend 25 gold to repair; **U** upgrade weapons. Recover floating salvage, clear waves for a bonus, and face a boss every fifth wave.
- **C** cycle cameras, **G** walk the boat deck, **H** hide/show the HUD.
- Choose Low, Medium, High, or Ultra graphics in the Realism bar. Low starts selected for Chromebook-friendly play.
