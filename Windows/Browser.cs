using System;
using System.IO;
using System.Drawing;
using System.Linq;
using System.Windows.Forms;
using System.Collections.Generic;
using System.Threading.Tasks;
using System.Runtime.InteropServices;
using Microsoft.Web.WebView2.Core;

partial class Browser {
    const string HomeUrl = "https://luma-home.invalid/";
    class Tab {
        public int Id;
        public CoreWebView2Controller C;
        public CoreWebView2 Web { get { return C == null ? null : C.CoreWebView2; } }
        public string Extension;
        public bool Options(string url){return Extension!=null && url!=null && url.StartsWith("chrome-extension://"+Extension+"/",StringComparison.Ordinal);}
        public string Url="", Caption="", Image="", Pending;
        public bool Private, Busy, Starting, Muted, Playing;
        public bool Home { get { return Url == ""; } }
        public ulong Nav;
    }
    class Transfer {
        public int Id;
        public CoreWebView2DownloadOperation Op;
        public DateTime Last = DateTime.MinValue;
    }
    readonly string guardDisabled=Path.Combine(Program.Root,"cookie-guard.off");
    readonly string cookieScript=System.Text.Encoding.UTF8.GetString(Program.Resource("cookie-guard.js"));
    bool CookieGuard {get {return !File.Exists(guardDisabled);}}
    async void ApplyCookieGuard(Tab t, bool enabled) {
        try {
            if(t.Web==null)return;
            t.Web.Profile.PreferredTrackingPreventionLevel=enabled ?
                CoreWebView2TrackingPreventionLevel.Strict : CoreWebView2TrackingPreventionLevel.Balanced;
            if(!enabled && Allowed(t.Url))await t.Web.ExecuteScriptAsync("window.dispatchEvent(new Event('luma-cookie-stop'))");
        } catch(Exception) { if(Alive(t)) Toast("Не удалось изменить защиту от отслеживания"); }
    }
    async void GuardPage(Tab t) {
        try { await t.Web.ExecuteScriptAsync(cookieScript); }
        catch(Exception) { /* A navigation may have destroyed the document. */ }
    }
    readonly List<Tab> tabs = new List<Tab>();
    readonly Stack<string> recent = new Stack<string>();
    readonly List<Transfer> downloads = new List<Transfer>();
    Tab active;
    int serial = 0;
    bool Alive(Tab t) { return !closing && tabs.Contains(t); }

    static bool Allowed(string url) {
        Uri dest;
        return url != null && url.Length <= 16384 && Uri.TryCreate(url,UriKind.Absolute,out dest)
            && (dest.Scheme=="http" || dest.Scheme=="https") && dest.Host.Length > 0;
    }
    static string TrimText(string text, int limit) {
        if (String.IsNullOrEmpty(text)) return "";
        return text.Length > limit ? text.Substring(0,limit) : text;
    }

    void Publish() {
        if (closing || !ready || active == null) return;
        var a = active;
        var w = a.Web;
        Text = a.Private ? "Инкогнито — Luma" : (a.Home ? "Новая вкладка" : a.Caption) + " — Luma";
        Send(new { type = "state", active = a.Id, incognito=a.Private, url = a.Url, loading = a.Busy,
            back = w!=null && w.CanGoBack, forward = w!=null && w.CanGoForward,
            zoom = w==null ? 100 : (int)Math.Round(a.C.ZoomFactor*100),
            tabs = tabs.Select(t=>new {id=t.Id, incognito=t.Private, url=t.Private?"":t.Url, title=t.Home && t.Private?"Инкогнито":t.Home ? "Новая вкладка" : t.Caption,
                icon=t.Image, home=t.Home, loading=t.Busy, muted=t.Muted, audio=t.Playing}).ToArray() });
    }

    void ActivateTab(Tab t, bool focus) {
        if (t==null) return;
        if (fullscreen) ToggleFull();
        if (active!=null && active!=t && active.C!=null) active.C.IsVisible=false;
        active = t;
        Arrange();
        Publish();
        if (focus) FocusView(t.Home || t.C==null ? shell : t.C);
    }
    Tab AddTab(string url, bool foreground, bool secret=false) {
        var t = new Tab { Id=++serial,Private=secret };
        tabs.Add(t);
        if (foreground || active==null) ActivateTab(t,true);
        else Publish();
        if (Allowed(url)) Navigate(t,url);
        else if (foreground) FocusShell("address");
        return t;
    }

