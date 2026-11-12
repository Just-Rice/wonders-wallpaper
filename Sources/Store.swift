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

final class Store: ObservableObject {
    private let d = UserDefaults.standard
    private var windows: [WallpaperWindow] = []
    private var memTimer: Timer?
    private var audioTimer: Timer?

    @Published var scenes: [String: SceneInfo] = [:]
    @Published var sceneID: String { didSet { d.set(sceneID, forKey: "scene"); rebuildWindows() } }
    @Published var mode: Mode { didSet { d.set(mode.rawValue, forKey: "mode"); windows.forEach { $0.call("setMode('\(mode.rawValue)')") } } }
    @Published var fps: Int { didSet { d.set(fps, forKey: "fps"); windows.forEach { $0.call("setFPS(\(fps))") } } }
    @Published var speed: Double { didSet { d.set(speed, forKey: "speed"); windows.forEach { $0.call("setSpeed(\(speed))") } } }
    /// When true the scene follows the Mac's clock; otherwise it starts at `hour` and moves on at `speed`.
    @Published var followClock: Bool { didSet { d.set(followClock, forKey: "followClock"); pushHour() } }
    @Published var hour: Double { didSet { d.set(hour, forKey: "hour"); if !followClock { pushHour() } } }
    /// Music volume, 0...1. Only the wallpaper on the menu-bar display plays sound.
    @Published var volume: Double { didSet { d.set(volume, forKey: "volume"); windows.first?.call("setVolume(\(volume))") } }
    @Published var allDisplays: Bool { didSet { d.set(allDisplays, forKey: "allDisplays"); rebuildWindows() } }
    @Published var pauseWhenCovered: Bool { didSet { d.set(pauseWhenCovered, forKey: "pauseWhenCovered"); applyPause() } }
    @Published var userPaused = false { didSet { applyPause() } }
    @Published var systemPaused = false { didSet { applyPause() } }
    @Published var loginEnabled = SMAppService.mainApp.status == .enabled
    @Published var loginError: String?
    @Published var memoryMB: Int = 0

    init() {
        d.register(defaults: ["scene": "taj-mahal", "mode": "live", "fps": 30, "speed": 1.0,
                              "allDisplays": false, "pauseWhenCovered": true, "followClock": true, "hour": 17.5, "volume": 0.35])
        sceneID = d.string(forKey: "scene")!
        mode = Mode(rawValue: d.string(forKey: "mode")!) ?? .live
        fps = d.integer(forKey: "fps")
        speed = d.double(forKey: "speed")
        volume = d.double(forKey: "volume")
        followClock = d.bool(forKey: "followClock")
        hour = d.double(forKey: "hour")
        allDisplays = d.bool(forKey: "allDisplays")
        pauseWhenCovered = d.bool(forKey: "pauseWhenCovered")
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
            self.windows.first?.call("audioTick()")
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
            w.load(scene, mode: mode.rawValue, fps: fps, speed: speed, hour: followClock ? -1 : hour, audio: i == 0, volume: volume)
            w.orderBack(nil)
            windows.append(w)
        }
        DispatchQueue.main.asyncAfter(deadline: .now() + 1.5) { [weak self] in self?.applyPause() }
    }

    @objc private func occlusionChanged() { applyPause() }

    func pushHour() {
        let h = followClock ? -1 : hour
        windows.forEach { $0.call("setHour(\(h))") }
    }

    func applyPause() {
        for w in windows {
            let covered = pauseWhenCovered && !w.occlusionState.contains(.visible)
            w.call("setPaused(\(userPaused || systemPaused || covered))")
        }
        // music keeps playing under covering windows; it stops for pause, sleep, lock and the screensaver
        windows.first?.call("setAudioPaused(\(userPaused || systemPaused))")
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
