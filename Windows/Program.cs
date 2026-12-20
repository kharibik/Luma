using System;
using System.IO;
using System.Linq;
using System.Drawing;
using System.Runtime.InteropServices;
using System.Reflection;
using System.Windows.Forms;
using System.Threading;
using System.Threading.Tasks;
using System.Web.Script.Serialization;
using Microsoft.Web.WebView2.Core;

[assembly: AssemblyTitle("Luma")]
[assembly: AssemblyDescription("Luma Browser for Windows")]
[assembly: AssemblyProduct("Luma")]
[assembly: AssemblyVersion("2.0.0.0")]

static class Program {
    public static readonly string Root = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "LumaBrowser");
    public static byte[] Resource(string name) {
        using (var stream = Assembly.GetExecutingAssembly().GetManifestResourceStream(name))
        using (var memory = new MemoryStream()) {
            stream.CopyTo(memory);
            return memory.ToArray();
        }
    }

    [STAThread]
    static void Main(string[] args) {
        AppDomain.CurrentDomain.AssemblyResolve += delegate(object sender, ResolveEventArgs e) {
            if (new AssemblyName(e.Name).Name == "Microsoft.Web.WebView2.Core")
                return Assembly.Load(Resource("Core.dll"));
            return null;
        };
        Application.EnableVisualStyles();
        Application.SetCompatibleTextRenderingDefault(false);
        try {
            var sdk = Path.Combine(Root, "SDK", "1.0.4370.26");
            Directory.CreateDirectory(sdk);
            foreach (var name in new [] { "WebView2Loader.dll", "WebView2-LICENSE.txt", "WebView2-NOTICE.txt" }) {
                var file = Path.Combine(sdk, name);
                var bytes = Resource(name);
                if (File.Exists(file) && File.ReadAllBytes(file).SequenceEqual(bytes)) continue;
                var tmp = file + "." + Guid.NewGuid().ToString("N");
                File.WriteAllBytes(tmp, bytes);
                if (File.Exists(file)) File.Replace(tmp, file, null);
                else File.Move(tmp, file);
            }
            Run(sdk, args.Length > 0 ? args[0] : null);
        } catch (Exception ex) { Fail(ex); }
    }

    [System.Runtime.CompilerServices.MethodImpl(System.Runtime.CompilerServices.MethodImplOptions.NoInlining)]
    static void Run(string sdk, string start) {
        CoreWebView2Environment.SetLoaderDllFolderPath(sdk);
        Application.Run(new Browser(start));
    }

    public static void Fail(Exception ex) {
        MessageBox.Show("Не удалось запустить Luma. Проверьте, установлен ли Microsoft Edge WebView2 Runtime.\r\n\r\n" + ex.Message,
            "Luma", MessageBoxButtons.OK, MessageBoxIcon.Error);
    }
}

partial class Browser : Form {
    const string Origin = "https://luma.invalid/";
    readonly Panel pages = new Panel();
    readonly JavaScriptSerializer json = new JavaScriptSerializer { MaxJsonLength = 8388608 };
    CoreWebView2Environment env;
    CoreWebView2Controller shell;
    CoreWebView2 ui;
    string start;
    bool ready, closing, fullscreen;
    int sidebar;
    FormWindowState prevState;
    Rectangle prevBounds;
    readonly string wallpaper = Path.Combine(Program.Root, "wallpaper.bin");
    [DllImport("user32.dll")] static extern bool IsZoomed(IntPtr window);
    [DllImport("user32.dll")] static extern bool ReleaseCapture();
    [DllImport("user32.dll")] static extern IntPtr SendMessage(IntPtr handle, int msg, IntPtr wp, IntPtr lp);
    [DllImport("user32.dll")] static extern int GetDpiForWindow(IntPtr window);
    [DllImport("dwmapi.dll")] static extern int DwmSetWindowAttribute(IntPtr hwnd, int attr, ref int value, int size);

