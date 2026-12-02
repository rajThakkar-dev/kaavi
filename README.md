# Mochi

A tiny offline desktop cat with a notepad for the little things. Built with Electron, plain JavaScript, and inline SVG.

## Run

Requires Node.js 22 or newer.

```sh
npm ci
npm start
```

Click Mochi to open the task panel. Enter adds a task. Use **Edit** to change the title or deadline, the checkbox to complete it, and **Delete** to remove it. Completion and deletion have a ten-second **Undo** action (Ctrl/Cmd+Z outside a text input). Completed tasks collapse into their own section. Drag rows to reorder, or use Up/Down to navigate checkboxes. **Today** includes overdue tasks; **Upcoming** starts tomorrow; undated tasks appear in **All**. Adding a task that does not match the current view switches to All so it stays visible. Resize the panel from its lower-right corner; its size is remembered.

Drag Mochi to carry it; release while moving to throw it. Escape cancels an edit first, otherwise closes the panel. The tiny hover × sends Mochi to the tray after a goodbye. Double-click the tray icon or use **Bring pet back** to return. **Quit** in the tray exits the process.

## Focus, breaks and quiet work

Use the Focus/Break tabs, then **Start**, **Pause**, or **Reset**. Defaults are 25 minutes of focus and a 5-minute break. Switching tabs resets the session; starting the next session is always manual. Durations are configurable in the gear menu. The timer is saved with a wall-clock deadline, so closing the panel, sleep, or restarting the app does not reset a running session. A paused session remains paused. On completion, the panel shows a silent message; there are no sounds, notifications, automatic panel openings or forced breaks.

During focus, Mochi stops autonomous movement and animations, celebrations, speech bubbles, treats and overdue nudges. You can still click or move the pet intentionally. After focus or pause, your own quiet preference is restored. **Calm** is the default activity setting: no wandering or unsolicited nudges. **Playful** restores the original idle activities. **Always quiet** also freezes idle animations outside focus. Settings offer Small/Medium/Large sizes and Peach/Sage/Lavender themes, all stored locally. Give a treat is in this menu and disabled during quiet sessions.

## Music mode (Windows)

Open the gear menu and press **Start** under **Music mode**, then play audio on your PC. Pikachu holds a phone and wears wired earbuds, sways with audio energy and bobs on detected transients. Adjust **Movement intensity** or enable **Extra bounce**. All PC sounds can trigger it, including videos, speech and games. Beat estimation can miss or mistime beats.

Focus and quiet mode pause the motion. Reduced-motion preferences disable dancing. Silence removes the phone and earbuds after a short delay. **Stop**, quitting, or sending Pikachu to the tray releases capture. Start Music mode again after bringing Pikachu back. It starts off each time the app launches.

Analysis stays in memory on your PC. Nothing is recorded, uploaded, or replayed. Electron briefly acquires a screen stream to obtain Windows loopback audio, immediately stops its video track, and analyzes only the audio track. No microphone access is used. If the audio device disconnects, start again after choosing a working output device. This release enables system audio Music mode on Windows only.

## Build and check

```sh
npm test
npm run smoke
npm run dist
```

The smoke test launches a real Electron window using a separate `.smoke-data` store, checks SVG mounting, task completion/persistence and renderer isolation, and captures `smoke-preview.png`. `npm run pack` produces an unpacked app. `npm run dist` builds NSIS on Windows, DMG on macOS, or AppImage on Linux. Build on each target OS; macOS distribution requires your own Apple signing and notarization credentials. The Windows installer is unsigned and uses Electron's default application icon in v1; the tray uses the included cat icon.

## Design and platform choices

- Windows/macOS use a transparent primary-work-area overlay, with mouse forwarding and hit testing for the pet and notepad. No multi-monitor travel in v1. Display changes clamp the pet. Electron coordinates already use device-independent pixels; scaleFactor is reported without double scaling.
- Linux uses a 460 × 620 compact window to avoid trapping the whole desktop when click-through forwarding is unavailable. Drag its notepad's top caption to move the native window. Physics runs within that window. Compositor support for transparent windows varies.
- Tasks, mood, name, position, preferences, panel size, timer and login preference live in `companion.json` under Electron's userData directory. Existing v1 task data is retained and settings migrate to calm defaults. Writes use a temporary file and rename; invalid or missing data falls back to defaults. Login settings use the tray toggle on Windows/macOS.
- No framework, remote content, network requests, or external art. Renderer runs sandboxed with context isolation and no Node integration. The preload exposes only the pet API.
- Physics uses requestAnimationFrame only while held, flying, or walking. Resting animations are CSS; the activity scheduler wakes every 15 seconds. Idle CPU depends on compositor/GPU and must be measured on target hardware.
- Playful activities include walking, dancing, stretching, sleeping, looking around, and eating dropped treats. Sleep is more likely at night. Overdue tasks trigger occasional gentle nudges only in Playful mode outside focus/quiet. Butterfly/ball chase, corner peeking, sounds and multiple displays are future extensions.
- Customize the palette in `renderer/styles.css`, SVG in `renderer/pet.js`, activities in `renderer/activities.js`, or physics in `renderer/physics.js`.

## Manual acceptance checks

Use the real desktop to confirm clicks reach an app underneath transparent areas, then move onto the pet and verify it becomes interactive. Test click versus drag, soft/hard throws, wall stick/slide, task edits and restart persistence, idle sleep/walk, goodbye to tray and return, display-resolution changes and launch at login. Repeat on macOS and Linux; automated checks cannot establish native click routing or cross-platform window behavior.

