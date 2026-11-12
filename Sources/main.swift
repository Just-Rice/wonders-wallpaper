// Wonders Wallpaper — puts a live 3D scene behind the desktop icons.
// Menu-bar only app (LSUIElement). One borderless WKWebView window per display,
// at desktop window level, ignoring the mouse. Scenes are plain HTML folders:
//   <Scenes>/<id>/scene.json + scene.html   (contract: SCENE_API.md)
// Scenes are read from the app bundle and from
//   ~/Library/Application Support/Wonders Wallpaper/Scenes   (overrides by id)

import AppKit
import WebKit
import ServiceManagement

// MARK: - Catalogue

struct SceneInfo {
    let id: String
    let name: String
    let location: String
    let folder: URL
    let entry: String
}

/// The seven wonders, in menu order. A wonder is selectable once a scene folder with its id exists.
let wonders: [(id: String, name: String)] = [
    ("taj-mahal", "Taj Mahal"),
    ("great-wall", "Great Wall of China"),
    ("petra", "Petra"),
    ("colosseum", "Colosseum"),
    ("chichen-itza", "Chichén Itzá"),
    ("machu-picchu", "Machu Picchu"),
    ("christ-the-redeemer", "Christ the Redeemer"),
]

let appSupportScenes: URL = {
    let base = FileManager.default.urls(for: .applicationSupportDirectory, in: .userDomainMask)[0]
    return base.appendingPathComponent("Wonders Wallpaper/Scenes", isDirectory: true)
}()

let bundledScenes: URL = Bundle.main.resourceURL!.appendingPathComponent("Scenes", isDirectory: true)

func loadScenes() -> [String: SceneInfo] {
    var found: [String: SceneInfo] = [:]
    for root in [bundledScenes, appSupportScenes] {   // later roots override earlier ones
        guard let dirs = try? FileManager.default.contentsOfDirectory(at: root, includingPropertiesForKeys: nil) else { continue }
        for dir in dirs {
            let manifest = dir.appendingPathComponent("scene.json")
            guard let data = try? Data(contentsOf: manifest),
                  let obj = try? JSONSerialization.jsonObject(with: data) as? [String: Any] else { continue }
            let id = (obj["id"] as? String) ?? dir.lastPathComponent
            let entry = (obj["entry"] as? String) ?? "scene.html"
            guard FileManager.default.fileExists(atPath: dir.appendingPathComponent(entry).path) else { continue }
            found[id] = SceneInfo(id: id,
                                  name: (obj["name"] as? String) ?? id,
                                  location: (obj["location"] as? String) ?? "",
                                  folder: dir, entry: entry)
        }
    }
    return found
}

/// Keeps a copy of the shared libraries next to user scenes so `../shared/three.min.js` resolves there too.
func prepareUserScenesFolder() {
    let fm = FileManager.default
    try? fm.createDirectory(at: appSupportScenes, withIntermediateDirectories: true)
    let src = bundledScenes.appendingPathComponent("shared")
    let dst = appSupportScenes.appendingPathComponent("shared")
    try? fm.removeItem(at: dst)
    try? fm.copyItem(at: src, to: dst)
}

// MARK: - Settings

enum Mode: String, CaseIterable {
    case live, loop, still
    var title: String {
        switch self {
        case .live: return "Live (follows your clock)"
        case .loop: return "One-minute loop"
        case .still: return "Still (light changes through the day)"
        }
    }
}

final class Settings {
    private let d = UserDefaults.standard
    init() {
        d.register(defaults: ["scene": "taj-mahal", "mode": Mode.live.rawValue, "fps": 30,
                              "speed": 1.0, "allDisplays": false, "pauseWhenCovered": true])
    }
    var scene: String { get { d.string(forKey: "scene")! } set { d.set(newValue, forKey: "scene") } }
    var mode: Mode { get { Mode(rawValue: d.string(forKey: "mode")!) ?? .live } set { d.set(newValue.rawValue, forKey: "mode") } }
    var fps: Int { get { d.integer(forKey: "fps") } set { d.set(newValue, forKey: "fps") } }
    var speed: Double { get { d.double(forKey: "speed") } set { d.set(newValue, forKey: "speed") } }
    var allDisplays: Bool { get { d.bool(forKey: "allDisplays") } set { d.set(newValue, forKey: "allDisplays") } }
    var pauseWhenCovered: Bool { get { d.bool(forKey: "pauseWhenCovered") } set { d.set(newValue, forKey: "pauseWhenCovered") } }
}

