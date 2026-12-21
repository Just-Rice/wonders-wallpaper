// The menu-bar popover and the gallery window.

import SwiftUI
import AppKit

func timeLabel(_ h: Double) -> String {
    let m = Int((h * 60).rounded()) % (24 * 60)
    return String(format: "%02d:%02d", m / 60, m % 60)
}

func timeSymbol(_ h: Double) -> String {
    switch h {
    case 5..<7.5: return "sunrise.fill"
    case 7.5..<17: return "sun.max.fill"
    case 17..<19.5: return "sunset.fill"
    default: return "moon.stars.fill"
    }
}

// MARK: - Shared pieces

struct Thumb: View {
    let entry: CatalogueEntry?
    let scene: SceneInfo?
    var body: some View {
        ZStack {
            if let img = scene?.thumbnail {
                Image(nsImage: img).resizable().aspectRatio(contentMode: .fill)
            } else {
                let t = entry?.tint ?? (0.6, 0.7)
                LinearGradient(colors: [Color(hue: t.0, saturation: 0.45, brightness: 0.55),
                                        Color(hue: t.1, saturation: 0.55, brightness: 0.25)],
                               startPoint: .topLeading, endPoint: .bottomTrailing)
                Image(systemName: entry?.symbol ?? "cube.fill")
                    .font(.system(size: 34, weight: .light))
                    .foregroundStyle(.white.opacity(0.55))
            }
        }
        .aspectRatio(16 / 9, contentMode: .fit)
        .clipped()
    }
}

/// Mode, time of day and clock speed. Used by both the popover and the gallery.
struct PlaybackControls: View {
    @EnvironmentObject var store: Store
    var compact = false

    var body: some View {
        VStack(alignment: .leading, spacing: compact ? 10 : 14) {
            Picker("Mode", selection: $store.mode) {
                ForEach(Mode.allCases) { Text($0.short).tag($0) }
            }
            .pickerStyle(.segmented)
            .labelsHidden()
            if !compact {
                Text(store.mode.detail).font(.callout).foregroundStyle(.secondary)
                    .fixedSize(horizontal: false, vertical: true)
            }

            timeOfDay

            seasonRow

            volumeRow

            if !compact {
                LabeledContent("Frame rate") {
                    Picker("Frame rate", selection: $store.fps) {
                        Text("15").tag(15); Text("30").tag(30); Text("60").tag(60)
                    }
                    .pickerStyle(.segmented).labelsHidden().frame(width: 150)
                }
                .disabled(store.mode == .still)
            }
        }
    }

    var volumeRow: some View {
        HStack(spacing: 8) {
            Button { store.volume = store.volume > 0 ? 0 : 0.35 } label: {
                Image(systemName: store.volume == 0 ? "speaker.slash.fill" : (store.volume < 0.5 ? "speaker.wave.1.fill" : "speaker.wave.3.fill"))
                    .frame(width: 18)
            }
            .buttonStyle(.borderless)
            .help(store.volume > 0 ? "Mute the music" : "Turn the music on")
            Slider(value: $store.volume, in: 0...1) { Text("Music volume") }
                .labelsHidden()
            Text(store.volume == 0 ? "Off" : "\(Int((store.volume * 100).rounded()))%")
                .font(.caption.monospacedDigit()).foregroundStyle(.secondary).frame(width: 34, alignment: .trailing)
        }
    }

    @ViewBuilder var timeOfDay: some View {
        let loop = store.mode == .loop
        VStack(alignment: .leading, spacing: 8) {
            HStack {
                Text("Follow my clock")
                Spacer()
                Toggle("Follow my clock", isOn: $store.followClock)
                    .toggleStyle(.switch).controlSize(.small).labelsHidden()
            }
            HStack(alignment: .firstTextBaseline, spacing: 8) {
                Image(systemName: loop ? "sunset.fill" : timeSymbol(store.followClock ? currentHour() : store.hour))
                    .symbolRenderingMode(.multicolor)
                Text(loop ? "Golden hour" : timeLabel(store.followClock ? currentHour() : store.hour))
                    .font(.system(size: 22, weight: .semibold).monospacedDigit())
                Spacer()
                Text(loop ? "fixed" : (store.followClock ? "now" : (namedTimes.first { $0.1 == store.namedTime }?.0 ?? "set by you")))
                    .font(.caption).foregroundStyle(.secondary)
            }
            Slider(value: Binding(get: { store.followClock ? currentHour() : store.hour },
                                  set: { store.namedTime = nil; store.followClock = false; store.hour = $0 }),
                   in: 0...23.99) {
                Text("Time of day")
            } minimumValueLabel: { Text("00:00").font(.caption2.monospacedDigit()) }
              maximumValueLabel: { Text("24:00").font(.caption2.monospacedDigit()) }
            .labelsHidden()
            HStack(spacing: 6) {
                ForEach(namedTimes, id: \.1) { label, name in
                    Button(label) { store.setNamedTime(name) }
                        .controlSize(.small)
                        .help("\(label) in the season shown: the scene works out the time from its own sunrise and sunset")
                }
                Spacer()
            }
            HStack {
                Text("Sun moves").font(.callout).foregroundStyle(.secondary)
                Spacer()
                Picker("Sun moves", selection: $store.speed) {
                    ForEach(clockSpeeds, id: \.1) { Text($0.0).tag($0.1) }
                }
                .labelsHidden().frame(width: 160)
            }
            if loop {
                Text("The loop always plays at golden hour. Switch to Live or Still to set the time.")
                    .font(.caption).foregroundStyle(.secondary)
            }
        }
        .disabled(loop)
    }

