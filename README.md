# Snitch

**Snitch** is a VS Code extension that calls you out — out loud — every time you save a file with errors or warnings. Using your system's built-in text-to-speech, it speaks a roast so you can't pretend you didn't notice.

---

## Features

- **Speaks on save** — triggers automatically whenever you save a file that has errors or warnings
- **Roast mode** — picks a random message from a built-in list of snarky remarks ("You had one job.", "Bold choice.", "Have you tried turning it off and on again?", and more)
- **Custom message** — set your own global phrase, or map specific messages to individual linters or severities
- **Scales with error count** — the more errors you have, the more times it repeats (up to 5×), so you feel proportionally judged
- **Cross-platform** — works on Windows, macOS, and Linux with no additional dependencies on Windows or macOS

---

## Requirements

| Platform | Requirement |
|----------|-------------|
| Windows  | None — uses built-in `System.Speech` via PowerShell |
| macOS    | None — uses the built-in `say` command |
| Linux    | `espeak` must be installed (`sudo apt install espeak`) |

---

## Extension Settings

Configure via **File → Preferences → Settings** and search for `Snitch`.

| Setting | Type | Default | Description |
|---------|------|---------|-------------|
| `snitch.message` | `string` | `""` | Global fallback message to speak. Leave empty to use roast mode. |
| `snitch.messages` | `object` | `{}` | Per-source or per-severity messages (see below). |
| `snitch.roastMode` | `boolean` | `true` | When no custom message matches, pick a random roast from the built-in list. |
| `snitch.repeatMode` | `string` | `"scaled"` | Controls how many times the message is spoken. See below. |

### `snitch.repeatMode` — how many times to speak

| Value | Behavior |
|-------|----------|
| `"once"` | Speak a single message exactly once, no matter how many errors or sources |
| `"perSource"` | Speak once per diagnostic source (e.g. once for `ts`, once for `eslint`) |
| `"scaled"` | Repeat per source based on error count, up to 5× — more errors, more noise |

### `snitch.messages` — per-source and per-severity messages

This setting lets you tailor what gets spoken based on which tool reported the problem. Keys are matched in this order:

1. **Diagnostic source** — the tool name (e.g. `"ts"`, `"eslint"`, `"pylint"`)
2. **Severity** — `"error"` or `"warning"`
3. **`snitch.message`** — your global fallback
4. **Roast mode** — a random built-in roast
5. **`"Caught you!"`** — the hard default

To find a source name, hover over a squiggly in the editor — it appears in parentheses at the end of the tooltip, e.g. `(ts)` or `(eslint)`.

### Examples

**Different message per linter:**
```json
"snitch.messages": {
  "ts": "TypeScript is judging you.",
  "eslint": "The linter caught you!"
}
```

**Different message per severity:**
```json
"snitch.messages": {
  "error": "That's a hard no.",
  "warning": "Getting warmer, not quite."
}
```

**Combined — source takes priority over severity:**
```json
"snitch.messages": {
  "ts": "TypeScript is not impressed.",
  "error": "Ouch.",
  "warning": "Almost."
}
```

**Global custom message (applies when no source/severity key matches):**
```json
"snitch.message": "Fix your code, please."
```

**Quiet mode** (speaks once, no roasts):
```json
"snitch.roastMode": false,
"snitch.repeatMode": "once"
```

---

## How It Works

1. You save a file
2. The extension waits for the language server to report diagnostics
3. If there are any errors or warnings, it speaks — immediately, without mercy

The extension reacts to the language server's diagnostic update rather than a fixed delay, so it fires as soon as your linter or type-checker has results.

---

## Built-in Roasts

When roast mode is on and no custom message is set, one of these is chosen at random:

- *Caught you!*
- *You had one job.*
- *Classic.*
- *Still broken?*
- *Error. Again.*
- *Not your best work.*
- *The compiler disagrees.*
- *Bold choice.*
- *Interesting approach.*
- *Have you tried turning it off and on again?*

---

## Release Notes

### 1.0.0

Initial release — TTS on save, roast mode, custom message, and error-count scaling.
