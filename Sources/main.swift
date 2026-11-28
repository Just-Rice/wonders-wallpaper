// Wonders Wallpaper — puts a live 3D scene behind the desktop icons.
// Menu-bar app: click the icon for the quick popover; the gallery window has everything.
// Scenes are plain HTML folders (contract: SCENE_API.md).

import AppKit
import SwiftUI

final class AppDelegate: NSObject, NSApplicationDelegate {
    let store = Store()
    let updater = Updater()
    var statusItem: NSStatusItem!
    let popover = NSPopover()
    var gallery: NSWindow?

    func applicationDidFinishLaunching(_ n: Notification) {
        store.start()
        updater.start()

        statusItem = NSStatusBar.system.statusItem(withLength: NSStatusItem.squareLength)
        if let button = statusItem.button {
            let img = NSImage(systemSymbolName: "building.columns", accessibilityDescription: "Wonders Wallpaper")
            img?.isTemplate = true
            button.image = img
            button.action = #selector(togglePopover)
            button.target = self
        }
        popover.behavior = .transient
        popover.animates = true
        let panel = NSHostingController(
            rootView: PopoverView(openGallery: { [weak self] in self?.popover.close(); self?.showGallery() })
                .environmentObject(store).environmentObject(updater))
        // The popover sizes itself from the panel's content. Without this the panel's window came up taller than its
        // place under the menu bar allowed, its top under the menu bar, and grew upwards when something was added.
        panel.sizingOptions = [.preferredContentSize]
        popover.contentViewController = panel

        let wc = NSWorkspace.shared.notificationCenter
        wc.addObserver(self, selector: #selector(sleep), name: NSWorkspace.screensDidSleepNotification, object: nil)
        wc.addObserver(self, selector: #selector(wake), name: NSWorkspace.screensDidWakeNotification, object: nil)
        wc.addObserver(self, selector: #selector(sleep), name: NSWorkspace.sessionDidResignActiveNotification, object: nil)
        wc.addObserver(self, selector: #selector(wake), name: NSWorkspace.sessionDidBecomeActiveNotification, object: nil)
        let dc = DistributedNotificationCenter.default()
        dc.addObserver(self, selector: #selector(sleep), name: .init("com.apple.screenIsLocked"), object: nil)
        dc.addObserver(self, selector: #selector(wake), name: .init("com.apple.screenIsUnlocked"), object: nil)
        dc.addObserver(self, selector: #selector(sleep), name: .init("com.apple.screensaver.didstart"), object: nil)
        dc.addObserver(self, selector: #selector(wake), name: .init("com.apple.screensaver.didstop"), object: nil)
        NotificationCenter.default.addObserver(self, selector: #selector(screensChanged),
                                               name: NSApplication.didChangeScreenParametersNotification, object: nil)
    }

    /// Opening the app again from Finder or Launchpad shows the gallery.
    func applicationShouldHandleReopen(_ sender: NSApplication, hasVisibleWindows flag: Bool) -> Bool {
        showGallery()
        return false
    }

    @objc func togglePopover() {
        guard let button = statusItem.button else { return }
        if popover.isShown { popover.performClose(nil) }
        else {
            store.measureMemory()
            popover.show(relativeTo: button.bounds, of: button, preferredEdge: .minY)
            popover.contentViewController?.view.window?.makeKey()
        }
    }

    func showGallery() {
        if gallery == nil {
            let w = NSWindow(contentRect: NSRect(x: 0, y: 0, width: 980, height: 640),
                             styleMask: [.titled, .closable, .miniaturizable, .resizable, .fullSizeContentView],
                             backing: .buffered, defer: false)
            w.title = "Wonders Wallpaper"
            w.titlebarAppearsTransparent = true
            w.isReleasedWhenClosed = false
            w.contentView = NSHostingView(rootView: GalleryView().environmentObject(store).environmentObject(updater))
            w.center()
            w.setFrameAutosaveName("Gallery")
            gallery = w
        }
        NSApp.activate(ignoringOtherApps: true)
        gallery?.makeKeyAndOrderFront(nil)
    }

    @objc func sleep() { store.systemPaused = true }
    @objc func wake() { store.systemPaused = false }
    @objc func screensChanged() { store.rebuildWindows() }
}

let app = NSApplication.shared
let delegate = AppDelegate()
app.delegate = delegate
app.setActivationPolicy(.accessory)
app.run()