    /// The season: automatic (by the date at the scene's place) or one chosen. Also applies to the loop.
    var seasonRow: some View {
        HStack {
            Text("Season").font(.callout).foregroundStyle(.secondary)
            Spacer()
            Picker("Season", selection: $store.season) {
                ForEach(seasonChoices, id: \.1) { label, value in
                    if value == "auto", let shown = store.shownSeason {
                        Text("Automatic (\(shown.prefix(1).uppercased() + shown.dropFirst()))").tag(value)
                    } else {
                        Text(label).tag(value)
                    }
                }
            }
            .labelsHidden().frame(width: 190)
        }
    }

    func currentHour() -> Double {
        let c = Calendar.current.dateComponents([.hour, .minute], from: Date())
        return Double(c.hour ?? 0) + Double(c.minute ?? 0) / 60
    }
}

// MARK: - Popover

struct PopoverView: View {
    @EnvironmentObject var store: Store
    @EnvironmentObject var updater: Updater
    let openGallery: () -> Void

    var body: some View {
        let entry = (sevenWonders + moreScenes).first { $0.id == store.sceneID }
        VStack(alignment: .leading, spacing: 12) {
            ZStack(alignment: .bottomLeading) {
                Thumb(entry: entry, scene: store.current)
                LinearGradient(colors: [.clear, .black.opacity(0.65)], startPoint: .center, endPoint: .bottom)
                HStack(alignment: .bottom) {
                    VStack(alignment: .leading, spacing: 1) {
                        Text(store.current?.name ?? "No scene").font(.title3.weight(.semibold))
                        Text(store.current?.location ?? "").font(.caption).opacity(0.85)
                    }
                    Spacer()
                    if store.available.count > 1 {
                        Button { store.step(-1) } label: { Image(systemName: "chevron.left") }
                        Button { store.step(1) } label: { Image(systemName: "chevron.right") }
                    }
                }
                .buttonStyle(.borderless)
                .foregroundStyle(.white)
                .padding(10)
            }
            .clipShape(RoundedRectangle(cornerRadius: 10))

            PlaybackControls(compact: true)

            UpdateBanner()

            Divider()
            HStack {
                Button { store.userPaused.toggle() } label: {
                    Label(store.userPaused ? "Resume" : "Pause", systemImage: store.userPaused ? "play.fill" : "pause.fill")
                }
                Spacer()
                Button { openGallery() } label: { Label("Gallery", systemImage: "square.grid.2x2") }
                Button { NSApp.terminate(nil) } label: { Image(systemName: "power") }
                    .help("Quit Wonders Wallpaper")
            }
            .controlSize(.regular)
        }
        .padding(14)
        .frame(width: 330)
    }
}

/// Shown in the popover only while there is something to say about an update.
struct UpdateBanner: View {
    @EnvironmentObject var updater: Updater

    var body: some View {
        switch updater.state {
        case .available(let v):
            HStack(spacing: 8) {
                Image(systemName: "arrow.down.circle.fill").foregroundStyle(Color.accentColor)
                Text("Version \(v) is ready").font(.callout)
                Spacer()
                Button("Update") { updater.install() }.controlSize(.small)
            }
        case .downloading, .installing:
            HStack(spacing: 8) {
                ProgressView().controlSize(.small)
                Text(updater.statusText).font(.callout).fixedSize(horizontal: false, vertical: true)
            }
        default:
            EmptyView()
        }
    }
}

// MARK: - Gallery window

struct GalleryView: View {
    @EnvironmentObject var store: Store

    var body: some View {
        HStack(spacing: 0) {
            ScrollView {
                VStack(alignment: .leading, spacing: 22) {
                    section("Seven Wonders", sevenWonders)
                    section("More scenes", moreScenes)
                    let known = Set((sevenWonders + moreScenes).map(\.id))
                    let extras = store.available.filter { !known.contains($0) }
                    if !extras.isEmpty {
                        section("Your scenes", extras.map {
                            CatalogueEntry(id: $0, name: store.scenes[$0]!.name, place: store.scenes[$0]!.location,
                                           symbol: "cube.fill", tint: (0.6, 0.7))
                        })
                    }
                }
                .padding(22)
            }
            .frame(minWidth: 520)
            .background(Color(nsColor: .windowBackgroundColor))

            Divider()

            ScrollView { SettingsPanel().padding(20) }
                .frame(width: 300)
                .background(.background.secondary)
        }
        .frame(minWidth: 860, minHeight: 560)
    }

