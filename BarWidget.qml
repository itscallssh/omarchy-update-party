import QtQuick
import qs.Commons
import qs.Commons as Commons
import qs.Ui

// Update Party in the bar: a party popper that plays the party for the
// Omarchy you are running. The service does the rest, bar or no bar.
BarWidget {
  id: root
  moduleName: "io.github.itscallssh.party"
  implicitWidth: button.implicitWidth
  implicitHeight: button.implicitHeight

  Commons.Translations { id: strings; directory: Qt.resolvedUrl("i18n") }

  readonly property var service: bar && bar.shell && typeof bar.shell.serviceFor === "function" ? bar.shell.serviceFor(moduleName) : null
  onSettingsChanged: if (service && service.configure) service.configure(settings)
  onServiceChanged: if (service && service.configure) service.configure(settings)

  WidgetButton {
    id: button
    anchors.fill: parent
    bar: root.bar
    text: "\u{F1056}"
    tooltipText: root.service && root.service.current ? strings.t("bar.tooltip").arg(root.service.current) : strings.t("bar.tooltipPlain")
    onPressed: function (mouseButton) {
      if (!root.service) return
      if (mouseButton === Qt.RightButton) root.service.news(); else root.service.manualPlay()
    }
  }
}