// MARK: - Wallpaper window

final class WallpaperWindow: NSWindow, WKScriptMessageHandler {
    let web: WKWebView
    let screenRef: NSScreen

    init(screen: NSScreen) {
        screenRef = screen
        let config = WKWebViewConfiguration()
        config.suppressesIncrementalRendering = true
        config.mediaTypesRequiringUserActionForPlayback = .all
        web = WKWebView(frame: NSRect(origin: .zero, size: screen.frame.size), configuration: config)
        web.setValue(false, forKey: "drawsBackground")
        super.init(contentRect: screen.frame, styleMask: .borderless, backing: .buffered, defer: false)
        config.userContentController.add(WeakHandler(self), name: "wallpaper")

        level = NSWindow.Level(rawValue: Int(CGWindowLevelForKey(.desktopWindow)))
        collectionBehavior = [.canJoinAllSpaces, .stationary, .ignoresCycle, .fullScreenNone]
        ignoresMouseEvents = true
        isOpaque = true
        backgroundColor = NSColor(red: 0.04, green: 0.06, blue: 0.13, alpha: 1)
        hasShadow = false
        isReleasedWhenClosed = false
        web.autoresizingMask = [.width, .height]
        contentView = web
        setFrame(screen.frame, display: true)
    }

    override var canBecomeKey: Bool { false }
    override var canBecomeMain: Bool { false }

    func load(_ scene: SceneInfo, root: URL, settings: Settings) {
        var comps = URLComponents(url: scene.folder.appendingPathComponent(scene.entry), resolvingAgainstBaseURL: false)!
        comps.queryItems = [
            URLQueryItem(name: "mode", value: settings.mode.rawValue),
            URLQueryItem(name: "fps", value: String(settings.fps)),
            URLQueryItem(name: "speed", value: String(settings.speed)),
        ]
        web.loadFileURL(comps.url!, allowingReadAccessTo: root)
    }

    func call(_ js: String) {
        web.evaluateJavaScript("window.WallpaperScene && window.WallpaperScene.\(js)", completionHandler: nil)
    }

    func userContentController(_ c: WKUserContentController, didReceive message: WKScriptMessage) {}
}

/// Breaks the retain cycle between WKUserContentController and the window.
final class WeakHandler: NSObject, WKScriptMessageHandler {
    weak var target: WKScriptMessageHandler?
    init(_ t: WKScriptMessageHandler) { target = t }
    func userContentController(_ c: WKUserContentController, didReceive m: WKScriptMessage) {
        target?.userContentController(c, didReceive: m)
    }
}

// MARK: - App

final class AppDelegate: NSObject, NSApplicationDelegate, NSMenuDelegate {
    let settings = Settings()
    var scenes: [String: SceneInfo] = [:]
    var windows: [WallpaperWindow] = []
    var statusItem: NSStatusItem!
    var userPaused = false
    var systemPaused = false   // screen asleep, locked or screensaver

