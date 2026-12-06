import QtQuick
import Quickshell
import Quickshell.Io
import qs.Commons
import qs.Commons as Commons
import "../Model.js" as Model
import "../Demo.js" as Demo

// What's new: every line of the release notes, one page at a time, after the
// party. The cover, one card per highlight, then every feature and every fix
// in two columns with who made it, and the thanks. Arrows, Space, the wheel
// or a click move; Tab jumps to the next section; Esc closes.
Item {
  id: tour

  property var strings: null
  property var release: null
  property var hues: []              // six theme colours
  property bool still: false         // tools/look.sh: no motion, just the page
  property var plan: ({ pages: [], sections: [] })
  property int index: 0
  property int shown: 0
  property bool open: false
  signal closed()

  readonly property real u: height / 1080
  readonly property color fg: Commons.Color.foreground
  readonly property color bg: Commons.Color.background
  readonly property color accent: Commons.Color.accent
  function a(c, alpha) { return Qt.rgba(c.r, c.g, c.b, alpha) }
  function hue(i) { return hues.length ? hues[((i % hues.length) + hues.length) % hues.length] : accent }
  function t(key, fallback) { return strings ? strings.t(key) : fallback }
  function tn(key, n, fallback) { return strings ? strings.tn(key, n) : fallback }
  function num(n) {
    var s = Commons.I18n.formatNumber(n)
    return s === String(n) ? s.replace(/\B(?=(\d{3})+(?!\d))/g, ",") : s
  }
  function pad2(n) { return n < 10 ? "0" + n : String(n) }
  readonly property var page: plan.pages[shown] || ({ type: "cover" })
  readonly property string version: release ? release.version.replace(/\.0$/, "") : ""

  function begin(next) {
    release = next
    plan = Model.tourPages(next, { budget: 22, perLine: 56 })
    index = 0; shown = 0
    open = true
    opacity = 1
    if (still) { backdrop.opacity = 1; content.opacity = 1; content.y = 0 }
    else { enter.restart(); reveal.restart() }
    tour.forceActiveFocus()
  }
  function showPage(i) { index = Math.max(0, Math.min(plan.pages.length - 1, i)); shown = index; content.opacity = 1; content.y = 0 }
  function go(i) {
    var n = Math.max(0, Math.min(plan.pages.length - 1, i))
    if (n === index) return
    index = n
    if (still) { shown = n; return }
    turn.restart()
  }
  function nextSection() {
    var cur = plan.pages[index]
    for (var i = index + 1; i < plan.pages.length; i++) {
      var p = plan.pages[i]
      if (p.type === "thanks" || !cur || p.section !== cur.section) { go(i); return }
    }
  }
  function close() { if (!open) return; open = false; leave.restart() }
  function openNews() {
    var url = release && release.notes ? release.notes.news : ""
    if (!/^https:\/\/omarchy\.org\/news\/\d{4}\/\d{2}\/[a-z0-9-]+\/?$/.test(url)) return
    browser.command = ["xdg-open", url]
    browser.running = true
    close()
  }
  Process { id: browser; running: false }

  // ------------------------------------------------------------ motion
  ParallelAnimation {
    id: enter
    NumberAnimation { target: backdrop; property: "opacity"; from: 0; to: 1; duration: Style.duration(220); easing.type: Easing.OutCubic }
    NumberAnimation { target: content; property: "opacity"; from: 0; to: 1; duration: Style.duration(260); easing.type: Easing.OutCubic }
    NumberAnimation { target: content; property: "y"; from: 24 * tour.u; to: 0; duration: Style.duration(260); easing.type: Easing.OutCubic }
  }
  SequentialAnimation {
    id: turn
    NumberAnimation { target: content; property: "opacity"; to: 0; duration: Style.duration(110); easing.type: Easing.InCubic }
    ScriptAction { script: { tour.shown = tour.index; reveal.restart() } }
    ParallelAnimation {
      NumberAnimation { target: content; property: "opacity"; to: 1; duration: Style.duration(220); easing.type: Easing.OutCubic }
      NumberAnimation { target: content; property: "y"; from: 18 * tour.u; to: 0; duration: Style.duration(220); easing.type: Easing.OutCubic }
    }
  }
  NumberAnimation { id: leave; target: tour; property: "opacity"; to: 0; duration: Math.max(1, Style.duration(140)); easing.type: Easing.OutCubic
    onFinished: tour.closed() }
  property real lit: 1
  NumberAnimation { id: reveal; target: tour; property: "lit"; from: 0; to: 1; duration: Math.max(1, Style.duration(280)); easing.type: Easing.OutCubic }

  // ------------------------------------------------------------ input
  focus: true
  Keys.onPressed: function (e) {
    var k = e.key
    if (k === Qt.Key_Escape || k === Qt.Key_Q) tour.close()
    else if (k === Qt.Key_Right || k === Qt.Key_Space || k === Qt.Key_PageDown || k === Qt.Key_L || k === Qt.Key_J || k === Qt.Key_Down) tour.go(tour.index + 1)
    else if (k === Qt.Key_Left || k === Qt.Key_Backspace || k === Qt.Key_PageUp || k === Qt.Key_H || k === Qt.Key_K || k === Qt.Key_Up) tour.go(tour.index - 1)
    else if (k === Qt.Key_Home) tour.go(0)
    else if (k === Qt.Key_End) tour.go(tour.plan.pages.length - 1)
    else if (k === Qt.Key_Tab) tour.nextSection()
    else if (k === Qt.Key_Return || k === Qt.Key_Enter) { if (tour.page.type === "thanks") tour.openNews(); else tour.go(tour.index + 1) }
    e.accepted = true
  }
  MouseArea {
    anchors.fill: parent
    acceptedButtons: Qt.LeftButton | Qt.RightButton
    onClicked: function (m) { tour.go(tour.index + (m.button === Qt.RightButton ? -1 : 1)) }
    property real acc: 0
    onWheel: function (w) {
      acc += w.angleDelta.y
      if (acc <= -120) { acc = 0; tour.go(tour.index + 1) }
      else if (acc >= 120) { acc = 0; tour.go(tour.index - 1) }
    }
  }

  Rectangle { id: backdrop; anchors.fill: parent; color: tour.a(tour.bg, 0.95); opacity: 0 }

  // ------------------------------------------------------------ frame
  Text {
    x: 96 * tour.u; y: 64 * tour.u
    textFormat: Text.PlainText
    text: tour.t("tour.title", "What's new in Omarchy %1").arg(tour.version).toUpperCase()
    color: tour.accent
    font.family: Style.font.family; font.pixelSize: 20 * tour.u; font.bold: true; font.letterSpacing: 4 * tour.u
  }
  Text {
    anchors.right: parent.right; anchors.rightMargin: 96 * tour.u; y: 64 * tour.u
    textFormat: Text.PlainText
    color: tour.a(tour.fg, 0.6)
    font.family: Style.font.family; font.pixelSize: 20 * tour.u
    text: {
      var p = tour.page
      if (p.type === "card") return p.title + "   " + tour.pad2(p.index + 1) + " / " + tour.pad2(p.count)
      if (p.type === "list") return p.title + "   " + (p.first === p.last ? p.first : p.first + "–" + p.last) + " / " + p.count
      return ""
    }
  }

  Item {
    id: content
    width: parent.width; height: parent.height
    opacity: 0

    // Cover
    Column {
      visible: tour.page.type === "cover"
      x: 96 * tour.u; y: 150 * tour.u
      width: Math.min(1400 * tour.u, tour.width - 192 * tour.u)
      spacing: 24 * tour.u
      Text {
        textFormat: Text.PlainText
        text: "Omarchy " + tour.version
        color: tour.fg; font.family: Style.font.family; font.pixelSize: 88 * tour.u; font.bold: true
      }
      Repeater {
        model: tour.release && tour.release.notes ? tour.release.notes.intro : []
        Text {
          required property string modelData
          width: parent.width; wrapMode: Text.Wrap; textFormat: Text.PlainText
          text: modelData; color: tour.a(tour.fg, 0.85)
          font.family: Style.font.family; font.pixelSize: 26 * tour.u; lineHeight: 1.3
        }
      }
      Item { width: 1; height: 8 * tour.u }
      Row {
        spacing: 56 * tour.u
        Repeater {
          model: {
            var out = []
            var secs = tour.plan.sections
            for (var i = 0; i < secs.length; i++) out.push({ n: secs[i].count, label: secs[i].title, c: i })
            if (tour.release && tour.release.commits) out.push({ n: tour.release.commits, label: tour.t("tour.commits", "commits"), c: 4 })
            if (tour.release && tour.release.peopleTotal) out.push({ n: tour.release.peopleTotal, label: tour.t("tour.people", "people"), c: 5 })
            return out
          }
          Column {
            required property var modelData
            spacing: 4 * tour.u
            Text { textFormat: Text.PlainText; text: tour.num(modelData.n); color: tour.hue(modelData.c); font.family: Style.font.family; font.pixelSize: 56 * tour.u; font.bold: true }
            Text { textFormat: Text.PlainText; text: modelData.label.toLowerCase(); color: tour.a(tour.fg, 0.6); font.family: Style.font.family; font.pixelSize: 20 * tour.u; font.letterSpacing: 2 * tour.u }
          }
        }
      }
    }

    // One highlight
    Item {
      id: card
      visible: tour.page.type === "card"
      anchors.fill: parent
      readonly property color c: tour.hue(tour.page.index || 0)
      Column {
        x: 96 * tour.u
        anchors.verticalCenter: parent.verticalCenter
        width: Math.min(1060 * tour.u, tour.width - 192 * tour.u - (mark.visible ? mark.width + 120 * tour.u : 0))
        spacing: 30 * tour.u
        Text {
          textFormat: Text.PlainText
          text: tour.pad2((tour.page.index || 0) + 1)
          color: card.c; font.family: Style.font.family; font.pixelSize: 120 * tour.u; font.bold: true
          opacity: 0.9
        }
        Text {
          width: parent.width; wrapMode: Text.Wrap; textFormat: Text.PlainText
          text: tour.page.item ? (tour.page.item.title || tour.page.item.text) : ""
          color: tour.fg; font.family: Style.font.family; font.pixelSize: 60 * tour.u; font.bold: true; lineHeight: 1.1
        }
        Text {
          width: parent.width; wrapMode: Text.Wrap; textFormat: Text.PlainText
          visible: text.length > 0
          text: tour.page.item && tour.page.item.title ? tour.page.item.text : ""
          color: tour.a(tour.fg, 0.82); font.family: Style.font.family; font.pixelSize: 29 * tour.u; lineHeight: 1.35
        }
      }
      // The mark, lit in this highlight's colour.
      Grid {
        id: mark
        visible: tour.width > 1300 * tour.u
        columns: 15; spacing: 4 * tour.u
        anchors.right: parent.right; anchors.rightMargin: 150 * tour.u
        anchors.verticalCenter: parent.verticalCenter
        Repeater {
          model: 225
          Rectangle {
            required property int index
            readonly property int cx: index % 15
            readonly property int cy: Math.floor(index / 15)
            readonly property bool on: Demo.MARK[cy].charAt(cx) === "#"
            readonly property real delay: (cx + cy) / 28 * 0.55
            width: 22 * tour.u; height: width
            color: on ? card.c : tour.a(tour.fg, 0.05)
            opacity: on ? Math.max(0, Math.min(1, (tour.lit - delay) / 0.45)) * 0.95 : 1
          }
        }
      }
    }

    // Two columns of a list
    Row {
      id: listRow
      visible: tour.page.type === "list"
      x: 96 * tour.u; y: 150 * tour.u
      spacing: 80 * tour.u
      readonly property real colW: (tour.width - 192 * tour.u - spacing) / 2
      readonly property real room: tour.height - 150 * tour.u - 175 * tour.u
      Repeater {
        model: tour.page.type === "list" ? tour.page.columns : []
        Column {
          id: col
          required property var modelData
          required property int index
          width: listRow.colW
          spacing: 22 * tour.u
          // Never cut a line: a column that runs long shrinks a little instead.
          scale: implicitHeight > listRow.room ? listRow.room / implicitHeight : 1
          transformOrigin: Item.TopLeft
          Repeater {
            model: col.modelData
            Row {
              id: entry
              required property var modelData
              required property int index
              spacing: 18 * tour.u
              readonly property color c: tour.hue((tour.page.first || 1) + col.index * 100 + index)
              Rectangle { width: 8 * tour.u; height: width; radius: width / 2; color: entry.c; y: 12 * tour.u }
              Column {
                width: listRow.colW - 26 * tour.u
                spacing: 5 * tour.u
                Text {
                  visible: !!entry.modelData.title
                  width: parent.width; wrapMode: Text.Wrap; textFormat: Text.PlainText
                  text: entry.modelData.title || ""
                  color: tour.fg; font.family: Style.font.family; font.pixelSize: 25 * tour.u; font.bold: true
                }
                Text {
                  width: parent.width; wrapMode: Text.Wrap; textFormat: Text.PlainText
                  text: entry.modelData.text
                  color: tour.fg; font.family: Style.font.family; font.pixelSize: 25 * tour.u; lineHeight: 1.2
                }
                Text {
                  visible: !!entry.modelData.note
                  width: parent.width; wrapMode: Text.Wrap; textFormat: Text.PlainText
                  text: entry.modelData.note || ""
                  color: tour.a(tour.fg, 0.62); font.family: Style.font.family; font.pixelSize: 21 * tour.u; font.italic: true; lineHeight: 1.2
                }
                Text {
                  visible: text.length > 0
                  width: parent.width; elide: Text.ElideRight; textFormat: Text.PlainText
                  text: {
                    var m = entry.modelData
                    var by = (m.by || []).map(function (s) { return "@" + s }).join("  ")
                    var prs = m.prs > 1 ? tour.tn("tour.prs", m.prs, "%1 pull requests").arg(m.prs) : ""
                    return by + (by && prs ? "   ·   " : "") + prs
                  }
                  color: entry.c; font.family: Style.font.family; font.pixelSize: 19 * tour.u
                }
              }
            }
          }
        }
      }
    }

    // Thanks
    Column {
      visible: tour.page.type === "thanks"
      x: 96 * tour.u; y: 200 * tour.u
      width: tour.width - 192 * tour.u
      spacing: 36 * tour.u
      Text {
        width: parent.width; wrapMode: Text.Wrap; textFormat: Text.PlainText
        text: tour.release && tour.release.peopleTotal
              ? tour.tn("tour.thanks", tour.release.peopleTotal, "Thanks to the %1 people who made %2").arg(tour.num(tour.release.peopleTotal)).arg(tour.version)
              : tour.t("tour.thanksPlain", "Thanks to everyone who made %1").arg(tour.version)
        color: tour.fg; font.family: Style.font.family; font.pixelSize: 64 * tour.u; font.bold: true
      }
      Flow {
        width: parent.width; spacing: 26 * tour.u
        Repeater {
          model: tour.release ? tour.release.people : []
          Text {
            required property string modelData
            required property int index
            textFormat: Text.PlainText
            text: modelData; color: tour.hue(index)
            font.family: Style.font.family; font.pixelSize: (index < 6 ? 34 : index < 20 ? 27 : 22) * tour.u
            font.bold: index < 6
          }
        }
        Text {
          visible: !!tour.release && tour.release.peopleTotal > tour.release.people.length
          textFormat: Text.PlainText
          text: tour.release ? tour.tn("tour.andMore", tour.release.peopleTotal - tour.release.people.length, "and %1 more").arg(tour.release.peopleTotal - tour.release.people.length) : ""
          color: tour.a(tour.fg, 0.6); font.family: Style.font.family; font.pixelSize: 22 * tour.u
        }
      }
      Text {
        visible: !!(tour.release && tour.release.notes && tour.release.notes.news)
        textFormat: Text.PlainText
        text: tour.t("tour.open", "Enter opens the full release notes: %1").arg(tour.release && tour.release.notes ? tour.release.notes.news.replace(/^https:\/\//, "").replace(/\/$/, "") : "")
        color: tour.accent; font.family: Style.font.family; font.pixelSize: 24 * tour.u
      }
    }
  }

  // ------------------------------------------------------------ where you are
  Item {
    id: progress
    x: 96 * tour.u; width: tour.width - 192 * tour.u
    y: tour.height - 92 * tour.u; height: 40 * tour.u
    readonly property int total: Math.max(1, tour.plan.pages.length)
    Repeater {
      model: {
        // One segment per section, as wide as its pages.
        var out = [], pages = tour.plan.pages
        for (var i = 0; i < pages.length; i++) {
          var p = pages[i], key = p.type === "card" || p.type === "list" ? "s" + p.section : p.type
          if (!out.length || out[out.length - 1].key !== key)
            out.push({ key: key, from: i, to: i, label: p.title || "", c: p.section === undefined ? -1 : p.section })
          else out[out.length - 1].to = i
        }
        return out
      }
      Item {
        id: seg
        required property var modelData
        x: modelData.from / progress.total * progress.width + 3 * tour.u
        width: (modelData.to - modelData.from + 1) / progress.total * progress.width - 6 * tour.u
        height: progress.height
        readonly property bool here: tour.index >= modelData.from && tour.index <= modelData.to
        readonly property color c: modelData.c < 0 ? tour.accent : tour.hue(modelData.c)
        Rectangle { width: parent.width; height: 3 * tour.u; color: tour.a(tour.fg, 0.14) }
        Rectangle {
          height: 3 * tour.u; color: seg.c
          width: tour.index > seg.modelData.to ? seg.width
               : seg.here ? seg.width * (tour.index - seg.modelData.from + 1) / (seg.modelData.to - seg.modelData.from + 1) : 0
          Behavior on width { enabled: !tour.still; NumberAnimation { duration: Style.duration(200); easing.type: Easing.OutCubic } }
        }
        Text {
          y: 14 * tour.u
          visible: seg.modelData.label.length > 0 && seg.width > implicitWidth
          textFormat: Text.PlainText
          text: seg.modelData.label
          color: seg.here ? seg.c : tour.a(tour.fg, 0.45)
          font.family: Style.font.family; font.pixelSize: 17 * tour.u; font.letterSpacing: 1 * tour.u
        }
      }
    }
  }
  Text {
    anchors.right: parent.right; anchors.rightMargin: 96 * tour.u
    y: tour.height - 50 * tour.u
    textFormat: Text.PlainText
    text: tour.t("tour.keys", "← →  move     Tab  next section     Esc  close")
    color: tour.a(tour.fg, 0.4); font.family: Style.font.family; font.pixelSize: 17 * tour.u
  }
}
