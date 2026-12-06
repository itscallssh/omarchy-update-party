# Update Party

A 16 second demo after every Omarchy update, then everything that is new.

When the shell comes back on a newer Omarchy, the party plays in five
chapters, named along the bottom of the screen: the update finishes in a
terminal line, every commit of the new release flies in and builds the
Omarchy mark, the version lands on the drop, four headlines go by one at a
time, and the people who made it get their greetz in tidy rows, busiest
first.
It plays in your theme's colours, to an original chiptune.

Then **What's new** opens: every line of the release notes, a page at a
time. A cover with the release's own words and its numbers, one card for
each highlight, then every feature and every fix in two columns with who
made it and how many pull requests it took, and the thanks to everyone who
shipped it. For 4.6 that is 18 highlights, 74 features and 56 fixes, and
none of them is left out.

![Update Party](preview.png)

## Install

```bash
omarchy plugin install https://github.com/itscallssh/omarchy-update-party
```

It plays by itself after the next update. To see it now:

```bash
omarchy-shell io.github.itscallssh.party play
```

or put the party popper on the bar and click it:

```bash
omarchy bar put io.github.itscallssh.party --section right
```

Any key or click during the party skips to What's new; Esc closes it all.
In What's new, the arrows, Space, the wheel or a click turn the page, Tab
jumps to the next section, and Enter on the last page opens the full notes
on omarchy.org. To open What's new by itself, right click the party popper
or run:

```bash
omarchy-shell io.github.itscallssh.party news
```

## When it plays

- Once per new version, when the shell starts after `omarchy update`.
  The first run only notes the version you are on.
- It waits while the screen is locked or a window is full screen.
- It never plays by itself when animations are off.
- Settings: play after updates, What's new after the party, music on or
  off, and volume.

## What it fetches

After an update it asks two places about the new release, and nothing else:

- `api.github.com` for omacom/omarchy: the release before yours, the number
  of commits between the two, who wrote them, and the release notes (up to
  16 requests). When a final release keeps its list in its last release
  candidate, that candidate's notes are read from the same reply.
- the omarchy.org news post the release links to, for its headlines.

Every request has a timeout and a size cap, everything is checked before it
is shown, and all of it is drawn as plain text. The result is kept in
`~/.local/state/omarchy/io.github.itscallssh.party/`, so replays work offline.
With no network the party still plays, with the version and without the
numbers.

## Files

- `Service.qml`: when to play, the state file, the overlay window
- `components/Stage.qml`, `components/Line.qml`: the canvas and the type
- `components/Tour.qml`: What's new, page by page
- `Demo.js`: the demo as pure functions of time
- `Model.js`: versions, the play decision, cleaning fetched data, reading
  the release notes and laying out What's new
- `bin/party-fetch`: gathers the release data
- `sound/party.ogg`: the music, made by `tools/music.py` from nothing but numpy
- `tests/run.mjs`: `node tests/run.mjs`
- `tools/look.sh`: renders frames headless, for screenshots and the video

## License

MIT. The music is original and under the same license.
