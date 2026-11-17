// Keeps the app up to date from the website. update.json there names the newest version and where its disk image is.
// The app checks 20 seconds after it starts and every 6 hours. When a newer version exists it either installs it at
// once (the default) or offers it in the popover and the gallery's Updates section.
// Installing: download the disk image, check its SHA-256 against update.json, copy the new app out of it, then a small
// script waits for this app to quit, swaps the new copy in place of this one and opens it.

import AppKit
import CryptoKit

let updateFeed = URL(string: "https://wonders-wallpaper.pages.dev/update.json")!

struct UpdateInfo {
    let version: String
    let url: URL
    let sha256: String
    let notes: String
}

/// Compares "0.4.13" and "0.4.14" number by number.
func isNewer(_ a: String, than b: String) -> Bool {
    let x = a.split(separator: ".").map { Int($0) ?? 0 }, y = b.split(separator: ".").map { Int($0) ?? 0 }
    for i in 0..<max(x.count, y.count) {
        let p = i < x.count ? x[i] : 0, q = i < y.count ? y[i] : 0
        if p != q { return p > q }
    }
    return false
}

final class Updater: ObservableObject {
    enum State: Equatable {
        case idle, checking, upToDate, available(String), downloading(String), installing(String), failed(String)
    }

    @Published var state: State = .idle
    @Published var auto: Bool { didSet { UserDefaults.standard.set(auto, forKey: "autoUpdate") } }
    private(set) var pending: UpdateInfo?
    private var timer: Timer?
    let current = Bundle.main.object(forInfoDictionaryKey: "CFBundleShortVersionString") as? String ?? "0"

    init() {
        UserDefaults.standard.register(defaults: ["autoUpdate": true])
        auto = UserDefaults.standard.bool(forKey: "autoUpdate")
    }

    /// A different feed can be set for testing: defaults write local.wonders.wallpaper updateURL <url>
    private var feed: URL { UserDefaults.standard.string(forKey: "updateURL").flatMap(URL.init(string:)) ?? updateFeed }

    func start() {
        DispatchQueue.main.asyncAfter(deadline: .now() + 20) { [weak self] in self?.check(user: false) }
        timer = Timer.scheduledTimer(withTimeInterval: 6 * 3600, repeats: true) { [weak self] _ in self?.check(user: false) }
    }

    var busy: Bool {
        switch state { case .checking, .downloading, .installing: return true; default: return false }
    }

    var statusText: String {
        switch state {
        case .idle: return ""
        case .checking: return "Checking for a new version…"
        case .upToDate: return "You have the latest version."
        case .available(let v): return "Version \(v) is available."
        case .downloading(let v): return "Downloading version \(v)…"
        case .installing(let v): return "Installing version \(v). The wallpaper restarts in a moment."
        case .failed(let m): return m
        }
    }

    // MARK: checking

    func check(user: Bool) {
        if busy { return }
        state = .checking
        var req = URLRequest(url: feed, cachePolicy: .reloadIgnoringLocalCacheData, timeoutInterval: 30)
        req.setValue("WondersWallpaper/\(current) (Mac)", forHTTPHeaderField: "User-Agent")
        URLSession(configuration: .ephemeral).dataTask(with: req) { [weak self] data, resp, err in
            DispatchQueue.main.async { self?.received(data, resp, err, user: user) }
        }.resume()
    }

    private func received(_ data: Data?, _ resp: URLResponse?, _ err: Error?, user: Bool) {
        guard err == nil, (resp as? HTTPURLResponse)?.statusCode == 200, let data,
              let obj = try? JSONSerialization.jsonObject(with: data) as? [String: Any],
              let version = obj["version"] as? String,
              let mac = obj["mac"] as? [String: Any],
              let urlString = mac["url"] as? String, let url = URL(string: urlString),
              let sha = mac["sha256"] as? String else {
            // a failed background check is retried later without bothering anyone
            state = user ? .failed("Couldn't reach the update server. Check the internet connection and try again.") : .idle
            return
        }
        guard isNewer(version, than: current) else { pending = nil; state = .upToDate; return }
        pending = UpdateInfo(version: version, url: url, sha256: sha.lowercased(), notes: obj["notes"] as? String ?? "")
        state = .available(version)
        if auto { install() }
    }

    // MARK: installing