    public Browser(string target) {
        Text = "Luma";
        Icon = Icon.ExtractAssociatedIcon(Application.ExecutablePath);
        start = target;
        AutoScaleMode = AutoScaleMode.None;
        BackColor = Color.FromArgb(32,32,34);
        StartPosition = FormStartPosition.Manual;
        Rectangle r = Screen.FromPoint(Cursor.Position).WorkingArea;
        double scale = GetDpiForWindow(Handle)/96.0;
        var width = Math.Min((int)(1350*scale), (int)(r.Width*.92));
        var height = Math.Min((int)(850*scale), (int)(r.Height*.90));
        Bounds = new Rectangle(r.Left+(r.Width-width)/2, r.Top+(r.Height-height)/2, width,height);
        MinimumSize = new Size((int)(650*scale), (int)(450*scale));
        pages.Visible = false;
        pages.BackColor = Color.White;
        Controls.Add(pages);
        int rounded = 2, dark = 1;
        DwmSetWindowAttribute(Handle,33,ref rounded,4);
        DwmSetWindowAttribute(Handle,20,ref dark,4);
        Shown += Initialize;
        Move += delegate { if (shell != null && !closing) {
            shell.NotifyParentWindowPositionChanged();
            if (active != null && active.C != null) active.C.NotifyParentWindowPositionChanged();
        }};
        Resize += delegate { Arrange(); };
        FormClosing += delegate {
            closing = true;
            if(pairing!=null) pairing.Cancel();
            if(manager!=null)manager.Close();
            foreach (Tab t in tabs) if (t.C != null) t.C.Close();
            if (shell != null) shell.Close();
        };
    }

    // Use the Windows resize frame and replace only the non-client title bar.
    protected override void WndProc(ref Message m) {
        if (m.Msg == 0x83 && m.WParam != IntPtr.Zero) {
            int top = Marshal.ReadInt32(m.LParam, 4);
            if (IsZoomed(m.HWnd) && !fullscreen) {
                int left = Marshal.ReadInt32(m.LParam,0);
                base.WndProc(ref m);
                top += Marshal.ReadInt32(m.LParam,0) - left;
                Marshal.WriteInt32(m.LParam,4,top);
            }
            m.Result = IntPtr.Zero; return;
        }
        base.WndProc(ref m);
        if (m.Msg == 0x2E0 && shell != null) BeginInvoke(new Action(Arrange));
        if (m.Msg == 0x5 && ready && !closing) Send(new { type = "window", maximized = IsZoomed(Handle) });
    }

    void ToggleFull() {
        if (!fullscreen && (active == null || active.Home)) return;
        if (!fullscreen) {
            prevState = WindowState;
            prevBounds = prevState == FormWindowState.Normal ? Bounds : RestoreBounds;
            Rectangle area = Screen.FromControl(this).Bounds;
            fullscreen = true;
            WindowState = FormWindowState.Normal;
            Bounds = area;
        } else {
            fullscreen = false;
            Bounds = prevBounds;
            WindowState = prevState;
        }
        Arrange();
        if (active != null && active.C != null && !active.Home) FocusView(active.C);
    }

    void Arrange() {
        if (closing || shell == null) return;
        bool shown = WindowState != FormWindowState.Minimized;
        bool showWeb = shown && active != null && !active.Home && active.C != null;
        if (!shown) {
            shell.IsVisible = false;
            if (active != null && active.C != null) active.C.IsVisible = false;
            return;
        }
        shell.IsVisible = !fullscreen;
        shell.Bounds = ClientRectangle;
        double d = shell.RasterizationScale;
        int top = fullscreen ? 0 : (int)Math.Round(98*d);
        int side = fullscreen ? 0 : (int)Math.Round(sidebar*d);
        int edge = fullscreen || IsZoomed(Handle) ? 0 : 4;
        pages.SetBounds(edge,top,Math.Max(1,ClientSize.Width-edge*2-side),Math.Max(1,ClientSize.Height-top-edge));
        if (showWeb) {
            active.C.Bounds = pages.ClientRectangle;
            active.C.IsVisible = true;
        }
        pages.Visible = showWeb;
        if (showWeb) pages.BringToFront();
    }

    void FocusView(CoreWebView2Controller c) {
        if (c != null && !closing && c.IsVisible && WindowState != FormWindowState.Minimized)
            c.MoveFocus(CoreWebView2MoveFocusReason.Programmatic);
    }

