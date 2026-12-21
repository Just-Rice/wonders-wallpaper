using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.Drawing;
using System.Drawing.Drawing2D;
using System.Globalization;
using System.IO;
using System.Linq;
using System.Reflection;
using System.Runtime.InteropServices;
using System.Threading;
using System.Windows.Forms;
using Microsoft.Web.WebView2.Core;
using Microsoft.Win32;

namespace WondersWallpaper
{
    static class Program
    {
        public static readonly string ScenesDir = Path.Combine(AppDomain.CurrentDomain.BaseDirectory, "Scenes");

        [STAThread]
        static void Main()
        {
            using (var single = new Mutex(true, @"Local\WondersWallpaper", out bool first))
            {
                if (!first) return;   // already running: its icon is in the taskbar corner
                Application.EnableVisualStyles();
                Application.SetCompatibleTextRenderingDefault(false);
                Application.ThreadException += (s, e) => Log.Write("error: " + e.Exception);
                AppDomain.CurrentDomain.UnhandledException += (s, e) => Log.Write("fatal: " + e.ExceptionObject);
                Log.Write("start " + Application.ProductVersion + " on " + Environment.OSVersion + (Environment.Is64BitProcess ? " (64-bit)" : ""));
                if (!Directory.Exists(ScenesDir))
                {
                    MessageBox.Show("The Scenes folder is missing. Keep WondersWallpaper.exe inside the folder it came in, next to its Scenes folder.",
                        "Wonders Wallpaper", MessageBoxButtons.OK, MessageBoxIcon.Warning);
                    return;
                }
                Application.Run(new TrayApp());
            }
        }

        static bool failureShown;
        public static void WebViewFailed(Exception ex)
        {
            if (failureShown) return;
            failureShown = true;
            if (ex is WebView2RuntimeNotFoundException)
            {
                if (MessageBox.Show("Wonders Wallpaper shows its scenes with Microsoft Edge WebView2, which isn't installed on this PC.\n\nOpen Microsoft's download page for it now?",
                        "Wonders Wallpaper", MessageBoxButtons.YesNo, MessageBoxIcon.Information) == DialogResult.Yes)
                    Process.Start("https://go.microsoft.com/fwlink/p/?LinkId=2124703");
            }
            else MessageBox.Show("The scene could not start: " + ex.Message, "Wonders Wallpaper", MessageBoxButtons.OK, MessageBoxIcon.Warning);
        }
    }

    /// Lives in the taskbar corner (the notification area): the menu chooses the scene, the time of day, music and more.
    class TrayApp : ApplicationContext
    {
        static readonly (string id, string name)[] Scenes = {
            ("taj-mahal", "Taj Mahal"), ("great-wall", "Great Wall of China"), ("petra", "Petra"), ("colosseum", "Colosseum"),
            ("chichen-itza", "Chichén Itzá"), ("machu-picchu", "Machu Picchu"), ("christ-the-redeemer", "Christ the Redeemer"),
            ("venice", "Venice"), ("ha-long-bay", "Ha Long Bay"), ("yosemite", "Yosemite Valley"), ("angkor-wat", "Angkor Wat"),
            ("koi-pond", "Koi Pond"), ("lighthouse-storm", "Lighthouse in a Storm") };
        /// Times of day by name: each scene works out the clock time from its own sunrise and sunset in the season shown.
        static readonly (string label, string name)[] Times = { ("Dawn", "dawn"), ("Morning", "morning"), ("Noon", "noon"), ("Golden hour", "golden"), ("Sunset", "sunset"), ("Dusk", "dusk"), ("Night", "night") };
        static readonly (string label, string id)[] Seasons = { ("Automatic (by the date there)", "auto"), ("Spring", "spring"), ("Summer", "summer"), ("Autumn", "autumn"), ("Winter", "winter") };
        static readonly (string name, double vol)[] Volumes = { ("Off", 0), ("Quiet", 0.2), ("Medium", 0.4), ("Loud", 0.7) };

        readonly Settings S;
        readonly NotifyIcon icon;
        readonly ContextMenuStrip menu = new ContextMenuStrip();
        readonly List<WallpaperForm> forms = new List<WallpaperForm>();
        readonly System.Windows.Forms.Timer coverTimer = new System.Windows.Forms.Timer { Interval = 1000 };
        readonly System.Windows.Forms.Timer audioTimer = new System.Windows.Forms.Timer { Interval = 500 };
        readonly ExplorerWatcher watcher;
        readonly Updater updater;
        readonly System.Windows.Forms.Timer updateTimer = new System.Windows.Forms.Timer { Interval = 30_000 };

