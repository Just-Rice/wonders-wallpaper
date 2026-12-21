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

/// Where a scene is loaded from and how, kept so the window can load it again after unloading it.
struct SceneLoad {
    let scene: SceneInfo
    var mode: String, fps: Int, speed: Double, hour: String, season: String, audio: Bool, volume: Double
}

final class WallpaperWindow: NSWindow, WKScriptMessageHandler {
    /// The page showing the scene; nil while the scene is unloaded (see free()).
    private(set) var web: WKWebView?
    /// While the scene is unloaded: a page that plays the music alone (scene.html?only=audio, a quarter of the memory).
    private(set) var musicPage: WKWebView?
    /// The scene page being unloaded, kept playing the music until the music page has taken it over.
    private(set) var outgoing: WKWebView?
    /// The scene page being loaded again, under the still until it has drawn.
    private(set) var loading: WKWebView?
    /// Whichever page is playing the music now.
    private var musicOwner: WKWebView?
    /// The last frame, shown while the scene is unloaded and as it comes back.
    private var still: NSImageView?
    private let host = NSView()
    private var lastLoad: SceneLoad?
    var isFreed: Bool { web == nil }
    /// Waits out the grace time before free() (see Store.applyPause).
    var freeTimer: Timer?
    /// Called after a page was unloaded, loaded or took over the music, so the app can bring pause, sound and unloading
    /// in line with what is on screen now (the desktop may have been covered or uncovered meanwhile).
    var onState: (() -> Void)?
    private func changed() { DispatchQueue.main.async { [weak self] in self?.onState?() } }

    init(screen: NSScreen) {
        super.init(contentRect: screen.frame, styleMask: .borderless, backing: .buffered, defer: false)
        level = NSWindow.Level(rawValue: Int(CGWindowLevelForKey(.desktopWindow)))
        collectionBehavior = [.canJoinAllSpaces, .stationary, .ignoresCycle, .fullScreenNone]
        ignoresMouseEvents = true
        isOpaque = true
        backgroundColor = NSColor(red: 0.04, green: 0.06, blue: 0.13, alpha: 1)
        hasShadow = false
        isReleasedWhenClosed = false
        host.frame = NSRect(origin: .zero, size: screen.frame.size)
        host.autoresizingMask = [.width, .height]
        host.wantsLayer = true
        contentView = host
        setFrame(screen.frame, display: true)
        web = makeWeb()
        host.addSubview(web!)
    }

    private func makeWeb() -> WKWebView {
        let config = WKWebViewConfiguration()
        config.suppressesIncrementalRendering = true
        config.mediaTypesRequiringUserActionForPlayback = []   // the scene's generated music may start without a click
        config.userContentController.add(WeakHandler(self), name: "wallpaper")
        // report script errors from the scene into status.json, so a broken scene can be diagnosed
        let catcher = "window.addEventListener('error',function(e){try{webkit.messageHandlers.wallpaper.postMessage({error:String(e.message),file:String(e.filename||''),line:e.lineno||0,col:e.colno||0});}catch(_){}});"
        config.userContentController.addUserScript(WKUserScript(source: catcher, injectionTime: .atDocumentStart, forMainFrameOnly: true))
        let w = WKWebView(frame: host.bounds, configuration: config)
        w.setValue(false, forKey: "drawsBackground")
        w.autoresizingMask = [.width, .height]
        return w
    }

    /// Take a page away and end its WebKit process now, not whenever the last reference to it goes: a page still referred
    /// to somewhere kept its process, and all of the scene's memory, alive (found with tools/covertest).
    private func shut(_ v: WKWebView?) {
        guard let v else { return }
        v.removeFromSuperview()
        let close = NSSelectorFromString("_close")
        if v.responds(to: close) { v.perform(close) } else { v.loadHTMLString("", baseURL: nil) }
    }

    /// Put a page under the still (if one is shown), so it runs but isn't seen until the still fades.
    private func addUnderStill(_ v: NSView) {
        if let still { host.addSubview(v, positioned: .below, relativeTo: still) } else { host.addSubview(v) }
    }

