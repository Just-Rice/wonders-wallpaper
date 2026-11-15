using System;
using System.Drawing;
using System.Runtime.InteropServices;
using System.Text;
using System.Windows.Forms;

namespace WondersWallpaper
{
    /// Puts a window behind the desktop icons. Explorer draws the icons in a window called SHELLDLL_DefView and the
    /// picture behind them in a WorkerW window. Sending Progman the undocumented message 0x052C makes Explorer create
    /// that WorkerW; our window then becomes its child. Windows 11 24H2 moved the WorkerW inside Progman, so there the
    /// window becomes a child of Progman placed just below the icons. If neither works the window stays at the bottom
    /// of the ordinary window stack, which still shows the scene, but over the icons.
    static class Desktop
    {
        public static string Mode = "not attached";

        public static IntPtr Attach(IntPtr hwnd, Rectangle screenBounds)
        {
            IntPtr progman = FindWindow("Progman", null);
            if (progman == IntPtr.Zero) { Mode = "no Progman window"; return PlaceAtBottom(hwnd, screenBounds); }
            SendMessageTimeout(progman, 0x052C, new IntPtr(0xD), new IntPtr(0x1), SMTO_NORMAL, 1000, out _);
            SendMessageTimeout(progman, 0x052C, IntPtr.Zero, IntPtr.Zero, SMTO_NORMAL, 1000, out _);

            IntPtr defViewParent = IntPtr.Zero, workerw = IntPtr.Zero;
            EnumWindows((top, p) =>
            {
                IntPtr dv = FindWindowEx(top, IntPtr.Zero, "SHELLDLL_DefView", null);
                if (dv != IntPtr.Zero) { defViewParent = top; workerw = FindWindowEx(IntPtr.Zero, top, "WorkerW", null); }
                return true;
            }, IntPtr.Zero);

            Rectangle virt = SystemInformation.VirtualScreen;
            if (workerw != IntPtr.Zero && defViewParent != progman)
            {
                MakeChild(hwnd, workerw);
                SetWindowPos(hwnd, IntPtr.Zero, screenBounds.X - virt.X, screenBounds.Y - virt.Y, screenBounds.Width, screenBounds.Height, SWP_NOACTIVATE | SWP_SHOWWINDOW | SWP_NOZORDER);
                Mode = "behind the icons (WorkerW)";
                return workerw;
            }
            IntPtr innerWorker = FindWindowEx(progman, IntPtr.Zero, "WorkerW", null);
            IntPtr defView = FindWindowEx(progman, IntPtr.Zero, "SHELLDLL_DefView", null);
            if (defView != IntPtr.Zero)
            {
                MakeChild(hwnd, progman);
                SetWindowPos(hwnd, defView, screenBounds.X - virt.X, screenBounds.Y - virt.Y, screenBounds.Width, screenBounds.Height, SWP_NOACTIVATE | SWP_SHOWWINDOW);
                Mode = innerWorker != IntPtr.Zero ? "behind the icons (Progman, Windows 11 24H2+)" : "behind the icons (Progman)";
                return progman;
            }
            Mode = "bottom of the window stack (desktop host not found)";
            return PlaceAtBottom(hwnd, screenBounds);
        }

        static IntPtr PlaceAtBottom(IntPtr hwnd, Rectangle b)
        {
            SetWindowPos(hwnd, HWND_BOTTOM, b.X, b.Y, b.Width, b.Height, SWP_NOACTIVATE | SWP_SHOWWINDOW);
            return IntPtr.Zero;
        }

        static void MakeChild(IntPtr hwnd, IntPtr parent)
        {
            int style = GetWindowLong(hwnd, GWL_STYLE);
            style = (style & ~WS_POPUP & ~WS_CAPTION & ~WS_THICKFRAME) | WS_CHILD;
            SetWindowLong(hwnd, GWL_STYLE, style);
            SetParent(hwnd, parent);
        }

        /// Ask Explorer to repaint the normal wallpaper (used when we quit).
        public static void RestoreWallpaper()
        {
            var sb = new StringBuilder(520);
            if (SystemParametersInfo(SPI_GETDESKWALLPAPER, (uint)sb.Capacity, sb, 0))
                SystemParametersInfo(SPI_SETDESKWALLPAPER, 0, sb, SPIF_SENDCHANGE);
        }

