import QtQuick
import Quickshell
import Quickshell.Io
import Quickshell.Wayland
import Quickshell.Hyprland
import qs.Commons
import qs.Commons as Commons
import "Model.js" as Model
import "Demo.js" as Demo
import "components"

// Update Party. When the shell comes back after `omarchy update` on a newer
// Omarchy, this plays a 16 second demo on the screen you are on: every
// commit of the release flies in to build the Omarchy mark, the version
// lands on the drop, four headlines of the release go by, and the people who
// made it get their greetz. Any key or click ends it.
//
// It plays once per new version. It waits while the screen is locked or a
// window is full screen, and never plays on its own when animations are off.
Item {
  id: root

  property var shell: null
  property var manifest: null
  property var settings: ({})

  function configure(next) { settings = next || ({}) }
  function setting(name, fallback) {
    var v = settings ? settings[name] : undefined
    return v === undefined || v === null || v === "" ? fallback : v
  }
  function flag(name, fallback) { var v = setting(name, fallback); return v !== false && v !== "false" }

  Commons.Translations { id: strings; directory: Qt.resolvedUrl("i18n") }
  property alias strings: strings

  readonly property bool autoPlay: flag("autoPlay", true)
  readonly property bool sound: flag("sound", true)
  readonly property bool showNews: flag("showNews", true)
  readonly property int volume: Math.max(10, Math.min(100, Number(setting("volume", 60)) || 60))
  readonly property bool reduceMotion: Style.duration(1000) === 0
  readonly property bool sessionLocked: shell ? !!shell.sessionLocked : false

  readonly property string stateDir: (Quickshell.env("XDG_STATE_HOME") || ((Quickshell.env("HOME") || "") + "/.local/state")) + "/omarchy/io.github.itscallssh.party"
  readonly property string pluginDir: Qt.resolvedUrl(".").toString().replace(/^file:\/\//, "").replace(/\/$/, "")

  property string current: ""        // the installed version, normalized
  property string seen: ""           // the last version the user was shown
  property bool stateLoaded: false
  property bool pending: false       // a party is owed and waits for a good moment
  property var release: null         // cleaned release data for `current`
  property bool playing: false
  property bool touring: false
  property bool newsWanted: false
  readonly property bool hasNotes: !!(release && release.notes && release.notes.sections.length)

  // ------------------------------------------------------------ version and state
  Process {
    id: versionProc
    command: ["omarchy-version"]
    running: true
    stdout: StdioCollector { id: versionOut }
    onExited: { root.current = Model.normalizeVersion(versionOut.text); root.decide() }
  }

  FileView {
    id: stateFile
    path: root.stateDir + "/state.json"
    blockLoading: false
    printErrors: false
    onLoaded: { root.seen = Model.parseState(text()).seen; root.stateLoaded = true; root.decide() }
    onLoadFailed: { root.seen = ""; root.stateLoaded = true; root.decide() }
  }

  function remember(version) {
    seen = version
    mkdir.running = true
  }
  Process {
    id: mkdir
    command: ["mkdir", "-p", root.stateDir]
    onExited: stateFile.setText(JSON.stringify({ seen: root.seen }) + "\n")
  }

  function decide() {
    if (!stateLoaded || versionProc.running) return
    var what = Model.decide(seen, current)
    if (what === "remember") remember(current)
    else if (what === "party" && autoPlay && !reduceMotion) { pending = true; fetch() }
    else if (what === "party") remember(current)   // turned off: just catch up
  }

  // ------------------------------------------------------------ release data
  property bool fetching: false
  FileView {
    id: cacheFile
    path: root.current ? root.stateDir + "/" + root.current + ".json" : ""
    blockLoading: true           // small, and fetch() reads it right away
    printErrors: false
  }
  Process {
    id: fetchProc
    command: [root.pluginDir + "/bin/party-fetch", root.current]
    stdout: StdioCollector { id: fetchOut }
    onExited: function (code) {
      root.fetching = false
      var raw = null
      try { raw = JSON.parse(fetchOut.text) } catch (e) { raw = null }
      if (raw && typeof raw === "object") raw.notes = Model.parseNotes(raw.notesMarkdown, raw.introMarkdown)
      root.release = Model.clean(raw, root.current)
      if (raw && raw.commits > 0) { var keep = JSON.parse(JSON.stringify(root.release)); keep.schema = 2; cacheFile.setText(JSON.stringify(keep) + "\n") }
      root.tryPlay()
    }
  }

  function fetch() {
    if (!current) return
    var cached = null
    try { cached = JSON.parse(cacheFile.text()) } catch (e) { cached = null }
    if (cached && cached.version === current && cached.commits > 0 && cached.schema === 2) { release = Model.clean(cached, current); tryPlay(); return }
    if (fetching) return
    fetching = true
    fetchProc.running = true
  }

  // ------------------------------------------------------------ when to play
  readonly property bool fullscreen: {
    var m = Hyprland.focusedMonitor
    var ws = m ? m.activeWorkspace : null
    return !!(ws && ws.hasFullscreen)
  }
  readonly property bool goodMoment: !sessionLocked && !fullscreen
  onGoodMomentChanged: tryPlay()

  property bool manualWanted: false
  function tryPlay() {
    if (!pending || !release || playing) return
    if (manualWanted) { manualWanted = false; if (newsWanted) { newsWanted = false; pending = false; news() } else start(true); return }
    if (!goodMoment) return
    settle.restart()
  }
  // Give the fresh shell a moment to draw the bar and the wallpaper first.
  Timer { id: settle; interval: 2500; onTriggered: if (root.pending && root.goodMoment) root.start(false) }

  function start(manual) {
    if (!release) { pending = true; fetch(); return }
    pending = false
    if (!manual || Model.compare(current, seen) > 0) remember(current)
    stage.begin(release, sound, volume)
    playing = true
  }
  function stop() { if (touring) tour.close(); else { stage.wantTour = false; stage.end() } }
  function afterParty() {
    if (stage.wantTour && showNews && hasNotes) { touring = true; tour.begin(release) }
    else playing = false
  }
  // What's new on its own, without the party.
  function news() {
    if (playing) return
    if (release) { if (!hasNotes) return; playing = true; touring = true; tour.begin(release); return }
    newsWanted = true; pending = true; manualWanted = true; fetch()
  }

  ShellIpc {
    target: "io.github.itscallssh.party"
    function play(): void { root.manualPlay() }
    function stop(): void { root.stop() }
    function news(): void { root.news() }
  }
  function manualPlay() {
    if (playing) return
    if (release) { start(true); return }
    pending = true
    manualWanted = true
    fetch()
  }

  // ------------------------------------------------------------ the stage
  PanelWindow {
    id: win
    visible: root.playing
    screen: {
      var m = Hyprland.focusedMonitor
      var list = Quickshell.screens
      for (var i = 0; i < list.length; i++) if (m && list[i].name === m.name) return list[i]
      return list.length ? list[0] : null
    }
    anchors { top: true; bottom: true; left: true; right: true }
    exclusionMode: ExclusionMode.Ignore
    color: "transparent"
    WlrLayershell.namespace: "omarchy-update-party"
    WlrLayershell.layer: WlrLayer.Overlay
    WlrLayershell.keyboardFocus: root.playing ? WlrKeyboardFocus.Exclusive : WlrKeyboardFocus.None

    Stage {
      id: stage
      anchors.fill: parent
      strings: root.strings
      visible: !root.touring
      onFinished: root.afterParty()
    }
    Tour {
      id: tour
      anchors.fill: parent
      strings: root.strings
      visible: root.touring
      hues: stage.pal.hues
      onClosed: { root.touring = false; root.playing = false }
    }
  }
}
