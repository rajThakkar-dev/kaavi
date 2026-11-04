# Mochi

A tiny offline desktop cat with a notepad for the little things. Built with Electron, plain JavaScript, and inline SVG.

## Run

Requires Node.js 22 or newer.

```sh
npm ci
npm start
```

Click Mochi to open the notepad. Enter adds a task; click a task's text to edit it, click the paw to complete it, and drag rows to reorder. Add an optional deadline before creating a task. Drag Mochi to carry it; release while moving to throw it. Escape closes the notepad. The tiny hover × sends Mochi to the tray after a goodbye. Double-click the tray icon or use **Bring pet back** to return. **Quit** in the tray exits the process.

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
- Tasks, mood, name, position and login preference live in `companion.json` under Electron's userData directory. Writes use a temporary file and rename; invalid or missing data falls back to defaults. Login settings use the tray toggle on Windows/macOS.
- No framework, remote content, network requests, or external art. Renderer runs sandboxed with context isolation and no Node integration. The preload exposes only the pet API.
- Physics uses requestAnimationFrame only while held, flying, or walking. Resting animations are CSS; the activity scheduler wakes every 15 seconds. Idle CPU depends on compositor/GPU and must be measured on target hardware.
- Included activities: walking, dancing, stretching, sleeping, looking around, and eating dropped treats. Sleep is more likely at night. Overdue tasks trigger occasional gentle nudges. Butterfly/ball chase, corner peeking, Pomodoro, sounds and multiple displays are future extensions.
- Customize the palette in `renderer/styles.css`, SVG in `renderer/pet.js`, activities in `renderer/activities.js`, or physics in `renderer/physics.js`.

## Manual acceptance checks

Use the real desktop to confirm clicks reach an app underneath transparent areas, then move onto the pet and verify it becomes interactive. Test click versus drag, soft/hard throws, wall stick/slide, task edits and restart persistence, idle sleep/walk, goodbye to tray and return, display-resolution changes and launch at login. Repeat on macOS and Linux; automated checks cannot establish native click routing or cross-platform window behavior.
