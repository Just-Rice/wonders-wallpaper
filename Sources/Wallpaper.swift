// Scene discovery and the desktop-level wallpaper windows.

import AppKit
import WebKit

// MARK: - Catalogue

struct SceneInfo {
    let id: String
    let name: String
    let location: String
    let folder: URL
    let entry: String
    var thumbnail: NSImage? {
        for n in ["thumbnail.png", "thumbnail.jpg"] {
            if let img = NSImage(contentsOf: folder.appendingPathComponent(n)) { return img }
        }
        return nil
    }
}

struct CatalogueEntry: Identifiable {
    let id: String
    let name: String
    let place: String
    let symbol: String
    let tint: (Double, Double)     // gradient hues for the placeholder card
}

/// Shown in this order. An entry becomes selectable once a scene folder with its id exists.
let sevenWonders: [CatalogueEntry] = [
    .init(id: "taj-mahal", name: "Taj Mahal", place: "Agra, India", symbol: "building.columns.fill", tint: (0.08, 0.58)),
    .init(id: "great-wall", name: "Great Wall of China", place: "China", symbol: "mountain.2.fill", tint: (0.30, 0.10)),
    .init(id: "petra", name: "Petra", place: "Jordan", symbol: "building.fill", tint: (0.03, 0.08)),
    .init(id: "colosseum", name: "Colosseum", place: "Rome, Italy", symbol: "circle.circle.fill", tint: (0.09, 0.60)),
    .init(id: "chichen-itza", name: "Chichén Itzá", place: "Yucatán, Mexico", symbol: "triangle.fill", tint: (0.33, 0.14)),
    .init(id: "machu-picchu", name: "Machu Picchu", place: "Cusco, Peru", symbol: "mountain.2.fill", tint: (0.38, 0.55)),
    .init(id: "christ-the-redeemer", name: "Christ the Redeemer", place: "Rio de Janeiro, Brazil", symbol: "figure.stand", tint: (0.55, 0.95)),
]

let moreScenes: [CatalogueEntry] = [
    .init(id: "venice", name: "Venice", place: "Italy", symbol: "sailboat.fill", tint: (0.07, 0.75)),
    .init(id: "ha-long-bay", name: "Ha Long Bay", place: "Vietnam", symbol: "water.waves", tint: (0.45, 0.52)),
    .init(id: "yosemite", name: "Yosemite Valley", place: "California", symbol: "mountain.2.fill", tint: (0.33, 0.62)),
    .init(id: "angkor-wat", name: "Angkor Wat", place: "Cambodia", symbol: "sunrise.fill", tint: (0.06, 0.92)),
    .init(id: "koi-pond", name: "Koi Pond", place: "Japanese garden", symbol: "fish.fill", tint: (0.98, 0.35)),
    .init(id: "lighthouse-storm", name: "Lighthouse in a Storm", place: "Open sea", symbol: "cloud.bolt.rain.fill", tint: (0.60, 0.66)),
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
            guard let data = try? Data(contentsOf: dir.appendingPathComponent("scene.json")),
                  let obj = try? JSONSerialization.jsonObject(with: data) as? [String: Any] else { continue }
            let id = (obj["id"] as? String) ?? dir.lastPathComponent
            let entry = (obj["entry"] as? String) ?? "scene.html"
            guard FileManager.default.fileExists(atPath: dir.appendingPathComponent(entry).path) else { continue }
            found[id] = SceneInfo(id: id, name: (obj["name"] as? String) ?? id,
                                  location: (obj["location"] as? String) ?? "", folder: dir, entry: entry)
        }
    }
    return found
}

/// Keeps a copy of the shared libraries next to user scenes so `../shared/three.min.js` resolves there too.
func prepareUserScenesFolder() {
    let fm = FileManager.default
    try? fm.createDirectory(at: appSupportScenes, withIntermediateDirectories: true)
    let dst = appSupportScenes.appendingPathComponent("shared")
    try? fm.removeItem(at: dst)
    try? fm.copyItem(at: bundledScenes.appendingPathComponent("shared"), to: dst)
}

