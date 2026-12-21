// wkmeasure <ScenesDir> <scene> <warmSeconds> <measureSeconds> [query]
// Shows one scene in a 1920x1080 WKWebView at desktop level (as the app does), lets it build and settle for
// warmSeconds, then measures its WebKit helper processes over measureSeconds and prints one JSON line:
//   memory (phys footprint, MB), CPU time (% of one core), GPU time (% of the GPU) and frames the scene drew per second.
// Window occlusion detection is off, so a window under other windows still draws (otherwise nothing reaches the GPU).
import AppKit
import WebKit

let a = CommandLine.arguments
let scenesDir = URL(fileURLWithPath: a[1]), scene = a[2]
let warm = Double(a[3]) ?? 20, span = Double(a[4]) ?? 10
let query = a.count > 5 ? a[5] : "mode=live&audio=0&hour=17"

let app = NSApplication.shared; app.setActivationPolicy(.accessory)
let cfg = WKWebViewConfiguration(); cfg.mediaTypesRequiringUserActionForPlayback = []
if ProcessInfo.processInfo.environment["ALLOWFILE"] == "1" { cfg.preferences.setValue(true, forKey: "allowFileAccessFromFileURLs") }   // as the app may set it
let w = NSWindow(contentRect: NSRect(x: 0, y: 0, width: 1920, height: 1080), styleMask: [.borderless], backing: .buffered, defer: false)
w.level = .init(rawValue: Int(CGWindowLevelForKey(.desktopWindow)))
let sel = NSSelectorFromString("_setWindowOcclusionDetectionEnabled:")
if w.responds(to: sel) { w.perform(sel, with: false) }
let web = WKWebView(frame: w.contentView!.bounds, configuration: cfg); w.contentView = web; w.orderFrontRegardless()
var comps = URLComponents(url: scenesDir.appendingPathComponent(scene + "/scene.html"), resolvingAgainstBaseURL: false)!
comps.query = query
web.loadFileURL(comps.url!, allowingReadAccessTo: scenesDir)

func helperPIDs() -> [Int32] {
    ["_webProcessIdentifier", "_gpuProcessIdentifier"].compactMap { k in
        web.responds(to: NSSelectorFromString(k)) ? (web.value(forKey: k) as? NSNumber)?.int32Value : nil
    }.filter { $0 > 0 }
}
struct Use { var foot: UInt64 = 0; var cpuNs: UInt64 = 0 }
func usage(_ p: Int32) -> Use {
    var info = rusage_info_v4()
    let r = withUnsafeMutablePointer(to: &info) { $0.withMemoryRebound(to: rusage_info_t?.self, capacity: 1) { proc_pid_rusage(p, RUSAGE_INFO_V4, $0) } }
    guard r == 0 else { return Use() }
    var tb = mach_timebase_info_data_t(); mach_timebase_info(&tb)
    return Use(foot: info.ri_phys_footprint, cpuNs: (info.ri_user_time + info.ri_system_time) * UInt64(tb.numer) / UInt64(tb.denom))
}
/// accumulated GPU time (ns) per process, from the GPU driver's per-client accounting in the IORegistry
func gpuTimes() -> [Int32: UInt64] {
    let p = Process(); p.executableURL = URL(fileURLWithPath: "/usr/sbin/ioreg"); p.arguments = ["-l", "-w", "0"]
    let pipe = Pipe(); p.standardOutput = pipe; try? p.run()
    let data = pipe.fileHandleForReading.readDataToEndOfFile(); p.waitUntilExit()
    var out: [Int32: UInt64] = [:]
    for block in (String(data: data, encoding: .utf8) ?? "").components(separatedBy: "+-o ") {
        guard let cr = block.range(of: "\"IOUserClientCreator\" = \"pid ") else { continue }
        let pid = Int32(block[cr.upperBound...].prefix { $0.isNumber }) ?? 0
        var s = block[...], tot: UInt64 = 0
        while let r = s.range(of: "\"accumulatedGPUTime\"=") { tot += UInt64(s[r.upperBound...].prefix { $0.isNumber }) ?? 0; s = s[r.upperBound...] }
        out[pid, default: 0] += tot
    }
    return out
}
func js(_ src: String, _ done: @escaping (Any?) -> Void) { web.evaluateJavaScript(src) { v, _ in done(v) } }

// SAMPLE=<s>: also note the memory of each helper every s seconds from the start ("samples": [seconds, page MB, graphics MB])
// and the highest total seen ("peakMB"), to see the build's peak and where the memory settles
var samples: [String] = [], peak: UInt64 = 0
let start = Date()
if let sv = ProcessInfo.processInfo.environment["SAMPLE"], let every = Double(sv), every > 0 {
    Timer.scheduledTimer(withTimeInterval: every, repeats: true) { _ in
        let f = helperPIDs().map { usage($0).foot / 1_048_576 }
        peak = max(peak, f.reduce(0, +))
        samples.append("[\(Int(Date().timeIntervalSince(start).rounded())),\(f.map(String.init).joined(separator: ","))]")
    }
}

DispatchQueue.main.asyncAfter(deadline: .now() + warm) {
    let pids = helperPIDs()
    js("window.__f0=(window.Wonder&&Wonder.stats&&Wonder.stats.frames)||0;JSON.stringify(window.Wonder&&Wonder.stats||null)") { stats in
        let u0 = pids.map(usage), g0 = gpuTimes(), t0 = DispatchTime.now().uptimeNanoseconds
        DispatchQueue.main.asyncAfter(deadline: .now() + span) {
            js("((window.Wonder&&Wonder.stats&&Wonder.stats.frames)||0)-window.__f0") { frames in
                let u1 = pids.map(usage), g1 = gpuTimes(), dt = Double(DispatchTime.now().uptimeNanoseconds - t0)
                let cpu = zip(u0, u1).reduce(0.0) { $0 + Double($1.1.cpuNs &- $1.0.cpuNs) } / dt * 100
                let gpu = pids.reduce(0.0) { $0 + Double((g1[$1] ?? 0) &- (g0[$1] ?? 0)) } / dt * 100
                let mem = u1.reduce(UInt64(0)) { $0 + $1.foot } / 1_048_576
                let fps = Double((frames as? Int) ?? 0) / (dt / 1e9)
                let per = zip(pids, u1).map { "\"\($0.0)\":\($0.1.foot / 1_048_576)" }.joined(separator: ",")
                print("{\"scene\":\"\(scene)\",\"memMB\":\(mem),\"perPid\":{\(per)},\"cpuPct\":\(String(format: "%.1f", cpu)),\"gpuPct\":\(String(format: "%.1f", gpu)),\"fps\":\(String(format: "%.1f", fps)),\"stats\":\((stats as? String) ?? "null"),\"peakMB\":\(peak),\"samples\":[\(samples.joined(separator: ","))]}")
                exit(0)
            }
        }
    }
}
app.run()