    void RemoveTab(Tab t) {
        int i = tabs.IndexOf(t);
        if (i<0) return;
        if (tabs.Count==1) { Close(); return; }
        if (!t.Private && !t.Home && Allowed(t.Url)) recent.Push(t.Url);
        if (fullscreen && active==t) ToggleFull();
        tabs.RemoveAt(i);
        if (t.C!=null) { t.C.Close(); t.C=null; }
        if (active==t) ActivateTab(tabs[Math.Min(i,tabs.Count-1)],true);
        else Publish();
    }

    async void Navigate(Tab t,string dest) {
        if (!Alive(t) || (!Allowed(dest) && !t.Options(dest) && dest!=HomeUrl)) { Toast("Укажите адрес HTTP или HTTPS"); return; }
        if (fullscreen && active==t) ToggleFull();
        try {
            if (t.C!=null && t.Pending==null) {
                t.Web.Navigate(dest);
                if (active==t && !t.Home) FocusView(t.C);
                return;
            }
            t.Pending=dest;
            t.Busy=true;
            Publish();
            if (t.Starting) return;
            t.Starting = true;
            var config = env.CreateCoreWebView2ControllerOptions();
            config.ProfileName = t.Private?"LumaPrivate":"Web";
            config.IsInPrivateModeEnabled=t.Private;
            var c = await env.CreateCoreWebView2ControllerAsync(pages.Handle,config);
            if (!Alive(t)) { c.Close(); return; }
            c.IsVisible=false;
            t.C=c;
            c.Bounds = pages.ClientRectangle;
            c.AcceleratorKeyPressed += Shortcut;
            c.ZoomFactorChanged += delegate { if (Alive(t) && t==active) Publish(); };
            c.GotFocus += delegate { if (Alive(t) && active==t) Command("blur"); };
            var w = t.Web;
            w.Settings.IsWebMessageEnabled=false;
            ApplyCookieGuard(t,CookieGuard);
            w.Settings.AreHostObjectsAllowed=false;
            w.Settings.IsPasswordAutosaveEnabled=false;
            w.Settings.IsGeneralAutofillEnabled=false;
            w.AddWebResourceRequestedFilter(HomeUrl+"*", CoreWebView2WebResourceContext.Document);
            w.WebResourceRequested += delegate(object s, CoreWebView2WebResourceRequestedEventArgs e) {
                e.Response=env.CreateWebResourceResponse(new MemoryStream(System.Text.Encoding.UTF8.GetBytes("<!doctype html><title>Luma</title>")),200,"OK","Content-Type: text/html\r\nContent-Security-Policy: default-src 'none'\r\n");
            };
            w.NavigationStarting += delegate(object s, CoreWebView2NavigationStartingEventArgs e) {
                if (!Alive(t) || (!Allowed(e.Uri) && !t.Options(e.Uri))) { e.Cancel = true; return; }
                t.Nav=e.NavigationId;
                if (t.Pending==null) { t.Busy=true; Publish(); }
            };
            w.SourceChanged += delegate(object s, CoreWebView2SourceChangedEventArgs e) {
                if (!Alive(t)) return;
                UpdateSource(t,e.IsNewDocument);
            };
            w.DocumentTitleChanged += delegate {
                if (Alive(t) && !t.Home) {
                    t.Caption=TrimText(w.DocumentTitle,140);
                    if (String.IsNullOrWhiteSpace(t.Caption)) t.Caption=SiteName(t.Url);
                    Publish();
                }
            };
            w.HistoryChanged += delegate { if (Alive(t)) Publish(); };
            w.NavigationCompleted += delegate(object s, CoreWebView2NavigationCompletedEventArgs e) {
                if (!Alive(t) || t.Nav!=e.NavigationId) return;
                if (t.Pending!=null) {
                    var next = t.Pending;
                    t.Pending=null;
                    t.Starting=false;
                    if (next!=HomeUrl) { w.Navigate(next); return; }
                }
                t.Busy=false;
                UpdateSource(t,false);
                if (e.IsSuccess && !t.Home && Allowed(t.Url) && CookieGuard) GuardPage(t);
                if (!t.Private && e.IsSuccess && !t.Home && Allowed(t.Url)) {
                    Send(new {type="visit",url=t.Url,title=t.Caption});
                }
            };
            w.FaviconChanged += delegate { UpdateFavicon(t); };
            w.IsDocumentPlayingAudioChanged += delegate {
                if (Alive(t)) { t.Playing=w.IsDocumentPlayingAudio; Publish(); }
            };
            w.IsMutedChanged += delegate { if (Alive(t)) { t.Muted=w.IsMuted; Publish(); } };
            w.NewWindowRequested += delegate(object s, CoreWebView2NewWindowRequestedEventArgs e) {
                e.Handled=true;
                if (!Alive(t) || !e.IsUserInitiated || !Allowed(e.Uri)) return;
                string url=e.Uri;
                bool focus=e.WindowFeatures.HasPosition || IsKeyPressed(Keys.ShiftKey) || !IsKeyPressed(Keys.ControlKey);
                BeginInvoke(new Action(delegate { if (!closing) AddTab(url,focus,t.Private); }));
            };
            w.LaunchingExternalUriScheme += delegate(object s, CoreWebView2LaunchingExternalUriSchemeEventArgs e) {
                e.Cancel=true;
                if (e.IsUserInitiated && active==t) Toast("Внешние протоколы отключены");
            };
            w.ContainsFullScreenElementChanged += delegate {
                if (Alive(t) && t==active && !t.Home && w.ContainsFullScreenElement!=fullscreen) ToggleFull();
            };
            w.DownloadStarting += delegate(object s, CoreWebView2DownloadStartingEventArgs e) {
                if(t.Private)return;
                var job = new Transfer {Id=++serial,Op=e.DownloadOperation};
                downloads.Insert(0,job);
                job.Op.BytesReceivedChanged += delegate { UpdateTransfer(job,false); };
                job.Op.StateChanged += delegate { UpdateTransfer(job,true); };
                UpdateTransfer(job,true);
            };
            w.WindowCloseRequested += delegate { if (Alive(t) && tabs.Count>1) BeginInvoke(new Action(delegate { RemoveTab(t); })); };
            w.ProcessFailed += delegate(object s, CoreWebView2ProcessFailedEventArgs e) {
                if (Alive(t) && e.ProcessFailedKind==CoreWebView2ProcessFailedKind.RenderProcessExited) {
                    t.Busy=false; Publish(); Toast("Вкладка остановлена. Нажмите Ctrl+R для перезагрузки.");
                }
            };
            // A real first navigation gives each tab its own Back entry for the start page.
            w.Navigate(HomeUrl);
        } catch (Exception ex) {
            if (!Alive(t)) return;
            t.Starting=t.Busy=false; t.Pending=null;
            Publish();
            Toast("Не удалось открыть страницу. "+ex.Message);
        }
    }

