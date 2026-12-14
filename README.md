# Who has the speakers

**Open the page: https://ivo1bg.github.io/aa-sound/**

An interactive page that shows what happens to the car audio (BMW NBT Evo, nbt-aad / Android Auto) when you press Play or Pause in AA, pick a car source (CD / FM / USB), or a call, nav prompt or the Assistant comes in. The page compares the same sequence of steps in three modes:

- **Mode A**: the default (Entertainment source `0x1d0`)
- **Mode B**: "Disable Entertainment audio source" ticked (`0xb8`)
- **Requested**: mode A, plus the car source comes back when AA is paused

The page itself has no case logic in it. All cases are in **`cases.json`**.

## Adding or changing a case

1. Open `cases.json` on GitHub and click the pencil (Edit).
2. Add a rule to `rules`, or change one. **Order matters:** the page uses the first rule that matches, so put specific rules (with `when`) above general ones.
3. Commit (or open a pull request). The "Check cases.json" action validates the file. If it shows a red ✗, the page would break, so fix the reported line first.
4. GitHub Pages updates the site within a minute or two.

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
