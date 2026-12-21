// covertest <ScenesDir> -scene <id> -volume 0.001 -season summer: the app's own pause and unload logic (Sources/Store.swift
// and Wallpaper.swift) with a window that is really covered and uncovered. A small wallpaper window in the corner of
// the screen is covered by an opaque one, uncovered, covered briefly, and covered and uncovered at awkward moments;
// each step says what should have happened and whether it did. Settings come from the command line, so nothing is saved.
// Build: swiftc -O -framework AppKit -framework WebKit -framework ServiceManagement Sources/Wallpaper.swift Sources/Store.swift tools/covertest/main.swift -o tools/covertest/covertest
import AppKit
import WebKit

func webkitPIDs() -> [pid_t] {
    let p = Process(); p.executableURL = URL(fileURLWithPath: "/bin/ps"); p.arguments = ["-axo", "pid=,comm="]
    let pipe = Pipe(); p.standardOutput = pipe; try? p.run(); let d = pipe.fileHandleForReading.readDataToEndOfFile(); p.waitUntilExit()
    return String(data: d, encoding: .utf8)!.split(separator: "\n").filter { $0.contains("com.apple.WebKit.WebContent") || $0.contains("com.apple.WebKit.GPU") }
        .compactMap { pid_t($0.split(separator: " ")[0]) }
}
let dir = URL(fileURLWithPath: CommandLine.arguments[1])
let app = NSApplication.shared; app.setActivationPolicy(.accessory)
let before = Set(webkitPIDs())   // other apps' WebKit processes
let store = Store()
store.freeAfter = 6
store.scenes = [store.sceneID: SceneInfo(id: store.sceneID, name: store.sceneID, location: "", folder: dir.appendingPathComponent(store.sceneID), entry: "scene.html")]
store.rebuildWindows()
let w = store.windows[0]
let vis = NSScreen.screens[0].visibleFrame
let box = NSRect(x: vis.maxX - 480, y: vis.minY, width: 480, height: 270)
w.level = .floating; w.setFrame(box, display: true); w.orderFrontRegardless()
let cover = NSWindow(contentRect: box.insetBy(dx: -4, dy: -4), styleMask: .borderless, backing: .buffered, defer: false)
cover.isOpaque = true; cover.backgroundColor = .black; cover.level = NSWindow.Level(rawValue: NSWindow.Level.floating.rawValue + 1); cover.ignoresMouseEvents = true
cover.isReleasedWhenClosed = false
let t0 = Date()
func now() -> String { String(format: "%5.1f", Date().timeIntervalSince(t0)) }
func still() -> Bool { w.contentView!.subviews.contains { $0 is NSImageView } }
func pages() -> Int { w.contentView!.subviews.filter { $0 is WKWebView }.count }
func procs() -> String {   // every WebKit process this test started that is still running, with its memory
    let mine = webkitPIDs().filter { !before.contains($0) }
    return "\(mine.count) WebKit processes, \(mine.reduce(0) { $0 + physFootprint($1) } / 1_048_576) MB"
}
var fails = 0
func check(_ what: String, _ ok: Bool) { if !ok { fails += 1 }; print("\(now())  \(ok ? "ok  " : "FAIL") \(what)   [visible \(w.occlusionState.contains(.visible)), loaded \(w.web != nil), pages \(pages()), still \(still()), music page \(w.musicPage != nil); \(procs())]") }
func at(_ s: Double, _ f: @escaping () -> Void) { DispatchQueue.main.asyncAfter(deadline: .now() + s, execute: f) }
func jsState(_ v: WKWebView?, _ f: @escaping ([String: Any]) -> Void) {
    guard let v else { f([:]); return }
    v.evaluateJavaScript("JSON.stringify(WallpaperScene.state())") { r, _ in f((r as? String).flatMap { try? JSONSerialization.jsonObject(with: Data($0.utf8)) as? [String: Any] } ?? [:]) }
}
at(14) { check("shown: scene loaded and playing", w.web != nil && !still()); cover.orderFrontRegardless()
at(3)  { jsState(w.web) { check("covered 3 s: paused, still loaded", w.web != nil && $0["paused"] as? Bool == true) }
at(12) { check("covered 15 s: unloaded, still shown, only the music page's processes left", w.web == nil && still() && pages() == 1 && w.musicPage != nil && webkitPIDs().filter { !before.contains($0) }.count <= 2)
         jsState(w.musicPage) { check("music page playing: \($0["audio"] ?? "?"), volume \($0["volume"] ?? "?")", $0["audio"] as? String == "running") }
at(2)  { cover.orderOut(nil)
at(12) { check("uncovered 12 s: scene back, still gone, one page", w.web != nil && !still() && pages() == 1 && w.musicPage == nil)
         jsState(w.web) { check("not paused, music \($0["audio"] ?? "?")", $0["paused"] as? Bool == false && $0["audio"] as? String == "running") }
         cover.orderFrontRegardless()
at(3)  { cover.orderOut(nil)
at(8)  { check("covered only 3 s: never unloaded", w.web != nil && !still()); cover.orderFrontRegardless()
at(6.1) { cover.orderOut(nil)   // uncovered just as it unloads
at(14) { check("uncovered at the moment of unloading: scene back", w.web != nil && !still() && pages() == 1); cover.orderFrontRegardless()
at(13) { check("covered again: unloaded", w.web == nil && still()); cover.orderOut(nil)
at(0.7) { cover.orderFrontRegardless()   // covered again while it loads
at(45) { check("covered during the reload: unloaded again, not left running", w.web == nil && still() && pages() == 1)
at(3)  { cover.orderOut(nil)
at(14) { check("and back once more", w.web != nil && !still() && pages() == 1)
         print(fails == 0 ? "ALL PASSED" : "\(fails) FAILED"); exit(fails == 0 ? 0 : 1)
}}}}}}}}}}}}}}
app.run()
