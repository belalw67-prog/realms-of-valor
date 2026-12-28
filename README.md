# Realms of Valor

A free, open-source multiplayer **Dungeons & Dragons** virtual tabletop, public website, installable mobile/iPad/desktop PWA, and native Windows launcher — featuring three complete multi-act Worlds to play with friends anywhere.

- **Live Website:** https://belalw67-prog.github.io/realms-of-valor/
- **Play Tabletop App:** https://belalw67-prog.github.io/realms-of-valor/play.html
- **Playable Tutorial Duel:** https://belalw67-prog.github.io/realms-of-valor/play.html?tutorial=1
- **Windows Desktop App (`.exe`):** https://github.com/belalw67-prog/realms-of-valor/releases/tag/v1.0.0

## Three Playable Worlds
1. **Classic D&D Fantasy** — 4-act campaign (*The Prancing Pony Tavern*, *Whispering Woods*, *Sunken Crypt*, *Cinderpeak Dragon's Lair*) with 6 classes (*Fighter, Wizard, Rogue, Cleric, Ranger, Bard*).
2. **JoJo's Bizarre Adventure (Cairo Arc)** — 3-act campaign (*Cairo Bazaar Ambush*, *Cairo Rooftop: DIO's Manor*, *Clocktower Final Showdown*) with 5 exclusive classes (*Stand User, Hamon Warrior, Chariot Duelist, Emerald Sniper, Diamond Healer*) and boss **DIO & The World**.
3. **Jujutsu Kaisen (Shibuya Incident)** — 3-chapter campaign (*Tokyo Jujutsu High*, *Shibuya Station: Curtain Fall*, *Malevolent Shrine Crater*) with 5 exclusive classes (*Jujutsu Sorcerer, Limitless Mage, Shadow Summoner, Cursed Blade, Cursed Medic*) and boss **Ryomen Sukuna**.

## Key Features
- **Instant Multiplayer Room Codes:** Play anywhere via encrypted peer-to-peer WebRTC (`PeerJS`) with zero port forwarding or accounts, or run the local `Node.js + Socket.IO` server for Wi-Fi LAN play.
- **Playable Tutorial Duel vs Mentor Eldrin:** Learn movement, initiative, targeting, attacks vs AC, enemy counterattacks, ability checks, healing, and victory in a live solo 1v1 sparring match.
- **Desktop, iPad & Mobile Ready:** 3-column desktop VTT, slide-over tablet drawer, mobile bottom tab bar, tap-to-move tiles, and an on-screen directional pad.
- **Authentic D&D Aesthetic:** Walnut, wrought iron, antique brass, crimson wax seal, `Cinzel` + `Crimson Pro` typography, 5e-style Monster Manual stat blocks, custom painted realm artwork, and procedural Web Audio SFX (`sfx.js`).
- **Co-op Friendly:** Play with a dedicated human Dungeon Master or use the built-in **Auto Monster** AI.

## Run Locally (LAN Wi-Fi Server)
```bash
npm install
npm start
```
Then open `http://localhost:3456/` (or share the printed LAN URL with friends on the same Wi-Fi).

## Build Windows Desktop Launcher
```powershell
& "C:\Windows\Microsoft.NET\Framework64\v4.0.30319\csc.exe" /nologo /target:winexe /out:RealmsOfValor.exe /win32icon:app.ico /reference:System.Windows.Forms.dll RealmsOfValorApp.cs
```

## License & Free Hosting
100% free & open-source. Hosted with free GitHub Pages, GitHub Releases, and peer-to-peer WebRTC (free alternatives to paid VTTs like Roll20 Plus or Foundry VTT include Realms of Valor and Owlbear Rodeo's free tier).
