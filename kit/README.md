# Gamie kit

Free 3D models, animated characters, skies and textures that games made on Gamie may load by URL.
Everything here is CC0 (public domain): free for any use, including commercial, no credit required.
`catalog.json` lists every file with its size in metres, the scale to use and, for characters, the animation names.

| Folder | What | Source | License |
|---|---|---|---|
| `kaykit-city/` | City Builder Bits: buildings, roads, cars, street props | Kay Lousberg, https://github.com/KayKit-Game-Assets/KayKit-City-Builder-Bits-1.0 | CC0 (`LICENSE-kaykit-city-builder-bits.txt`) |
| `kaykit-proto/` | Prototype Bits: walls, floors, stairs, boxes, targets, coins | Kay Lousberg, https://github.com/KayKit-Game-Assets/KayKit-Prototype-Bits-1.0 | CC0 (`LICENSE-kaykit-prototype-bits.txt`) |
| `kaykit-heroes/` | Adventurers: 5 rigged characters with 76 animations each | Kay Lousberg, https://github.com/KayKit-Game-Assets/KayKit-Character-Pack-Adventures-1.0 | CC0 (`LICENSE-kaykit-character-pack-adventures.txt`) |
| `kaykit-gear/` | Adventurers gear: weapons, shields, books | same as above | CC0 |
| `kenney-cars/` | Car Kit: 28 vehicles, cones, a box (`Textures/colormap.png`) | Kenney, https://kenney.nl/assets/car-kit | CC0 (`LICENSE-kenney-car-kit.txt`) |
| `kenney-racing/` | Racing Kit: track pieces, pit lane, grandstands, race cars | Kenney, https://kenney.nl/assets/racing-kit | CC0 (`LICENSE-kenney-racing-kit.txt`) |
| `kenney-commercial/` | City Kit Commercial: shops, offices, skyscrapers | Kenney, https://kenney.nl/assets/city-kit-commercial | CC0 (`LICENSE-kenney-city-kit-commercial.txt`) |
| `kenney-roads/` | City Kit Roads: road tiles, lights, signs, construction props | Kenney, https://kenney.nl/assets/city-kit-roads | CC0 (`LICENSE-kenney-city-kit-roads.txt`) |
| `kenney-suburban/` | City Kit Suburban: houses, fences, paths, trees | Kenney, https://kenney.nl/assets/city-kit-suburban | CC0 (`LICENSE-kenney-city-kit-suburban.txt`) |
| `kenney-blasters/` | Blaster Kit: blasters, scopes, grenades, targets | Kenney, https://kenney.nl/assets/blaster-kit | CC0 (`LICENSE-kenney-blaster-kit.txt`) |
| `kenney-people/` | Animated Characters Protagonists: 4 people, 5 skins, 10 animation files | Kenney, https://kenney.nl/assets/animated-characters-protagonists | CC0 (`LICENSE-kenney-animated-characters-protagonists.txt`) |
| `kaykit-skeletons/` | Skeletons: 4 rigged skeleton enemies, the Adventurers' animations plus their own | Kay Lousberg, https://github.com/KayKit-Game-Assets/KayKit-Character-Pack-Skeletons-1.0 | CC0 (`LICENSE-kaykit-character-pack-skeletons.txt`) |
| `kaykit-skeleton-gear/` | Skeletons gear: bone weapons, shields, arrows | same as above | CC0 |
| `kaykit-dungeon/` | Dungeon Remastered: walls, floors, stairs, doors, chests, keys, torches, traps | Kay Lousberg, https://github.com/KayKit-Game-Assets/KayKit-Dungeon-Remastered-1.0 | CC0 (`LICENSE-kaykit-dungeon-remastered.txt`) |
| `kaykit-halloween/` | Halloween Bits: graves, coffins, fences, pumpkins, dead trees, lanterns | Kay Lousberg, https://github.com/KayKit-Game-Assets/KayKit-Halloween-Bits-1.0 | CC0 (`LICENSE-kaykit-halloween-bits.txt`) |
| `kaykit-furniture/` | Furniture Bits: beds, couches, chairs, tables, cabinets, lamps, rugs | Kay Lousberg, https://github.com/KayKit-Game-Assets/KayKit-Furniture-Bits-1.0 | CC0 (`LICENSE-kaykit-furniture-bits.txt`) |
| `kaykit-space/` | Space Base Bits: base modules, landing pads, landers, cargo, space trucks | Kay Lousberg, https://github.com/KayKit-Game-Assets/KayKit-Space-Base-Bits-1.0 | CC0 (`LICENSE-kaykit-space-base-bits.txt`) |
| `kaykit-restaurant/` | Restaurant Bits: kitchen counters, stoves, fridges, tables, food and ingredients | Kay Lousberg, https://github.com/KayKit-Game-Assets/KayKit-Restaurant-Bits-1.0 | CC0 (`LICENSE-kaykit-restaurant-bits.txt`) |
| `kaykit-hexagon/` | Medieval Hexagon: hex terrain tiles, castles, towers, houses, mills, walls in four team colours, trees, hills | Kay Lousberg, https://github.com/KayKit-Game-Assets/KayKit-Medieval-Hexagon-Pack-1.0 | CC0 (`LICENSE-kaykit-medieval-hexagon-pack.txt`) |
| `polyhaven/hdri/` | Sky images for lighting (1k HDR) | Poly Haven, https://polyhaven.com | CC0 (https://polyhaven.com/license) |
| `polyhaven/tex/` | PBR textures, 1k: asphalt, concrete, grass and rock | Poly Haven, https://polyhaven.com | CC0 |

Thank you to Kay Lousberg (www.kaylousberg.com), Kenney (www.kenney.nl) and Poly Haven for making these free.

Rebuild the catalogue after changing files: `python3 tools/kit-serve.py &`, `node tools/kit_measure.mjs`, `python3 tools/build_kit_catalog.py`, `python3 tools/build_kit_pack.py` (tools live in the private workspace).
