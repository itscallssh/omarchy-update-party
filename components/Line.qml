import QtQuick
import qs.Commons

// One line of the demo's type, placed by a spec from Demo.texts().
Text {
  id: line
  property var spec: null
  property Item host: null
  readonly property real unit: host ? host.height / 1080 : 1

  visible: !!spec && spec.alpha > 0.002
  textFormat: Text.PlainText
  text: spec ? spec.text : ""
  opacity: spec ? spec.alpha : 0
  color: host && spec ? host.colorFor(spec.color) : "white"
  font.family: Style.font.family
  font.pixelSize: Math.max(1, Math.round((spec ? spec.size : 0.02) * (host ? host.height : 1080)))
  font.bold: !!(spec && spec.bold)
  font.letterSpacing: spec && spec.spacing ? spec.spacing * unit : 0
  horizontalAlignment: Text.AlignHCenter
  // Long headlines shrink to fit the screen.
  readonly property real room: host ? host.width * (spec && spec.room ? spec.room : 0.88) : 1000
  scale: implicitWidth > room ? room / implicitWidth : 1
  x: host && spec ? spec.x * host.width - implicitWidth / 2 + (spec.dx || 0) * unit : 0
  y: host && spec ? spec.y * host.height - implicitHeight / 2 + (spec.dy || 0) * unit : 0
}