        public TrayApp()
        {
            bool firstRun = !File.Exists(Path.Combine(Settings.Folder, "settings.txt"));
            S = Settings.Load();
            if (Array.FindIndex(Scenes, s => s.id == S.Scene) < 0) S.Scene = Scenes[0].id;
            menu.Opening += (s, e) => { BuildMenu(); e.Cancel = false; };
            BuildMenu();
            icon = new NotifyIcon { Icon = TrayIcon(), Text = "Wonders Wallpaper", ContextMenuStrip = menu, Visible = true };
            icon.MouseUp += (s, e) =>
            {
                if (e.Button != MouseButtons.Left) return;
                typeof(NotifyIcon).GetMethod("ShowContextMenu", BindingFlags.Instance | BindingFlags.NonPublic)?.Invoke(icon, null);
            };
            CreateWindows();
            coverTimer.Tick += (s, e) => CheckCovered(); coverTimer.Start();
            audioTimer.Tick += (s, e) => { if (forms.Count > 0) forms[0].Call("audioTick()"); }; audioTimer.Start();
            watcher = new ExplorerWatcher(() => { Log.Write("Explorer restarted: placing the scenes again"); RebuildWindows(); });
            SystemEvents.DisplaySettingsChanged += OnDisplaysChanged;
            updater = new Updater(SynchronizationContext.Current ?? new WindowsFormsSynchronizationContext(), () => S.AutoUpdate, OnUpdateState, Quit);
            updateTimer.Tick += (s, e) => { updateTimer.Interval = 6 * 3600 * 1000; updater.Check(false); };   // first after 30 s, then every 6 hours
            updateTimer.Start();
            if (firstRun)
            {
                S.Save();
                icon.ShowBalloonTip(8000, "Wonders Wallpaper is running", "Click its icon in the taskbar corner to choose a scene, the time of day and the music.", ToolTipIcon.Info);
            }
        }

        void OnDisplaysChanged(object sender, EventArgs e) { Log.Write("displays changed"); RebuildWindows(); }

        // ---------------- windows ----------------
        void CreateWindows()
        {
            var screens = Screen.AllScreens.OrderByDescending(s => s.Primary).ToList();
            if (!S.AllDisplays) screens = screens.Take(1).ToList();
            foreach (var sc in screens) { var f = new WallpaperForm(sc); forms.Add(f); f.Show(); }
            LoadAll();
        }

        void RebuildWindows()
        {
            foreach (var f in forms) { f.Close(); f.Dispose(); }
            forms.Clear();
            CreateWindows();
        }

        string Url(bool withMusic)
        {
            var ci = CultureInfo.InvariantCulture;
            bool music = withMusic && S.Volume > 0.001;
            return "https://scenes.wonders.local/" + S.Scene + "/scene.html?mode=live&fps=" + S.Fps + "&speed=1&hour=" + HourParam
                + "&season=" + S.Season + "&audio=" + (music ? "1" : "0") + "&vol=" + S.Volume.ToString(ci);
        }

        /// -1 follows the clock; a name is worked out by the scene; otherwise the hour set before 0.5.0.
        string HourParam => S.FollowClock ? "-1" : (S.TimeName != "" ? S.TimeName : S.Hour.ToString(CultureInfo.InvariantCulture));

        /// Music plays from the first display only, so it is never doubled.
        void LoadAll() { for (int i = 0; i < forms.Count; i++) forms[i].LoadScene(Url(i == 0)); }
        void CallAll(string js) { foreach (var f in forms) f.Call(js); }

        void CheckCovered()
        {
            foreach (var f in forms)
            {
                bool covered = S.PauseWhenCovered && Desktop.IsScreenCovered(f.Display.Bounds);
                bool want = S.Paused || covered;
                // unloading (0.6.0): after 20 s covered the scene gives its memory back; it comes back as soon as the desktop shows
                if (covered && S.FreeWhenCovered)
                {
                    if (f.CoveredSince == null) f.CoveredSince = DateTime.UtcNow;
                    else if (!f.Freed && (DateTime.UtcNow - f.CoveredSince.Value).TotalSeconds >= 20) { bool music = forms.IndexOf(f) == 0 && S.Volume > 0.001; f.Free(music ? Url(true) + "&only=audio" : null); }
                }
                else
                {
                    f.CoveredSince = null;
                    if (f.Freed) { int i = forms.IndexOf(f); f.Restore(Url(i == 0)); f.PausedState = false; }
                }
                if (want == f.PausedState) continue;
                f.PausedState = want;
                f.Call("setPaused(" + (want ? "true" : "false") + ")");
                if (forms.IndexOf(f) == 0) f.Call("setAudioPaused(" + (S.Paused ? "true" : "false") + ")");
            }
        }

