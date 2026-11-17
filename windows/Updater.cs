using System;
using System.Diagnostics;
using System.IO;
using System.IO.Compression;
using System.Net;
using System.Security.Cryptography;
using System.Text;
using System.Text.RegularExpressions;
using System.Threading;
using System.Threading.Tasks;
using System.Windows.Forms;

namespace WondersWallpaper
{
    /// Keeps the app up to date from the website. update.json there names the newest version and where its zip is.
    /// Checked 30 seconds after start and every 6 hours. A newer version is installed at once (the default) or offered
    /// in the menu. Installing: download the zip, check its SHA-256, unpack it, then a small script waits for this app to
    /// quit, copies the new files over the app folder and starts it again.
    class Updater
    {
        public const string Feed = "https://wonders-wallpaper.pages.dev/update.json";
        public enum State { Idle, Checking, UpToDate, Available, Downloading, Installing, Failed }

        public State Current { get; private set; } = State.Idle;
        public string NewVersion { get; private set; }
        public string Message { get; private set; }
        public static readonly string AppVersion = CleanVersion(Application.ProductVersion);

        readonly SynchronizationContext ui;
        readonly Func<bool> autoInstall;
        readonly Action<bool> changed;      // bool: the check was asked for by the person (so say the outcome)
        readonly Action quitForUpdate;
        string zipUrl, sha256;

        public Updater(SynchronizationContext ui, Func<bool> autoInstall, Action<bool> changed, Action quitForUpdate)
        {
            this.ui = ui; this.autoInstall = autoInstall; this.changed = changed; this.quitForUpdate = quitForUpdate;
            try { ServicePointManager.SecurityProtocol |= SecurityProtocolType.Tls12; } catch { }
        }

        public bool Busy => Current == State.Checking || Current == State.Downloading || Current == State.Installing;

        static string CleanVersion(string v) { int i = v.IndexOf('+'); return i >= 0 ? v.Substring(0, i) : v; }

        public static bool IsNewer(string a, string b)
        {
            var x = a.Split('.'); var y = b.Split('.');
            for (int i = 0; i < Math.Max(x.Length, y.Length); i++)
            {
                int p = 0, q = 0;
                if (i < x.Length) int.TryParse(x[i], out p);
                if (i < y.Length) int.TryParse(y[i], out q);
                if (p != q) return p > q;
            }
            return false;
        }

        void Set(State s, string message, bool user) { ui.Post(_ => { Current = s; Message = message; changed(user); }, null); }

        WebClient Client()
        {
            var wc = new WebClient();
            wc.Headers[HttpRequestHeader.UserAgent] = "WondersWallpaper/" + AppVersion + " (Windows)";
            wc.Headers[HttpRequestHeader.CacheControl] = "no-cache";
            return wc;
        }

        public void Check(bool user)
        {
            if (Busy) return;
            Current = State.Checking; changed(false);
            Task.Run(() =>
            {
                try
                {
                    string json;
                    using (var wc = Client()) json = wc.DownloadString(Feed + "?t=" + DateTime.UtcNow.Ticks);
                    string version = Regex.Match(json, "\"version\"\\s*:\\s*\"([^\"]+)\"").Groups[1].Value;
                    string win = Regex.Match(json, "\"windows\"\\s*:\\s*\\{([^}]*)\\}").Groups[1].Value;
                    string url = Regex.Match(win, "\"url\"\\s*:\\s*\"([^\"]+)\"").Groups[1].Value;
                    string sha = Regex.Match(win, "\"sha256\"\\s*:\\s*\"([0-9a-fA-F]{64})\"").Groups[1].Value;
                    if (version == "" || url == "" || sha == "") throw new Exception("update.json is incomplete");
                    if (!IsNewer(version, AppVersion)) { Set(State.UpToDate, "You have the latest version (" + AppVersion + ").", user); return; }
                    zipUrl = url; sha256 = sha.ToLowerInvariant();
                    ui.Post(_ =>
                    {
                        NewVersion = version; Current = State.Available; Message = "Version " + version + " is available."; changed(user);
                        if (autoInstall()) Install();
                    }, null);
                }
                catch (Exception ex)
                {
                    Log.Write("update check: " + ex.Message);
                    // a failed background check is retried later without bothering anyone
                    Set(user ? State.Failed : State.Idle, user ? "Couldn't reach the update server. Check the internet connection and try again." : null, user);
                }
            });
        }

