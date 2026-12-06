import QtQuick
import Quickshell
import Quickshell.Io
import Quickshell.Wayland
import qs.Commons
import qs.Commons as Commons
import "party/components"
import "party/Demo.js" as Demo
import "party/Model.js" as Model

ShellRoot {
  id: root
  property var times: []
  property int i: 0
  property var data: null
  property bool tourMode: false
  Commons.Translations { id: strings; directory: Qt.resolvedUrl("party/i18n") }
  FileView { id: df; path: "@DATA@"; blockLoading: true }
  PanelWindow {
    anchors { top: true; bottom: true; left: true; right: true }
    exclusionMode: ExclusionMode.Ignore
    WlrLayershell.layer: WlrLayer.Overlay
    color: "black"
    Item {
      id: shot
      anchors.fill: parent
      Rectangle { anchors.fill: parent; color: Commons.Color.background }
      Image { id: bgImg; anchors.fill: parent; source: "@BG@" ? "file://@BG@" : ""; fillMode: Image.PreserveAspectCrop; asynchronous: false }
      Stage { id: stage; anchors.fill: parent; strings: strings; visible: !root.tourMode }
      Tour { id: tour; anchors.fill: parent; strings: strings; still: true; visible: root.tourMode; hues: stage.pal.hues }
    }
  }
  Timer {
    interval: 400; running: true
    onTriggered: {
      root.data = Model.clean(JSON.parse(df.text()), "")
      var spec = "@TIMES@"
      if (spec.indexOf("tour") === 0) {
        root.tourMode = true
        tour.begin(root.data)
        var rest = spec.slice(4).replace(/^:/, "")
        if (rest === "all" || rest === "") { for (var q = 0; q < tour.plan.pages.length; q++) root.times.push(q) }
        else root.times = rest.split(",").map(Number)
      } else if (spec === "video") { for (var f = 0; f < Math.ceil(Demo.LENGTH * 60); f++) root.times.push(f / 60) }
      else root.times = spec.split(",").map(Number)
      step.start()
    }
  }
  Timer {
    id: step; interval: 1; repeat: false
    onTriggered: {
      if (root.i >= root.times.length) { console.log("LOOK_DONE " + root.i); Qt.quit(); return }
      if (root.tourMode) tour.showPage(root.times[root.i]); else stage.show(root.data, root.times[root.i])
      grabLater.start()
    }
  }
  Timer {
    id: grabLater; interval: 40
    onTriggered: shot.grabToImage(function (r) {
      var n = String(root.i); while (n.length < 5) n = "0" + n
      r.saveToFile("@OUT@/f" + n + ".png"); root.i++; step.start()
    })
  }
}
