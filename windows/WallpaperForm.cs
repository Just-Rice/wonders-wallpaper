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
                ready = true;
                if (pendingUrl != null) { cw.Navigate(pendingUrl); pendingUrl = null; }
            }
            catch (Exception ex)
            {
                Log.Write("WebView2 could not start: " + ex);
                Program.WebViewFailed(ex);
            }
        }

        public void LoadScene(string url)
        {
            PausedState = false;
            if (ready) web.CoreWebView2.Navigate(url); else pendingUrl = url;
        }

        public void Call(string js)
        {
            if (!ready) return;
            try { _ = web.CoreWebView2.ExecuteScriptAsync("window.WallpaperScene && window.WallpaperScene." + js); } catch (Exception ex) { Log.Write("script: " + ex.Message); }
        }
    }
}