        // ---------------- menu ----------------
        void BuildMenu()
        {
            menu.Items.Clear();
            var current = Scenes.First(s => s.id == S.Scene);
            menu.Items.Add(new ToolStripMenuItem(current.name) { Enabled = false, Font = new Font(menu.Font, FontStyle.Bold) });
            menu.Items.Add(Item("Next scene", false, () => { int i = Array.FindIndex(Scenes, s => s.id == S.Scene); SetScene(Scenes[(i + 1) % Scenes.Length].id); }));

            var scenes = new ToolStripMenuItem("Choose a scene");
            foreach (var sc in Scenes) { string id = sc.id; scenes.DropDownItems.Add(Item(sc.name, sc.id == S.Scene, () => SetScene(id))); }
            menu.Items.Add(scenes);
            menu.Items.Add(new ToolStripSeparator());

            var time = new ToolStripMenuItem("Time of day");
            time.DropDownItems.Add(Item("Follow my clock", S.FollowClock, () => { S.FollowClock = true; S.Save(); CallAll("setHour(-1)"); }));
            time.DropDownItems.Add(new ToolStripSeparator());
            foreach (var t in Times)
            {
                string n = t.name;
                time.DropDownItems.Add(Item(t.label, !S.FollowClock && S.TimeName == n, () =>
                {
                    S.FollowClock = false; S.TimeName = n; S.Save(); CallAll("setHour('" + n + "')");
                }));
            }
            menu.Items.Add(time);

            var season = new ToolStripMenuItem("Season");
            foreach (var se in Seasons)
            {
                string id = se.id;
                season.DropDownItems.Add(Item(se.label, S.Season == id, () => { if (S.Season == id) return; S.Season = id; S.Save(); LoadAll(); }));
            }
            menu.Items.Add(season);

            var music = new ToolStripMenuItem("Music");
            foreach (var v in Volumes) { double vol = v.vol; music.DropDownItems.Add(Item(v.name, Math.Abs(S.Volume - vol) < 0.01, () => SetVolume(vol))); }
            menu.Items.Add(music);

            var smooth = new ToolStripMenuItem("Smoothness");
            smooth.DropDownItems.Add(Item("30 frames a second (saves power)", S.Fps == 30, () => SetFps(30)));
            smooth.DropDownItems.Add(Item("60 frames a second", S.Fps == 60, () => SetFps(60)));
            menu.Items.Add(smooth);
            menu.Items.Add(new ToolStripSeparator());

            if (Screen.AllScreens.Length > 1)
                menu.Items.Add(Item("Show on all displays", S.AllDisplays, () => { S.AllDisplays = !S.AllDisplays; S.Save(); RebuildWindows(); }));
            menu.Items.Add(Item("Pause when a window covers it", S.PauseWhenCovered, () => { S.PauseWhenCovered = !S.PauseWhenCovered; S.Save(); }));
            if (S.PauseWhenCovered)
                menu.Items.Add(Item("Unload the scene while it is covered", S.FreeWhenCovered, () => { S.FreeWhenCovered = !S.FreeWhenCovered; S.Save(); CheckCovered(); }));
            menu.Items.Add(Item(S.Paused ? "Resume" : "Pause", false, () => { S.Paused = !S.Paused; CheckCovered(); }));
            bool startup = false; try { startup = Settings.StartWithWindows; } catch { }
            menu.Items.Add(Item("Start with Windows", startup, () => { try { Settings.StartWithWindows = !startup; } catch (Exception ex) { Log.Write("startup: " + ex.Message); } }));
            menu.Items.Add(new ToolStripSeparator());

            if (updater != null && updater.Current == Updater.State.Available)
                menu.Items.Add(new ToolStripMenuItem("Update to version " + updater.NewVersion + " now", null, (s, e) => updater.Install()) { Font = new Font(menu.Font, FontStyle.Bold) });
            else if (updater != null && (updater.Current == Updater.State.Downloading || updater.Current == Updater.State.Installing))
                menu.Items.Add(new ToolStripMenuItem(updater.Message) { Enabled = false });
            var upd = new ToolStripMenuItem("Updates");
            upd.DropDownItems.Add(new ToolStripMenuItem("Version " + Updater.AppVersion) { Enabled = false });
            upd.DropDownItems.Add(Item("Check for updates", false, () => updater?.Check(true)));
            upd.DropDownItems.Add(Item("Install updates automatically", S.AutoUpdate, () => { S.AutoUpdate = !S.AutoUpdate; S.Save(); }));
            menu.Items.Add(upd);
            menu.Items.Add(new ToolStripSeparator());
            menu.Items.Add(Item("Quit Wonders Wallpaper", false, Quit));
        }

