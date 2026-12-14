# Who has the speakers

**Open the page: https://ivo1bg.github.io/aa-sound/**

An interactive page that shows what happens to the car audio (BMW NBT Evo, nbt-aad / Android Auto) when you press Play or Pause in AA, pick a car source (CD / FM / USB), or a call, nav prompt or the Assistant comes in. The page compares the same sequence of steps in three modes:

- **Mode A**: the default (Entertainment source `0x1d0`)
- **Mode B**: "Disable Entertainment audio source" ticked (`0xb8`)
- **Requested**: mode A, plus the car source comes back when AA is paused

The page itself has no case logic in it. Every car has its own cases file, and **`cars.json`** lists the cars. The page shows a "Car:" switch at the top; `#<id>` in the address opens a car directly, for example `…/aa-sound/#ivo-g30`.

| car | file | owner |
|---|---|---|
| G30, NBT Evo (2442a86, `NBT_BROWSER_IDLE_S=2`) | `cases.json` | ivo1bg |

**Please don't change `cases.json`.** Those cases match what my car really does, and the proven ones are from its logs. If your car behaves differently, that's a new car file, not a change to mine. Pull requests that change `cases.json` won't be merged. Comment in the PR or open an issue instead.

## Adding your car

1. **Make your file.** Copy `cases.json` into a new file `cars/<you>-<car>.json`, for example `cars/araemo-f30.json`. On GitHub: open `cases.json`, click "Raw", copy everything, then go to **Add file → Create new file**, type the name `cars/araemo-f30.json` and paste.
2. **Change it to match your car.** Change the modes, rules and evidence, and set `about` to your build and env vars. Mark what you saw in your own log as `proven`. Leave what you didn't test as `likely` or `untested`, or delete it.
3. **Add your car to `cars.json`:**
   ```json
   { "id": "araemo-f30", "name": "araemo: F30, NBT Evo", "file": "cars/araemo-f30.json",
     "owner": "araemo", "setup": "build ..., NBT_BROWSER_IDLE_S=10" }
   ```
   `id` may use only `a-z`, `0-9` and `-`.
4. **Propose changes / open a pull request.** The "Check cases.json" action validates `cars.json` and every cases file. If it shows a red ✗, fix the reported line first. After the merge, GitHub Pages updates the site within a minute or two.

After that, you change your own file the same way. **Order matters inside a file:** the page uses the first rule that matches, so put specific rules (with `when`) above general ones.

### A rule

```json
{ "mode": ["a", "w"], "action": "pick", "when": { "aa": "play", "spk": "aa" },
  "then": { "src": "$picked", "spk": "car", "aa": "pause", "jp": true },
  "status": "ok", "evidence": "proven",
  "text": "{new} takes the speakers and the source tracker (#454) pauses the phone once." }
```

| field | meaning |
|---|---|
| `mode` | `"a"`, `"b"`, `"w"`, a list of them, or `"*"` for all |
| `action` | `play`, `pause`, `back`, `menu`, `call`, `nav`, `asst`, or `pick` (any car source); also a list |
| `when` | conditions on the state before the step (all must hold). Each value can be a list. |
| `then` | the new state. Leave it out to keep the state as it is (a step that changes nothing, or a case that is not tested). |
| `temporary` | `true` for call / prompt / Assistant: the speakers box shows the interruption for a moment, then goes back. |
| `status` | `ok` works · `bad` problem · `want` requested behaviour · `unk` not tested · `nop` nothing happens |
| `evidence` | `proven` · `likely` · `untested` · `requested` · `none` |
| `text` | the explanation. `{src}` = the car source before the step, `{new}` = the source just picked. |

**State fields** (for `when` and `then`):

- `aa`: `play` or `pause`
- `spk`: who is heard. `aa`, `car` or `none` (silence)
- `src`: the selected car source, a key from `sources`. `"$picked"` in `then` means the source just picked.
- `jp`: `true` right after a pick paused the phone. It is reset on the next step.
- `held`: `true` when AA holds `0x1d0` but plays nothing. Also reset on the next step.
- `same` (only in `when`): the picked source is already the selected one.
- `scr` (only in `when`): which screen is shown, `aa` or `idrive`. The page sets it by itself: Play, Pause and BACK leave you on the AA screen; picking a source and `menu` (the iDrive Media menu) leave you in iDrive.

The start state is in `start`. Ready-made sequences are in `presets`, and open questions in `open`. A new car source goes in `sources` (`"untested": true` turns "proven" into "likely" for it and adds its `note`).

Please mark what you have seen in a log as `proven`, and what you only expect as `likely`.

## Check locally

```
node tools/check.mjs
```

To view the page locally, serve the folder (for example with `python -m http.server`), because the page loads `cases.json` with `fetch`.