        public void Install()
        {
            if (Current != State.Available || zipUrl == null) return;
            string version = NewVersion, url = zipUrl, sha = sha256;
            Current = State.Downloading; Message = "Downloading version " + version + "…"; changed(false);
            string tmp = Path.Combine(Path.GetTempPath(), "WondersWallpaperUpdate-" + Guid.NewGuid().ToString("N"));
            Task.Run(() =>
            {
                try
                {
                    Directory.CreateDirectory(tmp);
                    string zip = Path.Combine(tmp, "update.zip");
                    using (var wc = Client()) wc.DownloadFile(url, zip);
                    using (var f = File.OpenRead(zip))
                    using (var h = SHA256.Create())
                    {
                        var sb = new StringBuilder();
                        foreach (var b in h.ComputeHash(f)) sb.Append(b.ToString("x2"));
                        if (sb.ToString() != sha) throw new Exception("the download was damaged (checksum mismatch)");
                    }
                    string unpacked = Path.Combine(tmp, "new");
                    ZipFile.ExtractToDirectory(zip, unpacked);
                    string src = Path.Combine(unpacked, "Wonders Wallpaper");
                    if (!File.Exists(Path.Combine(src, "WondersWallpaper.exe"))) throw new Exception("the zip has no WondersWallpaper.exe");

                    string appDir = AppDomain.CurrentDomain.BaseDirectory.TrimEnd('\\');
                    string probe = Path.Combine(appDir, ".update-probe");
                    try { File.WriteAllText(probe, "x"); File.Delete(probe); }
                    catch { throw new UnauthorizedAccessException("the app folder can't be written to"); }

                    // waits for this app to quit, copies the new files over the app folder, starts it again, tidies up
                    int pid = Process.GetCurrentProcess().Id;
                    string script = Path.Combine(Path.GetTempPath(), "WondersWallpaperUpdate-" + pid + ".cmd");
                    File.WriteAllText(script, string.Join("\r\n", new[] {
                        "@echo off",
                        ":wait",
                        "tasklist /FI \"PID eq " + pid + "\" 2>nul | find \"" + pid + "\" >nul && (timeout /t 1 /nobreak >nul & goto wait)",
                        "robocopy \"" + src + "\" \"" + appDir + "\" /E /R:5 /W:1 /NFL /NDL /NJH /NJS /NP >nul",
                        "start \"\" \"" + Path.Combine(appDir, "WondersWallpaper.exe") + "\"",
                        "rmdir /s /q \"" + tmp + "\"",
                        "del \"%~f0\"" }) + "\r\n", Encoding.ASCII);
                    Log.Write("update: installing " + version + " from " + url);
                    ui.Post(_ =>
                    {
                        Current = State.Installing; Message = "Installing version " + version + ". The wallpaper restarts in a moment."; changed(false);
                        Process.Start(new ProcessStartInfo("cmd.exe", "/c \"" + script + "\"") { CreateNoWindow = true, UseShellExecute = false, WindowStyle = ProcessWindowStyle.Hidden });
                        quitForUpdate();
                    }, null);
                }
                catch (UnauthorizedAccessException)
                {
                    Log.Write("update: app folder not writable");
                    Set(State.Failed, "Version " + version + " is out, but Windows doesn't let the app replace itself in its folder. Download it from the website instead.", true);
                    try { Directory.Delete(tmp, true); } catch { }
                }
                catch (Exception ex)
                {
                    Log.Write("update: " + ex.Message);
                    Set(State.Failed, "The update didn't finish (" + ex.Message + "). It will be tried again later.", true);
                    try { Directory.Delete(tmp, true); } catch { }
                }
            });
        }
    }
}
