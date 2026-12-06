# Update Party

A 16 second demo after every Omarchy update.

When the shell comes back on a newer Omarchy, every commit of the new
release flies in and builds the Omarchy mark. On the drop the mark bursts
into a ring and the version lands. Four headlines of the release go by, and
then the people who made it get their greetz, flying out of the screen.
It plays in your theme's colours, to an original chiptune.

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

Any key or click ends it.

## When it plays

- Once per new version, when the shell starts after `omarchy update`.
  The first run only notes the version you are on.
- It waits while the screen is locked or a window is full screen.
- It never plays by itself when animations are off.
- Settings: play after updates, music on or off, and volume.

## What it fetches

After an update it asks two places about the new release, and nothing else:

- `api.github.com` for omacom/omarchy: the release before yours, the number
  of commits between the two, and who wrote them (up to 16 requests).
- the omarchy.org news post the release links to, for its headlines.

Every request has a timeout and a size cap, everything is checked before it
is shown, and all of it is drawn as plain text. The result is kept in
`~/.local/state/omarchy/io.github.itscallssh.party/`, so replays work offline.
With no network the party still plays, with the version and without the
numbers.

## Files

- `Service.qml`: when to play, the state file, the overlay window
- `components/Stage.qml`, `components/Line.qml`: the canvas and the type
- `Demo.js`: the demo as pure functions of time
- `Model.js`: versions, the play decision, cleaning fetched data
- `bin/party-fetch`: gathers the release data
- `sound/party.ogg`: the music, made by `tools/music.py` from nothing but numpy
- `tests/run.mjs`: `node tests/run.mjs`
- `tools/look.sh`: renders frames headless, for screenshots and the video

## License

MIT. The music is original and under the same license.
