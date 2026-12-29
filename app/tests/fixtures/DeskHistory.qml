import QtQuick
import QtQuick.Controls

// Synthetic, direct edits. This is independent of the forum and its explicit send command.
ApplicationWindow {
    id: desk
    width: 560
    height: 294
    visible: true
    color: "#f5f6f3"
    title: "Arrivals"
    property string mode: "shared"
    property int owner: 0
    readonly property var names: ["Mina", "Owen", "Nora", "Leon", "Ella"]
    property var values: ["Desk 2", "Desk 24", "Desk 2", "Desk 18", ""]
    readonly property bool separate: mode === "cached"

    function field() {
        return hosts.itemAt(separate ? owner : 0).item
    }
    function choose(i) {
        if (i !== owner) {
            if (mode === "rebuild")
                hosts.itemAt(0).active = false
            owner = i
            if (mode === "rebuild")
                hosts.itemAt(0).active = true
            else if (!separate) {
                if (mode === "blank")
                    field().text = ""
                field().text = values[i]
            }
        }
        field().forceActiveFocus()
        field().cursorPosition = field().length
    }
    function save(text) {
        const next = values.slice()
        next[owner] = text
        values = next
    }
    function snapshot() {
        const box = field()
        return JSON.stringify({owner, values, field: box.text, focus: box.activeFocus,
                               undo: box.canUndo, redo: box.canRedo,
                               displayed: line.text, person: guest.text})
    }

    Text {
        x: 24
        y: 22
        text: "Arrival desk"
        font.pixelSize: 25
        font.weight: Font.DemiBold
        color: "#163633"
    }
    Repeater {
        model: desk.names.length
        delegate: Button {
            required property int index
            x: 24 + index * 104
            y: 73
            width: 96
            height: 46
            text: desk.names[index]
            highlighted: index === desk.owner
            onClicked: desk.choose(index)
        }
    }
    Text {
        x: 24
        y: 147
        text: "Assignment for " + desk.names[desk.owner]
        font.pixelSize: 16
        color: "#173b33"
    }
    Repeater {
        id: hosts
        model: desk.separate ? desk.names.length : 1
        delegate: Loader {
            id: host
            required property int index
            visible: !desk.separate || desk.owner === index
            x: 24
            y: 175
            width: 512
            height: 54
            sourceComponent: TextField {
                Component.onCompleted: text = desk.values[desk.separate ? host.index : desk.owner]
                leftPadding: 14
                font.pixelSize: 22
                placeholderText: "Unassigned"
                onTextEdited: desk.save(text)
            }
        }
    }
    Text {
        x: 24
        y: 242
        text: "Changes appear on the welcome display as you type."
        font.pixelSize: 14
        color: "#50655d"
    }
    Window {
        width: 470
        height: 238
        visible: true
        color: "#143c36"
        title: "Welcome"
        Text {
            id: guest
            anchors.horizontalCenter: parent.horizontalCenter
            y: 48
            font.pixelSize: 26
            color: "#bfdfd3"
            text: "Welcome, " + desk.names[desk.owner]
        }
        Text {
            id: line
            anchors.horizontalCenter: parent.horizontalCenter
            y: 93
            font.pixelSize: 56
            font.weight: Font.DemiBold
            color: "#faf6dc"
            text: desk.values[desk.owner] || "Unassigned"
        }
    }
}