    func section(_ title: String, _ items: [CatalogueEntry]) -> some View {
        VStack(alignment: .leading, spacing: 10) {
            Text(title).font(.title2.weight(.semibold))
            LazyVGrid(columns: [GridItem(.adaptive(minimum: 170), spacing: 14)], spacing: 14) {
                ForEach(items) { Card(entry: $0) }
            }
        }
    }
}

struct Card: View {
    @EnvironmentObject var store: Store
    let entry: CatalogueEntry

    var body: some View {
        let scene = store.scenes[entry.id]
        let selected = store.sceneID == entry.id
        Button { if scene != nil { store.sceneID = entry.id } } label: {
            VStack(alignment: .leading, spacing: 0) {
                ZStack(alignment: .topTrailing) {
                    Thumb(entry: entry, scene: scene)
                    if selected {
                        Text("Showing").font(.caption2.weight(.bold))
                            .padding(.horizontal, 7).padding(.vertical, 3)
                            .background(Capsule().fill(Color.accentColor))
                            .foregroundStyle(.white).padding(7)
                    } else if scene == nil {
                        Text("Coming soon").font(.caption2.weight(.semibold))
                            .padding(.horizontal, 7).padding(.vertical, 3)
                            .background(Capsule().fill(.black.opacity(0.45)))
                            .foregroundStyle(.white).padding(7)
                    }
                }
                VStack(alignment: .leading, spacing: 2) {
                    Text(entry.name).font(.headline).lineLimit(1)
                    Text(entry.place).font(.caption).foregroundStyle(.secondary).lineLimit(1)
                }
                .padding(.horizontal, 10).padding(.vertical, 8)
            }
            .background(RoundedRectangle(cornerRadius: 10).fill(.background.secondary))
            .clipShape(RoundedRectangle(cornerRadius: 10))
            .overlay(RoundedRectangle(cornerRadius: 10)
                .strokeBorder(selected ? Color.accentColor : .primary.opacity(0.1),
                              lineWidth: selected ? 2.5 : 1))
            .opacity(scene == nil ? 0.6 : 1)
            .contentShape(Rectangle())
        }
        .buttonStyle(.plain)
        .onHover { inside in if scene != nil { (inside ? NSCursor.pointingHand : NSCursor.arrow).set() } }
        .help(scene == nil ? "Not built yet. Add a scene folder with id “\(entry.id)”." : "Show \(entry.name)")
    }
}

struct SettingsPanel: View {
    @EnvironmentObject var store: Store
    @EnvironmentObject var updater: Updater

    var body: some View {
        VStack(alignment: .leading, spacing: 18) {
            group("Playback") { PlaybackControls() }

            group("Behaviour") {
                Toggle("Pause when windows cover the desktop", isOn: $store.pauseWhenCovered)
                Toggle("Unload the scene while it is covered", isOn: $store.freeWhenCovered)
                    .disabled(!store.pauseWhenCovered)
                    .help("After 20 seconds behind windows the scene gives its memory back; the music plays on. It fades back in when you see the desktop.")
                Toggle("Show on all displays", isOn: $store.allDisplays)
                Toggle("Open at login", isOn: Binding(get: { store.loginEnabled }, set: { store.setLogin($0) }))
                if let e = store.loginError { Text(e).font(.caption).foregroundStyle(.red) }
                Button { store.userPaused.toggle() } label: {
                    Label(store.userPaused ? "Resume wallpaper" : "Pause wallpaper",
                          systemImage: store.userPaused ? "play.fill" : "pause.fill")
                }
            }

            group("Scenes") {
                HStack {
                    Button("Open scenes folder") { NSWorkspace.shared.open(appSupportScenes) }
                    Button("Reload") { store.reloadScenes() }
                }
                Text("Drop a scene folder in to add a wonder. See SCENE_API.md.")
                    .font(.caption).foregroundStyle(.secondary)
            }

            group("Updates") {
                LabeledContent("Version") { Text(updater.current).monospacedDigit() }
                Toggle("Install updates automatically", isOn: $updater.auto)
                HStack {
                    Button("Check for updates") { updater.check(user: true) }
                        .disabled(updater.busy)
                    if case .available(let v) = updater.state {
                        Button("Update to \(v)") { updater.install() }.keyboardShortcut(.defaultAction)
                    }
                }
                if !updater.statusText.isEmpty {
                    Text(updater.statusText).font(.caption).foregroundStyle(.secondary)
                        .fixedSize(horizontal: false, vertical: true)
                }
            }

            group("Usage") {
                LabeledContent("Memory") {
                    Text(store.memoryMB > 0 ? "\(store.memoryMB) MB" : "Measuring…").monospacedDigit()
                }
                LabeledContent("Status") {
                    Text(store.isPaused ? "Paused" : "Running")
                }
            }
        }
    }

    func group<C: View>(_ title: String, @ViewBuilder _ content: () -> C) -> some View {
        VStack(alignment: .leading, spacing: 10) {
            Text(title.uppercased()).font(.caption.weight(.semibold)).foregroundStyle(.secondary).tracking(0.6)
            content()
        }
    }
}