    func install() {
        guard let info = pending, !busy else { return }
        state = .downloading(info.version)
        let fm = FileManager.default
        let tmp = fm.temporaryDirectory.appendingPathComponent("WondersWallpaperUpdate-\(UUID().uuidString)", isDirectory: true)
        try? fm.createDirectory(at: tmp, withIntermediateDirectories: true)
        var req = URLRequest(url: info.url, cachePolicy: .reloadIgnoringLocalCacheData, timeoutInterval: 600)
        req.setValue("WondersWallpaper/\(current) (Mac)", forHTTPHeaderField: "User-Agent")
        URLSession(configuration: .ephemeral).downloadTask(with: req) { [weak self] loc, resp, err in
            guard let self else { return }
            let dmg = tmp.appendingPathComponent("update.dmg")
            guard err == nil, (resp as? HTTPURLResponse)?.statusCode == 200, let loc,
                  (try? fm.moveItem(at: loc, to: dmg)) != nil else {
                self.fail("The download didn't finish. It will be tried again later.", tmp); return
            }
            DispatchQueue.global(qos: .utility).async { self.unpack(dmg, tmp, info) }
        }.resume()
    }

    private func unpack(_ dmg: URL, _ tmp: URL, _ info: UpdateInfo) {
        let fm = FileManager.default
        guard let data = try? Data(contentsOf: dmg),
              SHA256.hash(data: data).map({ String(format: "%02x", $0) }).joined() == info.sha256 else {
            fail("The download was damaged, so it wasn't installed. It will be tried again later.", tmp); return
        }
        let mnt = tmp.appendingPathComponent("mnt", isDirectory: true), staged = tmp.appendingPathComponent("Wonders Wallpaper.app")
        try? fm.createDirectory(at: mnt, withIntermediateDirectories: true)
        guard run("/usr/bin/hdiutil", ["attach", "-nobrowse", "-readonly", "-noverify", "-noautoopen", "-mountpoint", mnt.path, dmg.path]) else {
            fail("The new version couldn't be opened. It will be tried again later.", tmp); return
        }
        let copied = run("/usr/bin/ditto", [mnt.appendingPathComponent("Wonders Wallpaper.app").path, staged.path])
        _ = run("/usr/bin/hdiutil", ["detach", mnt.path, "-force"])
        guard copied, let plist = NSDictionary(contentsOf: staged.appendingPathComponent("Contents/Info.plist")),
              plist["CFBundleShortVersionString"] as? String == info.version else {
            fail("The new version couldn't be unpacked. It will be tried again later.", tmp); return
        }

        let dest = Bundle.main.bundleURL
        guard fm.isWritableFile(atPath: dest.deletingLastPathComponent().path), fm.isWritableFile(atPath: dest.path) else {
            // no permission to replace this copy: hand the disk image to the person instead
            DispatchQueue.main.async {
                NSWorkspace.shared.open(dmg)
                self.state = .failed("Version \(info.version) is downloaded, but this Mac doesn't let the app replace itself here. Drag the new copy from the window that opened into Applications.")
            }
            return
        }

        // waits for this app to quit, swaps the new copy in (putting the old one back if that fails) and opens it
        let script = tmp.appendingPathComponent("swap.sh")
        let body = """
        #!/bin/sh
        while kill -0 \(getpid()) 2>/dev/null; do sleep 0.2; done
        DEST=\(shq(dest.path)); NEW=\(shq(staged.path))
        rm -rf "$DEST.old"
        if mv "$DEST" "$DEST.old" && ditto "$NEW" "$DEST"; then rm -rf "$DEST.old"; else rm -rf "$DEST"; mv "$DEST.old" "$DEST"; fi
        xattr -dr com.apple.quarantine "$DEST" 2>/dev/null
        open "$DEST"
        rm -rf \(shq(tmp.path))
        """
        guard (try? body.write(to: script, atomically: true, encoding: .utf8)) != nil else {
            fail("The new version couldn't be installed. It will be tried again later.", tmp); return
        }
        DispatchQueue.main.async {
            self.state = .installing(info.version)
            let p = Process()
            p.executableURL = URL(fileURLWithPath: "/bin/sh")
            p.arguments = [script.path]
            do { try p.run() } catch {
                self.fail("The new version couldn't be installed. It will be tried again later.", tmp); return
            }
            DispatchQueue.main.asyncAfter(deadline: .now() + 0.5) { NSApp.terminate(nil) }
        }
    }

    private func fail(_ message: String, _ tmp: URL) {
        try? FileManager.default.removeItem(at: tmp)
        DispatchQueue.main.async { self.state = .failed(message) }
    }

    @discardableResult
    private func run(_ tool: String, _ args: [String]) -> Bool {
        let p = Process()
        p.executableURL = URL(fileURLWithPath: tool)
        p.arguments = args
        p.standardOutput = FileHandle.nullDevice
        p.standardError = FileHandle.nullDevice
        do { try p.run() } catch { return false }
        p.waitUntilExit()
        return p.terminationStatus == 0
    }

    private func shq(_ s: String) -> String { "'" + s.replacingOccurrences(of: "'", with: "'\\''") + "'" }
}