        static ToolStripMenuItem Item(string text, bool check, Action act)
        {
            var it = new ToolStripMenuItem(text) { Checked = check };
            it.Click += (s, e) => act();
            return it;
        }

        void SetScene(string id) { S.Scene = id; S.Save(); LoadAll(); icon.Text = "Wonders Wallpaper: " + Scenes.First(s => s.id == id).name; }
        void SetFps(int fps) { S.Fps = fps; S.Save(); CallAll("setFPS(" + fps + ")"); }
        void SetVolume(double v)
        {
            bool wasOn = S.Volume > 0.001, isOn = v > 0.001;
            S.Volume = v; S.Save();
            if (wasOn != isOn) LoadAll();                  // music starts or stops with the page
            else if (forms.Count > 0) forms[0].Call("setVolume(" + v.ToString(CultureInfo.InvariantCulture) + ")");
        }

        /// Says what happened when the person asked, or when an update is waiting and won't install by itself.
        void OnUpdateState(bool user)
        {
            var st = updater.Current;
            if (st == Updater.State.Available && (user || !S.AutoUpdate))
                icon.ShowBalloonTip(8000, "A new version is ready", "Version " + updater.NewVersion + " of Wonders Wallpaper is out. Click the icon, then Update.", ToolTipIcon.Info);
            else if (user && (st == Updater.State.UpToDate || st == Updater.State.Failed))
                icon.ShowBalloonTip(6000, "Wonders Wallpaper", updater.Message, st == Updater.State.Failed ? ToolTipIcon.Warning : ToolTipIcon.Info);
            else if (st == Updater.State.Installing)
                icon.ShowBalloonTip(4000, "Updating Wonders Wallpaper", updater.Message, ToolTipIcon.Info);
        }

        void Quit()
        {
            coverTimer.Stop(); audioTimer.Stop(); updateTimer.Stop();
            SystemEvents.DisplaySettingsChanged -= OnDisplaysChanged;
            icon.Visible = false;
            foreach (var f in forms) { f.Close(); f.Dispose(); }
            forms.Clear();
            Desktop.RestoreWallpaper();
            Log.Write("quit");
            ExitThread();
        }

        /// The taskbar icon, drawn in code: a blue tile with a yellow sun and a stepped white mountain.
        static Icon TrayIcon()
        {
            int n = Math.Max(16, SystemInformation.SmallIconSize.Width);
            using (var bmp = new Bitmap(n, n))
            {
                using (var g = Graphics.FromImage(bmp))
                {
                    g.SmoothingMode = SmoothingMode.AntiAlias;
                    float u = n / 16f;
                    using (var path = new GraphicsPath())
                    {
                        float r = 3 * u;
                        path.AddArc(0, 0, r * 2, r * 2, 180, 90); path.AddArc(n - r * 2, 0, r * 2, r * 2, 270, 90);
                        path.AddArc(n - r * 2, n - r * 2, r * 2, r * 2, 0, 90); path.AddArc(0, n - r * 2, r * 2, r * 2, 90, 90); path.CloseFigure();
                        using (var b = new SolidBrush(Color.FromArgb(47, 111, 196))) g.FillPath(b, path);
                    }
                    g.SmoothingMode = SmoothingMode.None;
                    using (var sun = new SolidBrush(Color.FromArgb(255, 210, 122))) g.FillRectangle(sun, 10 * u, 3 * u, 3 * u, 3 * u);
                    using (var m = new SolidBrush(Color.FromArgb(242, 237, 226)))
                    {
                        g.FillRectangle(m, 2 * u, 11 * u, 12 * u, 2 * u); g.FillRectangle(m, 4 * u, 9 * u, 8 * u, 2 * u);
                        g.FillRectangle(m, 6 * u, 7 * u, 4 * u, 2 * u);
                    }
                }
                IntPtr h = bmp.GetHicon();
                var ico = (Icon)Icon.FromHandle(h).Clone();
                DestroyIcon(h);
                return ico;
            }
        }
        [DllImport("user32.dll")] static extern bool DestroyIcon(IntPtr h);
    }

    /// Hears Explorer restarting (it broadcasts "TaskbarCreated"), so the scenes can be put back behind the icons.
    class ExplorerWatcher : NativeWindow
    {
        readonly uint msg;
        readonly Action onRestart;
        public ExplorerWatcher(Action onRestart)
        {
            this.onRestart = onRestart;
            msg = RegisterWindowMessage("TaskbarCreated");
            CreateHandle(new CreateParams());
        }
        protected override void WndProc(ref Message m)
        {
            if (m.Msg == (int)msg) onRestart();
            base.WndProc(ref m);
        }
        [DllImport("user32.dll", CharSet = CharSet.Unicode)] static extern uint RegisterWindowMessage(string s);
    }
}
