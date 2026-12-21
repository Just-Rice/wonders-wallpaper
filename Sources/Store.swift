// App state shared by the popover, the gallery window and the wallpaper windows.

import AppKit
import Combine
import ServiceManagement

enum Mode: String, CaseIterable, Identifiable {
    case live, loop, still
    var id: String { rawValue }
    var short: String { ["live": "Live", "loop": "Loop", "still": "Still"][rawValue]! }
    var detail: String {
        switch self {
        case .live: return "Moves all the time. The sun and moon follow your clock."
        case .loop: return "A one-minute golden-hour film that repeats."
        case .still: return "Redraws once a minute as the light changes. Almost no cost."
        }
    }
}

let clockSpeeds: [(String, Double)] = [("Real time", 1), ("A day per hour", 24), ("A day per minute", 1440)]

/// Seasons: "auto" follows the date at the scene's own place (southern scenes the other way round).
let seasonChoices: [(String, String)] = [("Automatic", "auto"), ("Spring", "spring"), ("Summer", "summer"), ("Autumn", "autumn"), ("Winter", "winter")]

/// Times of day by name. Each scene works out the clock time from its own sunrise and sunset in the season shown,
/// so "Sunset" is at sunset in winter and in summer alike.
let namedTimes: [(String, String)] = [("Dawn", "dawn"), ("Noon", "noon"), ("Golden", "golden"), ("Sunset", "sunset"), ("Night", "night")]

final class Store: ObservableObject {
    private let d = UserDefaults.standard
    private(set) var windows: [WallpaperWindow] = []
    private var memTimer: Timer?
    private var audioTimer: Timer?

    @Published var scenes: [String: SceneInfo] = [:]
    @Published var sceneID: String { didSet { d.set(sceneID, forKey: "scene"); rebuildWindows() } }
    @Published var mode: Mode { didSet { d.set(mode.rawValue, forKey: "mode"); windows.forEach { $0.call("setMode('\(mode.rawValue)')") } } }
    @Published var fps: Int { didSet { d.set(fps, forKey: "fps"); windows.forEach { $0.call("setFPS(\(fps))") } } }
    @Published var speed: Double { didSet { d.set(speed, forKey: "speed"); windows.forEach { $0.call("setSpeed(\(speed))") } } }
    /// When true the scene follows the Mac's clock; otherwise it starts at `hour` and moves on at `speed`.
    @Published var followClock: Bool { didSet { d.set(followClock, forKey: "followClock"); pushHour() } }
    @Published var hour: Double { didSet { d.set(hour, forKey: "hour"); if !followClock && !syncingHour && namedTime == nil { pushHour() } } }
    /// A named time of day (see namedTimes) chosen with a preset, or nil when the hour was set by hand.
    @Published var namedTime: String? { didSet { d.set(namedTime, forKey: "namedTime") } }
    /// "auto" or a season (see seasonChoices). Changing it builds the scene afresh for that season.
    @Published var season: String { didSet { d.set(season, forKey: "season"); if season != oldValue { rebuildWindows() } } }
    /// What the scene reports: the season it is showing (for "Automatic"), nil before it has said.
    @Published var shownSeason: String?
    private var syncingHour = false
    /// Music volume, 0...1. Only the wallpaper on the menu-bar display plays sound.
    @Published var volume: Double { didSet { d.set(volume, forKey: "volume"); windows.first?.setVolume(volume) } }
    @Published var allDisplays: Bool { didSet { d.set(allDisplays, forKey: "allDisplays"); rebuildWindows() } }
    @Published var pauseWhenCovered: Bool { didSet { d.set(pauseWhenCovered, forKey: "pauseWhenCovered"); applyPause() } }
    /// Unload the scene after it has been covered for a while, to give its memory back (0.6.0). The music plays on.
    @Published var freeWhenCovered: Bool { didSet { d.set(freeWhenCovered, forKey: "freeWhenCovered"); applyPause() } }
    /// How long the desktop stays covered before the scene is unloaded: long enough that switching windows doesn't do it.
    var freeAfter: TimeInterval = 20
    @Published var userPaused = false { didSet { applyPause() } }
    @Published var systemPaused = false { didSet { applyPause() } }
    @Published var loginEnabled = SMAppService.mainApp.status == .enabled
    @Published var loginError: String?
    @Published var memoryMB: Int = 0

    init() {
        d.register(defaults: ["scene": "taj-mahal", "mode": "live", "fps": 30, "speed": 1.0,
                              "allDisplays": false, "pauseWhenCovered": true, "freeWhenCovered": true, "followClock": true, "hour": 17.5, "volume": 0.35])
        sceneID = d.string(forKey: "scene")!
        mode = Mode(rawValue: d.string(forKey: "mode")!) ?? .live
        fps = d.integer(forKey: "fps")
        speed = d.double(forKey: "speed")
        volume = d.double(forKey: "volume")
        followClock = d.bool(forKey: "followClock")
        hour = d.double(forKey: "hour")
        allDisplays = d.bool(forKey: "allDisplays")
        namedTime = d.string(forKey: "namedTime")
        season = d.string(forKey: "season") ?? "auto"
        pauseWhenCovered = d.bool(forKey: "pauseWhenCovered")
        freeWhenCovered = d.bool(forKey: "freeWhenCovered")
    }