    async void Initialize(object sender, EventArgs args) {
        try {
            var options = new CoreWebView2EnvironmentOptions();
            options.AreBrowserExtensionsEnabled=true;
            options.Language = "ru-RU";
            env = await CoreWebView2Environment.CreateAsync(null, Path.Combine(Program.Root,"Data"), options);
            if (closing) return;
            var config = env.CreateCoreWebView2ControllerOptions();
            config.ProfileName = "Interface";
            shell = await env.CreateCoreWebView2ControllerAsync(Handle, config);
            if (closing) { shell.Close(); return; }
            shell.DefaultBackgroundColor = BackColor;
            shell.AllowExternalDrop = false;
            shell.AcceleratorKeyPressed += Shortcut;
            shell.RasterizationScaleChanged += delegate { Arrange(); };
            ui = shell.CoreWebView2;
            ui.Settings.AreDevToolsEnabled = false;
            ui.Settings.AreDefaultContextMenusEnabled = false;
            ui.Settings.AreBrowserAcceleratorKeysEnabled = false;
            ui.Settings.IsStatusBarEnabled = false;
            ui.Settings.IsZoomControlEnabled = false;
            ui.Settings.IsPinchZoomEnabled = false;
            ui.Settings.IsNonClientRegionSupportEnabled = true;
            ui.Settings.AreHostObjectsAllowed = false;
            ui.Settings.IsPasswordAutosaveEnabled = false;
            ui.Settings.IsGeneralAutofillEnabled = false;
            ui.NavigationStarting += delegate(object o, CoreWebView2NavigationStartingEventArgs a) { a.Cancel = a.Uri != Origin; };
            ui.NewWindowRequested += delegate(object o, CoreWebView2NewWindowRequestedEventArgs a) { a.Handled = true; };
            ui.AddWebResourceRequestedFilter("*",CoreWebView2WebResourceContext.All);
            ui.WebResourceRequested += ResourceRequested;
            ui.WebMessageReceived += Message;
            Arrange();
            ui.Navigate(Origin);
        } catch (Exception ex) { if (!closing) { Program.Fail(ex); Close(); } }
    }

    void ResourceRequested(object sender, CoreWebView2WebResourceRequestedEventArgs e) {
        string url = e.Request.Uri.Split('?')[0];
        string file = url.StartsWith(Origin,StringComparison.Ordinal) ? url.Substring(Origin.Length) : "-";
        string mime = "text/plain";
        byte[] content = null;
        try {
            switch(file) {
                case "": file = "index.html"; mime = "text/html"; break;
                case "style.css": mime = "text/css"; break;
                case "ui.js": mime = "application/javascript"; break;
                case "lake.png": mime = "image/png"; break;
                case "mark.svg": mime = "image/svg+xml"; break;
                case "background":
                    mime = "image/png"; content = File.ReadAllBytes(wallpaper); break;
                default: file = null; break;
            }
            if (file != null && content == null) content = Program.Resource(file);
        } catch (IOException) { content = null; }
        e.Response = env.CreateWebResourceResponse(new MemoryStream(content ?? new byte[0]),content==null ? 404 : 200,
            content==null ? "Not Found" : "OK", "Content-Type: "+mime+"\r\nCache-Control: no-store\r\nX-Content-Type-Options: nosniff\r\n");
    }

    void SelectWallpaper() {
        using (var dlg = new OpenFileDialog { Title="Выберите фон Luma", Filter="Изображения|*.png;*.jpg;*.jpeg;*.bmp" }) {
            if (dlg.ShowDialog(this) != DialogResult.OK) return;
            try {
                using (var pic = Image.FromFile(dlg.FileName)) {
                    double ratio = Math.Min(1,3200.0/Math.Max(pic.Width,pic.Height));
                    using (var b = new Bitmap(pic,Math.Max(1,(int)(pic.Width*ratio)),Math.Max(1,(int)(pic.Height*ratio)))) {
                        b.Save(wallpaper,System.Drawing.Imaging.ImageFormat.Png);
                    }
                }
                Send(new { type="picture" });
            } catch (Exception) { Toast("Не удалось загрузить изображение"); }
        }
    }

    void Send(object message) {
        if (ready && !closing && ui != null) ui.PostWebMessageAsJson(json.Serialize(message));
    }
    void Toast(string text) { Send(new { type="toast", text }); }
    void Command(string name) { Send(new { type="action", name }); }
    void FocusShell(string action) {
        if (fullscreen) ToggleFull();
        FocusView(shell);
        Command(action);
    }
}