// MARK: - Window

final class WallpaperWindow: NSWindow, WKScriptMessageHandler {
    let web: WKWebView

    init(screen: NSScreen) {
        let config = WKWebViewConfiguration()
        config.suppressesIncrementalRendering = true
        config.mediaTypesRequiringUserActionForPlayback = []   // the scene's generated music may start without a click
        web = WKWebView(frame: NSRect(origin: .zero, size: screen.frame.size), configuration: config)
        web.setValue(false, forKey: "drawsBackground")
        super.init(contentRect: screen.frame, styleMask: .borderless, backing: .buffered, defer: false)
        config.userContentController.add(WeakHandler(self), name: "wallpaper")
        // report script errors from the scene into status.json, so a broken scene can be diagnosed
        let catcher = "window.addEventListener('error',function(e){try{webkit.messageHandlers.wallpaper.postMessage({error:String(e.message),file:String(e.filename||''),line:e.lineno||0,col:e.colno||0});}catch(_){}});"
        config.userContentController.addUserScript(WKUserScript(source: catcher, injectionTime: .atDocumentStart, forMainFrameOnly: true))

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

    /// hour: "-1" follows the clock, a number is a clock hour, a name (dawn, noon, golden...) is worked out by the scene.
    /// season: "auto" (by the date at the scene's place) or spring, summer, autumn, winter.
    func load(_ scene: SceneInfo, mode: String, fps: Int, speed: Double, hour: String, season: String, audio: Bool, volume: Double) {
        var comps = URLComponents(url: scene.folder.appendingPathComponent(scene.entry), resolvingAgainstBaseURL: false)!
        comps.queryItems = [.init(name: "mode", value: mode), .init(name: "fps", value: String(fps)),
                            .init(name: "speed", value: String(speed)), .init(name: "hour", value: hour), .init(name: "season", value: season),
                            .init(name: "audio", value: audio ? "1" : "0"), .init(name: "vol", value: String(volume))]
        web.loadFileURL(comps.url!, allowingReadAccessTo: scene.folder.deletingLastPathComponent())
    }

    func call(_ js: String) {
        web.evaluateJavaScript("window.WallpaperScene && window.WallpaperScene.\(js)", completionHandler: nil)
    }

    /// Process ids of the WebKit helpers drawing this window, for the memory readout.
    var helperPIDs: [pid_t] {
        ["_webProcessIdentifier", "_gpuProcessIdentifier"].compactMap { key in
            guard web.responds(to: NSSelectorFromString(key)) else { return nil }
            return (web.value(forKey: key) as? NSNumber).map { pid_t($0.int32Value) }
        }.filter { $0 > 0 }
    }

    /// The scene reports its state (ready, audio running); kept in status.json for troubleshooting.
    func userContentController(_ c: WKUserContentController, didReceive message: WKScriptMessage) {
        guard let body = message.body as? [String: Any], JSONSerialization.isValidJSONObject(body),
              let data = try? JSONSerialization.data(withJSONObject: body) else { return }
        try? data.write(to: appSupportScenes.deletingLastPathComponent().appendingPathComponent("status.json"))
    }
}

/// Breaks the retain cycle between WKUserContentController and the window.
final class WeakHandler: NSObject, WKScriptMessageHandler {
    weak var target: WKScriptMessageHandler?
    init(_ t: WKScriptMessageHandler) { target = t }
    func userContentController(_ c: WKUserContentController, didReceive m: WKScriptMessage) {
        target?.userContentController(c, didReceive: m)
    }
}

func physFootprint(_ pid: pid_t) -> UInt64 {
    var info = rusage_info_v4()
    let r = withUnsafeMutablePointer(to: &info) {
        $0.withMemoryRebound(to: rusage_info_t?.self, capacity: 1) { proc_pid_rusage(pid, RUSAGE_INFO_V4, $0) }
    }
    return r == 0 ? info.ri_phys_footprint : 0
}