    override var canBecomeKey: Bool { false }
    override var canBecomeMain: Bool { false }

    /// hour: "-1" follows the clock, a number is a clock hour, a name (dawn, noon, golden...) is worked out by the scene.
    /// season: "auto" (by the date at the scene's place) or spring, summer, autumn, winter.
    func load(_ scene: SceneInfo, mode: String, fps: Int, speed: Double, hour: String, season: String, audio: Bool, volume: Double) {
        let l = SceneLoad(scene: scene, mode: mode, fps: fps, speed: speed, hour: hour, season: season, audio: audio, volume: volume)
        lastLoad = l
        if let web { open(l, in: web); musicOwner = audio ? web : nil }
    }

    private func open(_ l: SceneLoad, in view: WKWebView, volume: Double? = nil, audioOnly: Bool = false) {
        var comps = URLComponents(url: l.scene.folder.appendingPathComponent(l.scene.entry), resolvingAgainstBaseURL: false)!
        comps.queryItems = [.init(name: "mode", value: l.mode), .init(name: "fps", value: String(l.fps)),
                            .init(name: "speed", value: String(l.speed)), .init(name: "hour", value: l.hour), .init(name: "season", value: l.season),
                            .init(name: "audio", value: l.audio ? "1" : "0"), .init(name: "vol", value: String(volume ?? l.volume))]
        if audioOnly { comps.queryItems!.append(.init(name: "only", value: "audio")) }
        view.loadFileURL(comps.url!, allowingReadAccessTo: l.scene.folder.deletingLastPathComponent())
    }

    private func run(_ js: String, on view: WKWebView?) {
        view?.evaluateJavaScript("window.WallpaperScene && window.WallpaperScene.\(js)", completionHandler: nil)
    }

    /// To the scene; and to the music page, whose birds and crickets follow the time of day too.
    func call(_ js: String) { run(js, on: web); run(js, on: musicPage) }

    /// For the music: the page playing it, which while the scene is unloaded is the music page.
    func callMusic(_ js: String) { run(js, on: musicOwner) }

    func setVolume(_ v: Double) {
        lastLoad?.volume = v
        // turned up from silence while the scene is unloaded: nothing is playing yet, so start the music on its own
        if v > 0, musicOwner == nil, web == nil, loading == nil, let l = lastLoad, l.audio {
            let m = makeWeb()
            addUnderStill(m)
            musicPage = m
            musicOwner = m
            open(l, in: m, audioOnly: true)
            changed()
        }
        run("setVolume(\(v))", on: musicOwner)
    }

    // MARK: unloading while covered (0.6.0)

    /// Unload the scene to give its memory back: show its last frame in its place and close the page. If the page plays
    /// the music (keepMusic), a music-only page is started first and takes the music over in a crossfade.
    func free(keepMusic: Bool) {
        guard let page = web, loading == nil, outgoing == nil else { return }
        let width = Int(frame.width)
        page.evaluateJavaScript("window.WallpaperScene && WallpaperScene.snapshot ? WallpaperScene.snapshot(\(width)) : null") { [weak self, page] v, _ in
            guard let self, self.web === page else { return }
            if let s = v as? String, let comma = s.firstIndex(of: ","),
               let data = Data(base64Encoded: String(s[s.index(after: comma)...])), let img = NSImage(data: data) {
                self.showStill(img)
            }
            self.web = nil
            if keepMusic, self.musicOwner === page, let l = self.lastLoad {
                self.outgoing = page
                let m = self.makeWeb()
                self.addUnderStill(m)
                self.musicPage = m
                self.open(l, in: m, volume: 0, audioOnly: true)
                // a music page that never says it has started: stop waiting, the scene's memory matters more
                DispatchQueue.main.asyncAfter(deadline: .now() + 20) { [weak self, weak page] in
                    guard let self, let page, self.outgoing === page else { return }
                    self.handOverMusic()
                }
            } else {
                if self.musicOwner === page { self.musicOwner = nil }
                self.shut(page)
            }
            self.changed()
        }
    }

