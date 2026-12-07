# Saltwake: Open Ocean

An original browser vehicle-action roguelike built on the supplied Three.js sailing simulator. Explore an irregular, multi-ridge island with roads, a harbor, a coastal town, forests, rocky shorelines, and scattered islets. Walk around the island, enter and leave parked boats, cars, tanks, and planes, fight AI raiders, recover salvage, and survive escalating waves. Terrain and town details are procedural; the bundled licensed models are used for vehicles, houses, trees, palms, and enemy sailboats. Downloaded Krew.io assets are not used.

## 3D asset credits and licenses

- **Caravel Ship** by Ginny Sutton, via [Sketchfab](https://sketchfab.com/3d-models/caravel-ship-c9819a0e8a57429f888b74978219fb7a), licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
- **Sports Car**, **Tank**, **House**, **Trees**, **Palm Tree**, and **Sail Boat** by [Quaternius](https://poly.pizza/u/Quaternius), via [Poly Pizza](https://poly.pizza/), each released under [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/). The original model pages are linked here: [Sports Car](https://poly.pizza/m/1mkmFkAz5v), [Tank](https://poly.pizza/m/FA5daiyZQq), [House](https://poly.pizza/m/roqiHdrpgc), [Trees](https://poly.pizza/m/etFGNvsiFv), [Palm Tree](https://poly.pizza/m/A6cKJYFsIb), [Sail Boat](https://poly.pizza/m/BgSZXwmm7k).
- **Airplane** by Poly by Google, via [Poly Pizza](https://poly.pizza/m/8ciDd9k8wha), licensed under [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/).

## Publish on GitHub Pages

In the [ShipWreck repository](https://github.com/DigitalRage1/ShipWreck), open **Settings > Pages** and select **Deploy from a branch**, branch `main`, folder `/ (root)`. GitHub Pages will deploy the site and update it whenever `main` changes. The game will appear at `https://digitalrage1.github.io/ShipWreck/`. No local-host URL or custom room server is required. The Three.js/UI libraries still load from CDNs, so players need internet access.

## Direct peer-to-peer multiplayer

GitHub Pages is static hosting, so it cannot run a multiplayer server. Saltwake instead exchanges WebRTC invite/answer codes manually:

1. Everyone opens the same GitHub Pages URL.
2. The host optionally enters a room password and clicks **Create invite**. They copy the generated code and send it directly to one guest.
3. The guest enters the same password, pastes the invite, and clicks **Join invite**. They send the generated answer code back to the host.
4. The host pastes that answer and clicks **Apply guest answer**. Repeat with a new invite for each guest.

The password is not embedded in either code; it is checked over WebRTC's encrypted data channel. Player movement, selected vehicle (including on-foot movement), and chat are sent between the host and guests, with the host forwarding updates to other guests. There is no matchmaking or built-in relay. Several public STUN services help discover direct routes, but restrictive NATs or firewalls can still block a direct connection. If that happens, both players can enter credentials for a TURN service they trust under **Advanced: optional TURN relay**. TURN relays encrypted WebRTC traffic and is opt-in; GitHub Pages does not provide TURN. Invite codes are temporary and work only while the host page remains open.

Combat, enemy waves, salvage, and upgrades currently run locally on each player's game; the multiplayer link shares player movement and chat rather than a synchronized co-op campaign.

## Controls and run loop

- Open **Controls > Keyboard bindings** to change the movement, vehicle, combat, and camera keys in game. Your choices are saved in that browser on that device; **Restore defaults** resets them. Arrow keys remain alternate movement controls.
- On foot, **W / A / S / D** move, **Shift** sprints, **Space** jumps, and **E** enters or leaves the nearby vehicle. The **1–4** shortcuts and Garage buttons enter a matching vehicle only when you are close to it.
- In a boat, **W / S** trim sails and **A / D** steer. In a car or tank, **W / S** drive and **A / D** steer. In a plane, **W / S** throttle, **A / D** steer, and **Space / Shift** changes altitude.
- **F** fire; **R** spend 25 gold to repair; **U** upgrade weapons. Recover floating salvage, clear waves for a bonus, and face a boss every fifth wave.
- **C** cycle cameras, **G** walk the boat deck, **H** hide/show the HUD.
- Choose Low, Medium, High, or Ultra graphics in the Realism bar. Low starts selected for Chromebook-friendly play.