    void UpdateSource(Tab t, bool newDoc) {
        var w=t.Web;
        var url=w.Source;
        if (url==HomeUrl || url=="about:blank") url="";
        bool wasHome=t.Home;
        if (newDoc || t.Url!=url) {
            t.Url=url;
            if (newDoc) { t.Image=""; t.Caption=SiteName(url); }
        }
        if (!t.Busy && !t.Home && !String.IsNullOrWhiteSpace(w.DocumentTitle)) t.Caption=TrimText(w.DocumentTitle,140);
        if (t==active && wasHome!=t.Home) {
            if (fullscreen && t.Home) ToggleFull();
            if (t.Home) t.C.IsVisible=false;
            Arrange();
            FocusView(t.Home ? shell : t.C);
        }
        Publish();
    }
    static string SiteName(string address) {
        Uri u;
        return Uri.TryCreate(address,UriKind.Absolute,out u) ? u.Host : "";
    }
    async void UpdateFavicon(Tab t) {
        if (!Alive(t) || t.Home) return;
        var nav=t.Nav;
        try {
            using (var stream=await t.Web.GetFaviconAsync(CoreWebView2FaviconImageFormat.Png))
            using (var data=new MemoryStream()) {
                if (stream==null || !Alive(t) || t.Nav!=nav) return;
                stream.CopyTo(data);
                if (data.Length>0 && data.Length<65536) {
                    t.Image="data:image/png;base64,"+Convert.ToBase64String(data.ToArray()); Publish();
                }
            }
        } catch (Exception) { /* A missing favicon is optional. */ }
    }
    void UpdateTransfer(Transfer job,bool force) {
        if (closing || (!force && (DateTime.UtcNow-job.Last).TotalMilliseconds<350)) return;
        job.Last=DateTime.UtcNow;
        var op=job.Op;
        Send(new { type="download", id=job.Id, name=Path.GetFileName(op.ResultFilePath),
            state=op.State.ToString(), done=op.BytesReceived, total=op.TotalBytesToReceive });
    }