    /// The music page is playing (silently): crossfade the music to it and close the scene page.
    private func handOverMusic() {
        guard let old = outgoing, let m = musicPage else { return }
        outgoing = nil
        run("setVolume(\(lastLoad?.volume ?? 0.35))", on: m)
        run("setVolume(0)", on: old)
        musicOwner = m
        changed()
        DispatchQueue.main.asyncAfter(deadline: .now() + 3) { [weak self] in self?.shut(old); self?.changed() }
    }

    private func showStill(_ img: NSImage) {
        still?.removeFromSuperview()
        let v = NSImageView(frame: host.bounds)
        v.image = img
        v.imageScaling = .scaleAxesIndependently
        v.autoresizingMask = [.width, .height]
        v.wantsLayer = true
        host.addSubview(v)
        still = v
    }

    /// Load the scene again (with the settings as they are now) behind the still; when its first frame is drawn, fade the
    /// still away and hand the music back.
    func restore(_ l: SceneLoad) {
        guard web == nil, loading == nil else { return }
        lastLoad = l
        // uncovered again before the music page had taken over: the scene page is still there, show it again
        if let old = outgoing {
            outgoing = nil
            shut(musicPage); musicPage = nil
            web = old
            fadeStill()
            changed()
            return
        }
        let page = makeWeb()
        addUnderStill(page)
        loading = page
        // with the music page playing, the new page starts silent and takes the music over once it is ready
        open(l, in: page, volume: musicOwner != nil ? 0 : nil)
        // if the page never says it is ready (a broken scene), show it anyway after 20 s
        DispatchQueue.main.asyncAfter(deadline: .now() + 20) { [weak self, weak page] in
            guard let self, let page, self.loading === page else { return }
            self.finishRestore(page)
        }
    }

    private func finishRestore(_ page: WKWebView) {
        guard loading === page else { return }
        loading = nil
        web = page
        if let m = musicPage {
            run("setVolume(\(lastLoad?.volume ?? 0.35))", on: page)
            run("setVolume(0)", on: m)
            musicPage = nil
            DispatchQueue.main.asyncAfter(deadline: .now() + 3) { [weak self] in self?.shut(m); self?.changed() }
        }
        musicOwner = (lastLoad?.audio ?? false) ? page : nil
        fadeStill()
        changed()
    }

    private func fadeStill() {
        guard let v = still else { return }
        still = nil
        NSAnimationContext.runAnimationGroup({ ctx in
            ctx.duration = 0.8
            v.animator().alphaValue = 0
        }, completionHandler: { v.removeFromSuperview() })
    }

    /// Process ids of the WebKit helpers drawing this window, for the memory readout.
    var helperPIDs: [pid_t] {
        [web, musicPage, outgoing, loading].compactMap { $0 }.flatMap { view in
            ["_webProcessIdentifier", "_gpuProcessIdentifier"].compactMap { key -> pid_t? in
                guard view.responds(to: NSSelectorFromString(key)) else { return nil }
                return (view.value(forKey: key) as? NSNumber).map { pid_t($0.int32Value) }
            }
        }.filter { $0 > 0 }
    }

    /// The scene reports its state (ready, audio running); kept in status.json for troubleshooting.
    func userContentController(_ c: WKUserContentController, didReceive message: WKScriptMessage) {
        guard let body = message.body as? [String: Any] else { return }
        if body["ready"] as? Bool == true, let page = message.webView, page === loading { finishRestore(page) }
        if body["released"] as? Bool == true, let page = message.webView, page === musicPage, outgoing != nil { handOverMusic() }
        guard JSONSerialization.isValidJSONObject(body), let data = try? JSONSerialization.data(withJSONObject: body) else { return }
        try? data.write(to: appSupportScenes.deletingLastPathComponent().appendingPathComponent("status.json"))
    }

    override func close() {
        freeTimer?.invalidate(); freeTimer = nil
        [web, musicPage, outgoing, loading].forEach { shut($0) }
        web = nil; musicPage = nil; outgoing = nil; loading = nil; musicOwner = nil
        super.close()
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
