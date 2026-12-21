using System;
using System.Collections.Generic;
using System.Globalization;
using System.IO;
using Microsoft.Win32;

namespace WondersWallpaper
{
    /// The user's choices, kept as simple key=value lines in %LOCALAPPDATA%\Wonders Wallpaper\settings.txt.
    class Settings
    {
        public string Scene = "taj-mahal";
        public bool FollowClock = true;
        public double Hour = 17.3;
        public string TimeName = "golden"; // a named time of day (dawn, noon, golden...), worked out by the scene; "" = use Hour
        public string Season = "auto";     // auto (by the date at the scene's place), spring, summer, autumn or winter
        public double Volume = 0.35;     // 0 = music off
        public int Fps = 30;
        public bool AllDisplays = true;
        public bool PauseWhenCovered = true;
        public bool FreeWhenCovered = true;   // unload the scene after 20 s covered (0.6.0); the music plays on
        public bool Paused = false;
        public bool AutoUpdate = true;

        public static readonly string Folder = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "Wonders Wallpaper");
        static string FilePath => Path.Combine(Folder, "settings.txt");

        public static Settings Load()
        {
            var s = new Settings();
            try
            {
                if (!File.Exists(FilePath)) return s;
                var d = new Dictionary<string, string>();
                foreach (var line in File.ReadAllLines(FilePath)) { int i = line.IndexOf('='); if (i > 0) d[line.Substring(0, i).Trim()] = line.Substring(i + 1).Trim(); }
                var ci = CultureInfo.InvariantCulture;
                if (d.TryGetValue("scene", out var v)) s.Scene = v;
                if (d.TryGetValue("followClock", out v)) s.FollowClock = v == "1";
                if (d.TryGetValue("hour", out v)) double.TryParse(v, NumberStyles.Float, ci, out s.Hour);
                s.TimeName = d.TryGetValue("timeName", out v) ? v : "";   // settings from before 0.5.0 keep their hour
                if (d.TryGetValue("season", out v) && Array.IndexOf(new[] { "auto", "spring", "summer", "autumn", "winter" }, v) >= 0) s.Season = v;
                if (d.TryGetValue("volume", out v)) double.TryParse(v, NumberStyles.Float, ci, out s.Volume);
                if (d.TryGetValue("fps", out v)) int.TryParse(v, out s.Fps);
                if (d.TryGetValue("allDisplays", out v)) s.AllDisplays = v == "1";
                if (d.TryGetValue("pauseWhenCovered", out v)) s.PauseWhenCovered = v == "1";
                if (d.TryGetValue("freeWhenCovered", out v)) s.FreeWhenCovered = v == "1";
                if (d.TryGetValue("autoUpdate", out v)) s.AutoUpdate = v == "1";
                if (s.Fps != 60) s.Fps = 30;
            }
            catch (Exception e) { Log.Write("settings: " + e.Message); }
            return s;
        }

        public void Save()
        {
            try
            {
                Directory.CreateDirectory(Folder);
                var ci = CultureInfo.InvariantCulture;
                File.WriteAllLines(FilePath, new[] {
                    "scene=" + Scene, "followClock=" + (FollowClock ? "1" : "0"), "hour=" + Hour.ToString(ci), "timeName=" + TimeName, "season=" + Season, "volume=" + Volume.ToString(ci),
                    "fps=" + Fps, "allDisplays=" + (AllDisplays ? "1" : "0"), "pauseWhenCovered=" + (PauseWhenCovered ? "1" : "0"), "freeWhenCovered=" + (FreeWhenCovered ? "1" : "0"), "autoUpdate=" + (AutoUpdate ? "1" : "0") });
            }
            catch (Exception e) { Log.Write("settings: " + e.Message); }
        }

        const string RunKey = @"Software\Microsoft\Windows\CurrentVersion\Run";
        public static bool StartWithWindows
        {
            get { using (var k = Registry.CurrentUser.OpenSubKey(RunKey)) return k?.GetValue("Wonders Wallpaper") != null; }
            set
            {
                using (var k = Registry.CurrentUser.CreateSubKey(RunKey))
                {
                    if (value) k.SetValue("Wonders Wallpaper", "\"" + System.Windows.Forms.Application.ExecutablePath + "\"");
                    else k.DeleteValue("Wonders Wallpaper", false);
                }
            }
        }
    }

    /// A short log for troubleshooting: %LOCALAPPDATA%\Wonders Wallpaper\log.txt (kept under 200 KB).
    static class Log
    {
        static readonly object Gate = new object();
        public static void Write(string msg)
        {
            try
            {
                lock (Gate)
                {
                    Directory.CreateDirectory(Settings.Folder);
                    string p = Path.Combine(Settings.Folder, "log.txt");
                    if (File.Exists(p) && new FileInfo(p).Length > 200_000) File.Delete(p);
                    File.AppendAllText(p, DateTime.Now.ToString("yyyy-MM-dd HH:mm:ss ") + msg + Environment.NewLine);
                }
            }
            catch { }
        }
    }
}