    public class ActionData {
        public string cmd { get; set; }
        public string value { get; set; }
        public int id { get; set; }
        public int pos { get; set; }
    }

    void Message(object sender, CoreWebView2WebMessageReceivedEventArgs e) {
        if (closing || e.Source!=Origin) return;
        try {
            ActionData m = json.Deserialize<ActionData>(e.WebMessageAsJson);
            if (m.cmd=="ready") {
                ready=true;
                Send(new { type="init", cookieGuard=CookieGuard, picture=File.Exists(wallpaper), engine=env.BrowserVersionString, maximized=IsZoomed(Handle) });
                if (active==null) { AddTab(start,true); start=null; }
                else Publish();
                return;
            }
            if (!ready || active==null) return;
            var t=tabs.Find(tab=>tab.Id==m.id);
            switch (m.cmd) {
                case "cookieGuard":
                    try {
                        if(m.id==1)File.Delete(guardDisabled);else File.WriteAllText(guardDisabled,"off");
                        foreach(var page in tabs)ApplyCookieGuard(page,m.id==1);
                        Send(new {type="guard",enabled=CookieGuard});
                    } catch(IOException) { Send(new {type="guard",enabled=CookieGuard});Toast("Не удалось сохранить настройку"); }
                    break;
                case "open": Navigate(active,m.value); break;
                case "private": AddTab(null,true,true); break;
                case "pair": Pair(m.value); break;
                case "unpair": StopPair(); break;
                case "options":case "store":case "install":case "toggle":case "remove": Store(m.cmd,m.value); break;
                case "new": AddTab(m.value,true,active.Private && Allowed(m.value)); break;
                case "background": if (Allowed(m.value)) AddTab(m.value,false,active.Private); break;
                case "switch": ActivateTab(t,true); break;
                case "close": if (t!=null) RemoveTab(t); break;
                case "move":
                    if (t!=null && m.pos>=0 && m.pos<tabs.Count) { tabs.Remove(t); tabs.Insert(m.pos,t); Publish(); }
                    break;
                case "mute": if (t!=null && t.Web!=null) t.Web.IsMuted=!t.Web.IsMuted; break;
                case "panel": sidebar=Math.Max(0,Math.Min(380,m.id)); Arrange(); break;
                case "picture": BeginInvoke(new Action(SelectWallpaper)); break;
                case "cancel":
                    var job = downloads.Find(x=>x.Id==m.id);
                    if (job!=null && job.Op.State==CoreWebView2DownloadState.InProgress) job.Op.Cancel();
                    break;
                case "folder":
                    var transfer = downloads.Find(x=>x.Id==m.id);
                    string dir=transfer==null ? (active.Web==null ? null : active.Web.Profile.DefaultDownloadFolderPath) :
                        Path.GetDirectoryName(transfer.Op.ResultFilePath);
                    if (dir!=null && Directory.Exists(dir))
                        System.Diagnostics.Process.Start(Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.Windows),"explorer.exe"), "\""+dir+"\"");
                    break;
                case "clearHistory":
                    recent.Clear();
                    var web = tabs.FirstOrDefault(x=>!x.Private && x.Web!=null);
                    if (web!=null) web.Web.Profile.ClearBrowsingDataAsync(CoreWebView2BrowsingDataKinds.BrowsingHistory);
                    break;
                case "maximize": WindowState=IsZoomed(Handle)?FormWindowState.Normal:FormWindowState.Maximized; break;
                case "minimize": WindowState=FormWindowState.Minimized; break;
                case "quit": BeginInvoke(new Action(Close)); break;
                case "resize":
                    if (m.id>=10 && m.id<=17 && !IsZoomed(Handle) && !fullscreen) {
                        int hit=m.id;
                        BeginInvoke(new Action(delegate {
                            if (!IsKeyPressed(Keys.LButton)) return;
                            ReleaseCapture();
                            Point p=Cursor.Position;
                            SendMessage(Handle,0xA1,new IntPtr(hit),new IntPtr((p.Y<<16)|(p.X&65535)));
                        }));
                    }
                    break;
                default: Do(m.cmd); break;
            }
        } catch(Exception ex) { Toast("Ошибка действия. "+ex.Message); }
    }

    void Do(string cmd) {
        var t=active;
        if (t==null || closing) return;
        var w=t.Web;
        switch(cmd) {
            case "back": if (w!=null && w.CanGoBack) { w.GoBack(); if (!t.Home) FocusView(t.C); } break;
            case "forward": if (w!=null && w.CanGoForward) { w.GoForward(); if (!t.Home) FocusView(t.C); } break;
            case "stop": if (w!=null) w.Stop(); t.Busy=false; Publish(); break;
            case "reload": if (!t.Home) w.Reload(); else Command("refresh"); break;
            case "home": if (!t.Home) Navigate(t,HomeUrl); else FocusShell("address"); break;
            case "private": AddTab(null,true,true); break;
            case "new": AddTab(null,true); break;
            case "restore": if (recent.Count>0) AddTab(recent.Pop(),true); else Toast("Нет закрытых вкладок"); break;
            case "close": RemoveTab(t); break;
            case "next": case "previous":
                ActivateTab(tabs[(tabs.IndexOf(t)+tabs.Count+(cmd=="next"?1:-1))%tabs.Count],true); break;
            case "plus": case "minus": case "reset":
                if (!t.Home) t.C.ZoomFactor=cmd=="reset"?1:Math.Max(.3,Math.Min(4,Math.Round(t.C.ZoomFactor+(cmd=="plus"?.1:-.1),2)));
                break;
            case "full": ToggleFull(); break;
            case "escape":
                if (fullscreen) {
                    if (w!=null && w.ContainsFullScreenElement) w.ExecuteScriptAsync("document.exitFullscreen().catch(()=>{})");
                    ToggleFull();
                } else if (t.Busy && w!=null) w.Stop();
                break;
            case "address": case "favorite": case "history": case "bookmarks": case "downloads": case "settings":
                FocusShell(cmd); break;
        }
    }
    [DllImport("user32.dll")] static extern short GetKeyState(int key);
    bool IsKeyPressed(Keys key) { return GetKeyState((int)key)<0; }
    void Shortcut(object sender, CoreWebView2AcceleratorKeyPressedEventArgs e) {
        if (closing || !ready || (e.KeyEventKind!=CoreWebView2KeyEventKind.KeyDown &&
            e.KeyEventKind!=CoreWebView2KeyEventKind.SystemKeyDown)) return;
        Keys k=(Keys)e.VirtualKey;
        bool ctrl=IsKeyPressed(Keys.ControlKey), shift=IsKeyPressed(Keys.ShiftKey), alt=IsKeyPressed(Keys.Menu);
        string cmd=null;
        if (ctrl && !alt) {
            switch(k) {
                case Keys.N: cmd=shift?"private":"new"; break;
                case Keys.T: cmd=shift?"restore":"new"; break;
                case Keys.W: case Keys.F4: cmd="close"; break;
                case Keys.E: case Keys.K: case Keys.L: cmd="address"; break;
                case Keys.Tab: cmd=shift?"previous":"next"; break;
                case Keys.PageDown: cmd="next"; break;
                case Keys.PageUp: cmd="previous"; break;
                case Keys.R: cmd="reload"; break;
                case Keys.D: cmd="favorite"; break;
                case Keys.B: cmd="bookmarks"; break;
                case Keys.H: cmd="history"; break;
                case Keys.J: cmd="downloads"; break;
                case Keys.Oemplus: case Keys.Add: cmd="plus"; break;
                case Keys.OemMinus: case Keys.Subtract: cmd="minus"; break;
                case Keys.D0: case Keys.NumPad0: cmd="reset"; break;
                case Keys.Oemcomma: cmd="settings"; break;
            }
            if (k>=Keys.D1 && k<=Keys.D9) cmd="select";
        } else if (alt) {
            if (k==Keys.Left) cmd="back";
            if (k==Keys.Right) cmd="forward";
            if (k==Keys.Home) cmd="home";
            if (k==Keys.D) cmd="address";
        } else {
            if (k==Keys.F5) cmd="reload";
            if (k==Keys.F6) cmd="address";
            if (k==Keys.F11) cmd="full";
            if (k==Keys.Escape && (fullscreen || (sender!=shell && active!=null && active.Busy))) cmd="escape";
        }
        if (cmd==null) return;
        e.Handled=true;
        BeginInvoke(new Action(delegate {
            if (closing) return;
            if (cmd=="select") {
                int i=k==Keys.D9 ? tabs.Count-1 : (int)k-(int)Keys.D1;
                if (i>=0 && i<tabs.Count) ActivateTab(tabs[i],true);
            } else Do(cmd);
        }));
    }
}