    func start() {
        prepareUserScenesFolder()
        reloadScenes(rebuild: false)
        if scenes[sceneID] == nil, let first = (sevenWonders + moreScenes).first(where: { scenes[$0.id] != nil }) {
            sceneID = first.id   // didSet rebuilds
        } else {
            rebuildWindows()
        }
        memTimer = Timer.scheduledTimer(withTimeInterval: 3, repeats: true) { [weak self] _ in self?.measureMemory() }
        // keep the music's scheduler running even when the page is hidden behind windows
        audioTimer = Timer.scheduledTimer(withTimeInterval: 0.5, repeats: true) { [weak self] _ in
            guard let self, self.volume > 0, !self.userPaused, !self.systemPaused else { return }
            self.windows.first?.callMusic("audioTick()")
        }
        DispatchQueue.main.asyncAfter(deadline: .now() + 4) { [weak self] in self?.measureMemory() }
    }

    var current: SceneInfo? { scenes[sceneID] }
    var isPaused: Bool { userPaused || systemPaused }

    /// Scenes that can be shown, in catalogue order, then any extra folders.
    var available: [String] {
        let known = (sevenWonders + moreScenes).map(\.id)
        let extras = scenes.keys.filter { !known.contains($0) && $0 != "shared" }.sorted()
        return known.filter { scenes[$0] != nil } + extras
    }

    func step(_ delta: Int) {
        let a = available
        guard a.count > 1, let i = a.firstIndex(of: sceneID) else { return }
        sceneID = a[(i + delta + a.count) % a.count]
    }

    func reloadScenes(rebuild: Bool = true) {
        scenes = loadScenes()
        if rebuild { rebuildWindows() }
    }

    func rebuildWindows() {
        windows.forEach { $0.orderOut(nil); $0.close() }
        windows.removeAll()
        guard let scene = scenes[sceneID] else { return }
        let screens = allDisplays ? NSScreen.screens : [NSScreen.screens[0]]   // [0] has the menu bar
        for (i, s) in screens.enumerated() {
            let w = WallpaperWindow(screen: s)
            NotificationCenter.default.addObserver(self, selector: #selector(occlusionChanged),
                                                   name: NSWindow.didChangeOcclusionStateNotification, object: w)
            w.onState = { [weak self] in self?.applyPause(); self?.measureMemory() }
            w.load(scene, mode: mode.rawValue, fps: fps, speed: speed, hour: hourParam, season: season, audio: i == 0, volume: volume)
            w.orderBack(nil)
            windows.append(w)
        }
        DispatchQueue.main.asyncAfter(deadline: .now() + 1.5) { [weak self] in self?.applyPause() }
        DispatchQueue.main.asyncAfter(deadline: .now() + 3) { [weak self] in self?.readSceneState() }
    }

    /// The hour as the scene takes it: -1 follows the clock, a name is worked out by the scene, else the hour itself.
    private var hourParam: String { followClock ? "-1" : (namedTime ?? String(hour)) }

    /// Choose a named time of day (a preset).
    func setNamedTime(_ name: String) {
        namedTime = name
        if followClock { followClock = false } else { pushHour() }   // followClock's didSet pushes too
    }

    /// Ask the scene which clock hour a named time came to and which season it shows, for the controls.
    func readSceneState() {
        windows.first?.web?.evaluateJavaScript("window.WallpaperScene ? JSON.stringify(WallpaperScene.state()) : null") { [weak self] v, _ in
            guard let self, let str = v as? String, let data = str.data(using: .utf8),
                  let st = try? JSONSerialization.jsonObject(with: data) as? [String: Any] else { return }
            self.shownSeason = st["season"] as? String
            if !self.followClock, self.namedTime != nil, let h = st["hour"] as? Double {
                self.syncingHour = true; self.hour = h; self.syncingHour = false
            }
        }
    }

    @objc private func occlusionChanged() { applyPause() }

    func pushHour() {
        let h = followClock ? "-1" : (namedTime.map { "'\($0)'" } ?? String(hour))
        windows.forEach { $0.call("setHour(\(h))") }
        if namedTime != nil && !followClock { DispatchQueue.main.asyncAfter(deadline: .now() + 0.3) { [weak self] in self?.readSceneState() } }
    }

    func applyPause() {
        for (i, w) in windows.enumerated() {
            let hidden = !w.occlusionState.contains(.visible)
            let covered = pauseWhenCovered && hidden
            w.call("setPaused(\(userPaused || systemPaused || covered))")
            // unloading: after freeAfter seconds covered; back as soon as any of the desktop shows
            if covered && freeWhenCovered {
                if w.freeTimer == nil && !w.isFreed {
                    w.freeTimer = Timer.scheduledTimer(withTimeInterval: freeAfter, repeats: false) { [weak self, weak w] _ in
                        guard let self, let w else { return }
                        w.freeTimer = nil
                        guard self.pauseWhenCovered, self.freeWhenCovered, !w.occlusionState.contains(.visible) else { return }
                        w.free(keepMusic: i == 0 && self.volume > 0)
                    }
                }
            } else {
                w.freeTimer?.invalidate(); w.freeTimer = nil
                if w.isFreed, let scene = scenes[sceneID] {
                    w.restore(SceneLoad(scene: scene, mode: mode.rawValue, fps: fps, speed: speed, hour: hourParam, season: season, audio: i == 0, volume: volume))
                }
            }
        }
        // music keeps playing under covering windows; it stops for pause, sleep, lock and the screensaver
        windows.first?.callMusic("setAudioPaused(\(userPaused || systemPaused))")
    }

    func setLogin(_ on: Bool) {
        do {
            if on { try SMAppService.mainApp.register() } else { try SMAppService.mainApp.unregister() }
            loginError = nil
        } catch {
            loginError = "macOS refused: \(error.localizedDescription). You can add it in System Settings › General › Login Items."
        }
        loginEnabled = SMAppService.mainApp.status == .enabled
    }

    func measureMemory() {
        var pids = Set([getpid()])
        windows.forEach { pids.formUnion($0.helperPIDs) }
        memoryMB = Int(pids.reduce(0) { $0 + physFootprint($1) } / 1_048_576)
    }
}
