// freetest <ScenesDir> <scene> [keepMusic 0|1]: the app's unloading under covering windows, step by step, in the app's
// own wallpaper window (Sources/Wallpaper.swift). Loads the scene (music on, inaudible), unloads it at 35 s, loads it
// again at 60 s, and prints the memory of the window's WebKit helpers every 2 s, when the scene came back, and whether
// the last frame was shown. Saves that frame as $OUT (default /tmp/freetest-still.png).
// Build: swiftc -O -framework AppKit -framework WebKit Sources/Wallpaper.swift tools/freetest/main.swift -o tools/freetest/freetest
import AppKit
import WebKit

let a = CommandLine.arguments
let dir = URL(fileURLWithPath: a[1]).appendingPathComponent(a[2])
let keep = a.count > 3 ? a[3] == "1" : true
let app = NSApplication.shared; app.setActivationPolicy(.accessory)
let scene = SceneInfo(id: a[2], name: a[2], location: "", folder: dir, entry: "scene.html")
let w = WallpaperWindow(screen: NSScreen.screens[0])
let sel = NSSelectorFromString("_setWindowOcclusionDetectionEnabled:")
if w.responds(to: sel) { w.perform(sel, with: false) }   // draw even with windows over the desktop
w.orderBack(nil)
let L = SceneLoad(scene: scene, mode: "live", fps: 30, speed: 1, hour: "17", season: "summer", audio: true, volume: 0.001)
w.load(scene, mode: L.mode, fps: L.fps, speed: L.speed, hour: L.hour, season: L.season, audio: true, volume: 0.001)
let t0 = Date()
func now() -> Int { Int(Date().timeIntervalSince(t0).rounded()) }
func mem() -> String {
    let views = [("scene", w.web), ("music", w.musicPage), ("outgoing", w.outgoing), ("loading", w.loading)]
    var seen = Set<pid_t>(), parts: [String] = []
    for (name, v) in views {
        guard let v else { continue }
        for key in ["_webProcessIdentifier", "_gpuProcessIdentifier"] {
            guard let p = (v.value(forKey: key) as? NSNumber).map({ pid_t($0.int32Value) }), p > 0, !seen.contains(p) else { continue }
            seen.insert(p)
            parts.append("\(name)-\(key.contains("gpu") ? "gpu" : "page"):\(physFootprint(p) / 1_048_576)")
        }
    }
    let app = physFootprint(getpid()) / 1_048_576
    return "app:\(app) " + parts.joined(separator: " ")
}
func stillView() -> NSImageView? { w.contentView?.subviews.compactMap { $0 as? NSImageView }.first }
var freedAt = 0, backAt = -1
Timer.scheduledTimer(withTimeInterval: 2, repeats: true) { _ in
    print("t=\(now()) \(w.isFreed ? "freed" : "live") still:\(stillView() != nil) \(mem())")
    if backAt < 0 && freedAt > 0 && !w.isFreed && w.loading == nil && stillView() == nil { backAt = now() }
}
DispatchQueue.main.asyncAfter(deadline: .now() + 35) {
    print("t=\(now()) unloading (keep music: \(keep))"); freedAt = now(); w.free(keepMusic: keep)
    DispatchQueue.main.asyncAfter(deadline: .now() + 3) {
        if let img = stillView()?.image, let tiff = img.tiffRepresentation, let rep = NSBitmapImageRep(data: tiff),
           let png = rep.representation(using: .png, properties: [:]) {
            let out = ProcessInfo.processInfo.environment["OUT"] ?? "/tmp/freetest-still.png"
            try? png.write(to: URL(fileURLWithPath: out)); print("still saved: \(out) \(Int(img.size.width))x\(Int(img.size.height))")
        } else { print("NO STILL") }
        w.musicPage?.evaluateJavaScript("JSON.stringify(WallpaperScene.state())") { v, e in print("music page state: \(v ?? e ?? "none")") }
    }
}
DispatchQueue.main.asyncAfter(deadline: .now() + 60) { print("t=\(now()) loading again"); w.restore(L) }
DispatchQueue.main.asyncAfter(deadline: .now() + 95) {
    print("back after \(backAt - 60) s (still faded and removed); music page closed: \(w.musicPage == nil)")
    exit(0)
}
app.run()