    func applicationDidFinishLaunching(_ n: Notification) {
        prepareUserScenesFolder()
        scenes = loadScenes()
        if scenes[settings.scene] == nil, let first = wonders.first(where: { scenes[$0.id] != nil }) {
            settings.scene = first.id
        }

        statusItem = NSStatusBar.system.statusItem(withLength: NSStatusItem.variableLength)
        if let img = NSImage(systemSymbolName: "building.columns", accessibilityDescription: "Wonders Wallpaper") {
            img.isTemplate = true
            statusItem.button?.image = img
        } else {
            statusItem.button?.title = "Wonders"
        }
        let menu = NSMenu()
        menu.delegate = self
        statusItem.menu = menu

        rebuildWindows()

        let nc = NotificationCenter.default
        nc.addObserver(self, selector: #selector(screensChanged), name: NSApplication.didChangeScreenParametersNotification, object: nil)
        let wc = NSWorkspace.shared.notificationCenter
        wc.addObserver(self, selector: #selector(systemSleep), name: NSWorkspace.screensDidSleepNotification, object: nil)
        wc.addObserver(self, selector: #selector(systemWake), name: NSWorkspace.screensDidWakeNotification, object: nil)
        wc.addObserver(self, selector: #selector(systemSleep), name: NSWorkspace.sessionDidResignActiveNotification, object: nil)
        wc.addObserver(self, selector: #selector(systemWake), name: NSWorkspace.sessionDidBecomeActiveNotification, object: nil)
        let dc = DistributedNotificationCenter.default()
        dc.addObserver(self, selector: #selector(systemSleep), name: .init("com.apple.screenIsLocked"), object: nil)
        dc.addObserver(self, selector: #selector(systemWake), name: .init("com.apple.screenIsUnlocked"), object: nil)
        dc.addObserver(self, selector: #selector(systemSleep), name: .init("com.apple.screensaver.didstart"), object: nil)
        dc.addObserver(self, selector: #selector(systemWake), name: .init("com.apple.screensaver.didstop"), object: nil)
    }

    // MARK: Windows

    func rebuildWindows() {
        windows.forEach { $0.orderOut(nil); $0.close() }
        windows.removeAll()
        guard let scene = scenes[settings.scene] else { return }
        let screens = settings.allDisplays ? NSScreen.screens : [NSScreen.screens[0]]   // the display with the menu bar
        for s in screens {
            let w = WallpaperWindow(screen: s)
            NotificationCenter.default.addObserver(self, selector: #selector(occlusionChanged(_:)),
                                                   name: NSWindow.didChangeOcclusionStateNotification, object: w)
            w.load(scene, root: scene.folder.deletingLastPathComponent(), settings: settings)
            w.orderBack(nil)
            windows.append(w)
        }
    }

    func applyPause() {
        for w in windows {
            let covered = settings.pauseWhenCovered && !w.occlusionState.contains(.visible)
            w.call("setPaused(\(userPaused || systemPaused || covered))")
        }
    }

    @objc func occlusionChanged(_ n: Notification) { applyPause() }
    @objc func screensChanged() { rebuildWindows() }
    @objc func systemSleep() { systemPaused = true; applyPause() }
    @objc func systemWake() { systemPaused = false; applyPause() }

    // MARK: Menu

    func menuNeedsUpdate(_ menu: NSMenu) {
        menu.removeAllItems()
        scenes = loadScenes()

        let head = NSMenuItem(title: "Wonders Wallpaper", action: nil, keyEquivalent: "")
        head.isEnabled = false
        menu.addItem(head)
        menu.addItem(.separator())

        let wonderMenu = NSMenu()
        var listed = Set<String>()
        for w in wonders {
            listed.insert(w.id)
            let available = scenes[w.id] != nil
            let item = NSMenuItem(title: available ? w.name : "\(w.name) — coming soon",
                                  action: available ? #selector(pickScene(_:)) : nil, keyEquivalent: "")
            item.representedObject = w.id
            item.target = self
            item.isEnabled = available
            item.state = settings.scene == w.id ? .on : .off
            wonderMenu.addItem(item)
        }
        let extras = scenes.values.filter { !listed.contains($0.id) && $0.id != "shared" }.sorted { $0.name < $1.name }
        if !extras.isEmpty {
            wonderMenu.addItem(.separator())
            for s in extras {
                let item = NSMenuItem(title: s.name, action: #selector(pickScene(_:)), keyEquivalent: "")
                item.representedObject = s.id
                item.target = self
                item.state = settings.scene == s.id ? .on : .off
                wonderMenu.addItem(item)
            }
        }
        addSubmenu(menu, "Wonder", wonderMenu)

        let modeMenu = NSMenu()
        for m in Mode.allCases {
            let item = NSMenuItem(title: m.title, action: #selector(pickMode(_:)), keyEquivalent: "")
            item.representedObject = m.rawValue
            item.target = self
            item.state = settings.mode == m ? .on : .off
            modeMenu.addItem(item)
        }
        addSubmenu(menu, "Mode", modeMenu)

        let fpsMenu = NSMenu()
        for f in [15, 30, 60] {
            let item = NSMenuItem(title: "\(f) frames a second", action: #selector(pickFPS(_:)), keyEquivalent: "")
            item.tag = f
            item.target = self
            item.state = settings.fps == f ? .on : .off
            fpsMenu.addItem(item)
        }
        addSubmenu(menu, "Frame rate", fpsMenu)

        let speedMenu = NSMenu()
        for (title, v) in [("Real time", 1.0), ("One day per hour", 24.0), ("One day per minute", 1440.0)] {
            let item = NSMenuItem(title: title, action: #selector(pickSpeed(_:)), keyEquivalent: "")
            item.representedObject = v
            item.target = self
            item.state = settings.speed == v ? .on : .off
            speedMenu.addItem(item)
        }
        addSubmenu(menu, "Clock", speedMenu)

        menu.addItem(.separator())
        menu.addItem(toggle(userPaused ? "Resume" : "Pause", #selector(togglePause), state: false))
        menu.addItem(toggle("Pause when windows cover the desktop", #selector(togglePauseCovered), state: settings.pauseWhenCovered))
        menu.addItem(toggle("Show on all displays", #selector(toggleAllDisplays), state: settings.allDisplays))
        menu.addItem(toggle("Open at login", #selector(toggleLogin), state: SMAppService.mainApp.status == .enabled))
        menu.addItem(.separator())
        menu.addItem(toggle("Reload scene", #selector(reload), state: false))
        menu.addItem(toggle("Open scenes folder", #selector(openScenes), state: false))
        menu.addItem(.separator())
        let quit = NSMenuItem(title: "Quit Wonders Wallpaper", action: #selector(NSApplication.terminate(_:)), keyEquivalent: "q")
        menu.addItem(quit)
    }

    func addSubmenu(_ menu: NSMenu, _ title: String, _ sub: NSMenu) {
        let item = NSMenuItem(title: title, action: nil, keyEquivalent: "")
        item.submenu = sub
        menu.addItem(item)
    }

    func toggle(_ title: String, _ sel: Selector, state: Bool) -> NSMenuItem {
        let item = NSMenuItem(title: title, action: sel, keyEquivalent: "")
        item.target = self
        item.state = state ? .on : .off
        return item
    }

    @objc func pickScene(_ s: NSMenuItem) { settings.scene = s.representedObject as! String; rebuildWindows() }
    @objc func pickMode(_ s: NSMenuItem) {
        settings.mode = Mode(rawValue: s.representedObject as! String)!
        windows.forEach { $0.call("setMode('\(settings.mode.rawValue)')") }
    }
    @objc func pickFPS(_ s: NSMenuItem) { settings.fps = s.tag; windows.forEach { $0.call("setFPS(\(s.tag))") } }
    @objc func pickSpeed(_ s: NSMenuItem) {
        settings.speed = s.representedObject as! Double
        windows.forEach { $0.call("setSpeed(\(settings.speed))") }
    }
    @objc func togglePause() { userPaused.toggle(); applyPause() }
    @objc func togglePauseCovered() { settings.pauseWhenCovered.toggle(); applyPause() }
    @objc func toggleAllDisplays() { settings.allDisplays.toggle(); rebuildWindows() }
    @objc func reload() { scenes = loadScenes(); rebuildWindows() }
    @objc func openScenes() { NSWorkspace.shared.open(appSupportScenes) }
    @objc func toggleLogin() {
        do {
            if SMAppService.mainApp.status == .enabled { try SMAppService.mainApp.unregister() }
            else { try SMAppService.mainApp.register() }
        } catch {
            let a = NSAlert()
            a.messageText = "Could not change the login setting"
            a.informativeText = "\(error.localizedDescription)\n\nMove Wonders Wallpaper into Applications and try again, or add it under System Settings › General › Login Items."
            NSApp.activate(ignoringOtherApps: true)
            a.runModal()
        }
    }
}

let app = NSApplication.shared
let delegate = AppDelegate()
app.delegate = delegate
app.setActivationPolicy(.accessory)
app.run()