        /// The window in front, if it fills (or is maximised on) the given screen: the scene there can pause.
        public static bool IsScreenCovered(Rectangle screenBounds)
        {
            IntPtr fg = GetForegroundWindow();
            if (fg == IntPtr.Zero) return false;
            var cls = new StringBuilder(64);
            GetClassName(fg, cls, cls.Capacity);
            string c = cls.ToString();
            if (c == "Progman" || c == "WorkerW" || c == "Shell_TrayWnd" || c == "Shell_SecondaryTrayWnd") return false;
            if (!IsWindowVisible(fg) || IsIconic(fg)) return false;
            if (!GetWindowRect(fg, out RECT r)) return false;
            var wr = Rectangle.FromLTRB(r.Left, r.Top, r.Right, r.Bottom);
            if (!wr.IntersectsWith(screenBounds)) return false;
            if (IsZoomed(fg)) return Screen.FromHandle(fg).Bounds == screenBounds;
            var inter = Rectangle.Intersect(wr, screenBounds);
            return inter.Width * (long)inter.Height >= screenBounds.Width * (long)screenBounds.Height * 95 / 100;
        }

        const uint SMTO_NORMAL = 0, SWP_NOACTIVATE = 0x10, SWP_SHOWWINDOW = 0x40, SWP_NOZORDER = 0x4;
        const int GWL_STYLE = -16, WS_CHILD = 0x40000000, WS_POPUP = unchecked((int)0x80000000), WS_CAPTION = 0x00C00000, WS_THICKFRAME = 0x00040000;
        const uint SPI_GETDESKWALLPAPER = 0x73, SPI_SETDESKWALLPAPER = 0x14, SPIF_SENDCHANGE = 0x2;
        static readonly IntPtr HWND_BOTTOM = new IntPtr(1);
        [StructLayout(LayoutKind.Sequential)] struct RECT { public int Left, Top, Right, Bottom; }
        delegate bool EnumWindowsProc(IntPtr hwnd, IntPtr lParam);
        [DllImport("user32.dll", CharSet = CharSet.Unicode)] static extern IntPtr FindWindow(string cls, string name);
        [DllImport("user32.dll", CharSet = CharSet.Unicode)] static extern IntPtr FindWindowEx(IntPtr parent, IntPtr after, string cls, string name);
        [DllImport("user32.dll")] static extern IntPtr SendMessageTimeout(IntPtr hWnd, uint msg, IntPtr wParam, IntPtr lParam, uint flags, uint timeout, out IntPtr result);
        [DllImport("user32.dll")] static extern bool EnumWindows(EnumWindowsProc cb, IntPtr lParam);
        [DllImport("user32.dll")] static extern IntPtr SetParent(IntPtr child, IntPtr parent);
        [DllImport("user32.dll")] static extern bool SetWindowPos(IntPtr hWnd, IntPtr after, int x, int y, int cx, int cy, uint flags);
        [DllImport("user32.dll")] static extern int GetWindowLong(IntPtr hWnd, int idx);
        [DllImport("user32.dll")] static extern int SetWindowLong(IntPtr hWnd, int idx, int value);
        [DllImport("user32.dll")] static extern IntPtr GetForegroundWindow();
        [DllImport("user32.dll", CharSet = CharSet.Unicode)] static extern int GetClassName(IntPtr hWnd, StringBuilder name, int max);
        [DllImport("user32.dll")] static extern bool GetWindowRect(IntPtr hWnd, out RECT rect);
        [DllImport("user32.dll")] static extern bool IsZoomed(IntPtr hWnd);
        [DllImport("user32.dll")] static extern bool IsIconic(IntPtr hWnd);
        [DllImport("user32.dll")] static extern bool IsWindowVisible(IntPtr hWnd);
        [DllImport("user32.dll", CharSet = CharSet.Unicode)] static extern bool SystemParametersInfo(uint action, uint param, StringBuilder value, uint winIni);
    }
}
