using System;
using System.Drawing;
using System.IO;
using System.Threading.Tasks;
using System.Windows.Forms;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;

namespace WondersWallpaper
{
    /// One borderless window per display, holding the scene in WebView2 and placed behind the desktop icons.
    class WallpaperForm : Form
    {
        public readonly Screen Display;
        public bool PausedState;
        /// When the screen was first seen covered (for unloading after a while); null while any of it shows.
        public DateTime? CoveredSince { get; set; }
        /// The scene is unloaded: its last frame is shown instead (see Free).
        public bool Freed { get; private set; }
        bool keptMusic, restoring;
        readonly PictureBox still = new PictureBox { Dock = DockStyle.Fill, SizeMode = PictureBoxSizeMode.StretchImage, Visible = false, BackColor = Color.Black };
        readonly WebView2 web = new WebView2();
        bool ready;
        string pendingUrl;
        static Task<CoreWebView2Environment> envTask;

        public WallpaperForm(Screen display)
        {
            Display = display;
            Text = "Wonders Wallpaper";
            FormBorderStyle = FormBorderStyle.None;
            ShowInTaskbar = false;
            StartPosition = FormStartPosition.Manual;
            Bounds = display.Bounds;
            BackColor = Color.Black;
            web.Dock = DockStyle.Fill;
            web.DefaultBackgroundColor = Color.Black;
            Controls.Add(web);
            Controls.Add(still);
            still.BringToFront();
        }

        protected override CreateParams CreateParams
        {
            get { var cp = base.CreateParams; cp.ExStyle |= 0x80 /* WS_EX_TOOLWINDOW */ | 0x08000000 /* WS_EX_NOACTIVATE */; return cp; }
        }
        protected override bool ShowWithoutActivation => true;

        protected override async void OnShown(EventArgs e)
        {
            base.OnShown(e);
            Attach();
            await InitWeb();
        }

        public void Attach()
        {
            Desktop.Attach(Handle, Display.Bounds);
            Log.Write("display " + Display.DeviceName + " " + Display.Bounds + ": " + Desktop.Mode);
        }

        async Task InitWeb()
        {
            try
            {
                if (envTask == null)
                {
                    /* the WebView2 loader lives in runtimes\win-<processor>\native next to the exe: point WebView2 at the right one */
                    string arch = System.Runtime.InteropServices.RuntimeInformation.ProcessArchitecture == System.Runtime.InteropServices.Architecture.Arm64 ? "win-arm64"
                        : (Environment.Is64BitProcess ? "win-x64" : "win-x86");
                    string loader = Path.Combine(AppDomain.CurrentDomain.BaseDirectory, "runtimes", arch, "native");
                    if (File.Exists(Path.Combine(loader, "WebView2Loader.dll"))) CoreWebView2Environment.SetLoaderDllFolderPath(loader);
                    Log.Write("WebView2 loader: " + loader);
                    envTask = CoreWebView2Environment.CreateAsync(null, Path.Combine(Settings.Folder, "WebView2"),
                        new CoreWebView2EnvironmentOptions("--autoplay-policy=no-user-gesture-required"));
                }
                var env = await envTask;
                await web.EnsureCoreWebView2Async(env);
                var cw = web.CoreWebView2;
                cw.Settings.AreDefaultContextMenusEnabled = false;
                cw.Settings.AreDevToolsEnabled = false;
                cw.Settings.IsStatusBarEnabled = false;
                cw.Settings.IsZoomControlEnabled = false;
                cw.Settings.AreBrowserAcceleratorKeysEnabled = false;
                cw.SetVirtualHostNameToFolderMapping("scenes.wonders.local", Program.ScenesDir, CoreWebView2HostResourceAccessKind.Allow);
                cw.ProcessFailed += (s, a) => { Log.Write("WebView2 process failed: " + a.ProcessFailedKind + "; reloading"); try { cw.Reload(); } catch { } };
                cw.WebMessageReceived += OnMessage;
                ready = true;
                if (pendingUrl != null) { cw.Navigate(pendingUrl); pendingUrl = null; }
            }
            catch (Exception ex)
            {
                Log.Write("WebView2 could not start: " + ex);
                Program.WebViewFailed(ex);
            }
        }

        // ---------------- unloading while covered (0.6.0) ----------------

        /// Show the scene's last frame in its place and let its memory go: the page is emptied, or, if it plays the music,
        /// replaced by musicUrl (the scene's music alone, scene.html?only=audio, a quarter of the memory). The music starts
        /// again there with a short fade, as it does when the scene comes back (the Mac app crossfades with two pages).
        public async void Free(string musicUrl)
        {
            bool keepMusic = musicUrl != null;
            if (!ready || Freed || restoring) return;
            Freed = true;
            try
            {
                string r = await web.CoreWebView2.ExecuteScriptAsync("window.WallpaperScene && WallpaperScene.snapshot ? WallpaperScene.snapshot(" + Width + ") : null");
                int comma = r.IndexOf(',');
                if (r.StartsWith("\"data:image/") && comma > 0)
                {
                    var bytes = Convert.FromBase64String(r.Substring(comma + 1, r.Length - comma - 2));
                    var old = still.Image;
                    still.Image = Image.FromStream(new MemoryStream(bytes));
                    old?.Dispose();
                    still.Visible = true;
                    still.BringToFront();
                }
                keptMusic = keepMusic;
                web.CoreWebView2.Navigate(keepMusic ? musicUrl : "about:blank");
                if (keepMusic) web.CoreWebView2.MemoryUsageTargetLevel = CoreWebView2MemoryUsageTargetLevel.Low;
                Log.Write("display " + Display.DeviceName + ": scene unloaded while covered" + (keepMusic ? " (music kept)" : ""));
            }
            catch (Exception ex) { Log.Write("unload: " + ex.Message); }
        }

        /// Load the scene again behind its last frame, and show it when it has drawn its first frame.
        public void Restore(string url)
        {
            if (!Freed || restoring) return;
            restoring = true;
            Freed = false;
            try
            {
                if (keptMusic) web.CoreWebView2.MemoryUsageTargetLevel = CoreWebView2MemoryUsageTargetLevel.Normal;
                web.CoreWebView2.Navigate(url);
            }
            catch (Exception ex) { Log.Write("restore: " + ex.Message); ShowScene(); }
            var t = new Timer { Interval = 20000 };   // a scene that never says it is ready is shown anyway
            t.Tick += (s, e) => { t.Stop(); t.Dispose(); if (restoring) ShowScene(); };
            t.Start();
        }

        void ShowScene()
        {
            restoring = false;
            still.Visible = false;
            var old = still.Image; still.Image = null; old?.Dispose();
        }

        void OnMessage(object sender, CoreWebView2WebMessageReceivedEventArgs e)
        {
            try { if (restoring && e.WebMessageAsJson.Contains("\"ready\":true")) ShowScene(); } catch { }
        }

        public void LoadScene(string url)
        {
            PausedState = false;
            if (Freed || restoring) { Freed = false; ShowScene(); }
            if (ready) web.CoreWebView2.Navigate(url); else pendingUrl = url;
        }

        public void Call(string js)
        {
            if (!ready) return;
            try { _ = web.CoreWebView2.ExecuteScriptAsync("window.WallpaperScene && window.WallpaperScene." + js); } catch (Exception ex) { Log.Write("script: " + ex.Message); }
        }
    }
}
