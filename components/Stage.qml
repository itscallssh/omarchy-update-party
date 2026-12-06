import QtQuick
import Quickshell
import Quickshell.Io
import qs.Commons
import qs.Commons as Commons
import "../Demo.js" as Demo
import "../Model.js" as Model

// The demo on screen: a canvas for the particles, stars and rings, with the
// type laid over it as real text so it stays sharp. Time comes from the
// clock, and the music starts with it, so a slow frame never puts the
// picture behind the beat.
Item {
  id: stage

  property var strings: null
  property var release: null
  property bool running: false
  property real t: 0                 // seconds into the demo
  property real startMs: 0
  property bool frozen: false        // tools/look.sh sets t itself
  property var lines: ({})
  property var layoutData: null
  property bool wantTour: true       // Esc skips What's new too; any other key goes to it
  signal finished()

  readonly property string pluginDir: Qt.resolvedUrl("..").toString().replace(/^file:\/\//, "").replace(/\/$/, "")

  // Theme colours, the six hues from colors.toml.
  property var themeColors: ({})
  FileView {
    path: Commons.Color.currentThemePath + "/colors.toml"
    blockLoading: true
    printErrors: false
    watchChanges: false
    onLoaded: stage.themeColors = Model.parseColors(text())
  }
  readonly property var hueList: Model.hues(themeColors, String(Commons.Color.accent))
  readonly property var pal: ({
    bg: Commons.Color.background, fg: Commons.Color.foreground, accent: Commons.Color.accent,
    hues: hueList.map(function (h) { return Qt.color(h) })
  })
  function colorFor(key) {
    if (key === "accent") return Commons.Color.accent
    if (key && key.indexOf("hue") === 0) return Qt.color(hueList[Number(key.slice(3)) % 6])
    return Commons.Color.foreground
  }

  function begin(next, withSound, volume) {
    release = next
    layoutData = Demo.layout(next)
    t = 0
    wantTour = true
    opacity = 1
    running = true
    if (withSound) {
      audio.command = ["pw-play", "--volume", String(volume / 100), pluginDir + "/sound/party.ogg"]
      audio.running = true
    }
    startMs = Date.now()
    stage.forceActiveFocus()
  }

  function end() {
    if (!running) return
    audio.running = false
    leave.restart()
  }

  // Frame-for-frame rendering, for tools/look.sh and the video.
  function show(next, seconds) {
    if (!layoutData || release !== next) { release = next; layoutData = Demo.layout(next) }
    frozen = true
    running = true
    t = seconds
    tick()
  }

  function tick() {
    var texts = Demo.texts(t, release, textStrings)
    lines = texts
    canvas.requestPaint()
  }

  function num(n) {
    var s = Commons.I18n.formatNumber(n)
    return s === String(n) ? s.replace(/\B(?=(\d{3})+(?!\d))/g, ",") : s
  }
  readonly property var textStrings: ({
    commits: function (n) { return stage.strings ? stage.strings.tn("demo.commits", n).arg(stage.num(n)) : n + " commits" },
    greetz: function (n, v) { return stage.strings ? stage.strings.tn("demo.greetz", n).arg(stage.num(n)).arg(v) : "to the " + n + " people who made " + v },
    outro: function (v) { return stage.strings ? stage.strings.t("demo.outro").arg(v) : "have fun with " + v },
    more: function (n) { return stage.strings ? stage.strings.tn("demo.more", n).arg(stage.num(n)) : "and " + n + " more" },
    chapter: function (key, v) { return stage.strings ? stage.strings.t("demo.chapter." + key).arg(v) : key }
  })

  Process { id: audio; running: false }

  FrameAnimation {
    running: stage.running && !stage.frozen
    onTriggered: {
      stage.t = (Date.now() - stage.startMs) / 1000
      if (stage.t >= Demo.LENGTH) { stage.running = false; audio.running = false; stage.finished(); return }
      stage.tick()
    }
  }

  NumberAnimation { id: leave; target: stage; property: "opacity"; to: 0; duration: Math.max(1, Style.duration(120)); easing.type: Easing.OutCubic
    onFinished: { stage.running = false; stage.finished() } }

  focus: true
  Keys.onPressed: function (event) {
    if (event.key === Qt.Key_Escape || event.key === Qt.Key_Q) stage.wantTour = false
    stage.end(); event.accepted = true
  }
  MouseArea { anchors.fill: parent; acceptedButtons: Qt.AllButtons; onPressed: stage.end() }

  // Half resolution, scaled up: soft glow, a quarter of the pixels to fill.
  Canvas {
    id: canvas
    width: Math.ceil(stage.width / 2)
    height: Math.ceil(stage.height / 2)
    scale: 2
    transformOrigin: Item.TopLeft
    smooth: true
    renderStrategy: Canvas.Immediate
    visible: stage.running
    onPaint: {
      if (!stage.layoutData) return
      Demo.draw(getContext("2d"), stage.t, { W: width, H: height, pal: stage.pal, L: stage.layoutData })
    }
  }

  // The type.
  readonly property var slots: ["cmd", "done", "counter", "ghostA", "ghostB", "version", "word", "index", "head", "greet", "greetSub", "more", "outro", "chap0", "chap1", "chap2", "chap3", "chap4"]
  Repeater {
    model: stage.slots
    Line { spec: stage.lines[modelData] || null; host: stage }
  }
  Repeater {
    model: Demo.NAME_SLOTS
    Line {
      required property int index
      host: stage
      spec: {
        var list = stage.lines.names || []
        for (var i = 0; i < list.length; i++) if (list[i].slot === index) return list[i]
        return null
      }
    }
  }
}
