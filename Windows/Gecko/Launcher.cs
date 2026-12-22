using System;
using System.IO;
using System.Text;
using System.Reflection;
using System.Diagnostics;
using System.Threading;
using System.Threading.Tasks;
using System.Net.WebSockets;
using System.Collections.Generic;
using System.Web.Script.Serialization;
using System.Windows.Forms;

[assembly: AssemblyTitle("Luma Gecko")]
[assembly: AssemblyProduct("Luma Gecko")]
[assembly: AssemblyVersion("2.3.0.0")]

static class Launcher {
    static readonly JavaScriptSerializer json=new JavaScriptSerializer {MaxJsonLength=12*1024*1024};
    static readonly string Root=Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),"LumaGecko");
    static readonly string Profile=Path.Combine(Root,"Profile");
    static int serial;
    static string Runtime(){
        foreach(var folder in new[]{Environment.SpecialFolder.ProgramFiles,Environment.SpecialFolder.LocalApplicationData}){
            string path=Path.Combine(Environment.GetFolderPath(folder),"Mozilla Firefox","firefox.exe");
            if(File.Exists(path))return path;
        }
        return null;
    }
    static string Payload(){
        using(var input=Assembly.GetExecutingAssembly().GetManifestResourceStream("Luma.zip"))
        using(var data=new MemoryStream()){input.CopyTo(data);return Convert.ToBase64String(data.ToArray());}
    }
    static async Task<Dictionary<string,object>> Command(ClientWebSocket socket,string method,object args,CancellationToken cancel){
        int id=++serial;
        var data=Encoding.UTF8.GetBytes(json.Serialize(new {id=id,method=method,@params=args}));
        await socket.SendAsync(new ArraySegment<byte>(data),WebSocketMessageType.Text,true,cancel);
        var buffer=new byte[16384];
        using(var message=new MemoryStream()){
            WebSocketReceiveResult result;
            do {
                result=await socket.ReceiveAsync(new ArraySegment<byte>(buffer),cancel);
                if(result.MessageType!=WebSocketMessageType.Text||message.Length+result.Count>8*1024*1024)
                    throw new IOException("Сеанс Firefox закрыт.");
                message.Write(buffer,0,result.Count);
            } while(!result.EndOfMessage);
            var reply=json.Deserialize<Dictionary<string,object>>(Encoding.UTF8.GetString(message.ToArray()));
            if(!reply.ContainsKey("id")||Convert.ToInt32(reply["id"])!=id||!reply.ContainsKey("result"))
                throw new IOException("Firefox не выполнил "+method+". Проверьте версию Firefox и перезапустите Luma.");
            return (Dictionary<string,object>)reply["result"];
        }
    }
    static async Task Run(string runtime){
        Directory.CreateDirectory(Profile);
        // Only a new, application-owned profile receives these initial preferences.
        var settings=Path.Combine(Profile,"user.js");
        if(!File.Exists(settings)){
            File.WriteAllText(settings,
                "user_pref(\"browser.aboutwelcome.enabled\", false);\n"+
                "user_pref(\"browser.shell.checkDefaultBrowser\", false);\n"+
                "user_pref(\"browser.startup.page\", 0);\n"+
                "user_pref(\"network.cookie.cookieBehavior\", 5);\n"+
                "user_pref(\"privacy.trackingprotection.enabled\", true);\n"+
                "user_pref(\"remote.prefs.recommended\", false);\n",Encoding.ASCII);
        }
        var endpoint=Path.Combine(Profile,"WebDriverBiDiServer.json");
        var before=File.GetLastWriteTimeUtc(endpoint);
        var info=new ProcessStartInfo(runtime,"-no-remote -wait-for-browser -profile \""+Profile+"\" --remote-debugging-port 0 about:blank");
        info.UseShellExecute=false;
        info.WorkingDirectory=Path.GetDirectoryName(runtime);
        using(var process=Process.Start(info))
        using(var socket=new ClientWebSocket())
        using(var timeout=new CancellationTokenSource(45000)){
            var cancel=timeout.Token;
            int port=0;
            while(!process.HasExited && !cancel.IsCancellationRequested){
                if(File.Exists(endpoint)&&File.GetLastWriteTimeUtc(endpoint)!=before){
                    try{
                        var config=json.Deserialize<Dictionary<string,object>>(File.ReadAllText(endpoint));
                        if((string)config["ws_host"]!="127.0.0.1")throw new InvalidOperationException("Неверный адрес локального сервера.");
                        port=Convert.ToInt32(config["ws_port"]);
                        if(port>0&&port<=65535)break;
                    }catch(IOException){}catch(ArgumentException){}
                }
                await Task.Delay(150,cancel);
            }
            if(port<=0||process.HasExited)throw new IOException("Не удалось запустить отдельный профиль. Закройте окна Luma Gecko и повторите.");
            socket.Options.Proxy=null;
            await socket.ConnectAsync(new Uri("ws://127.0.0.1:"+port+"/session"),cancel);
            await Command(socket,"session.new",new {capabilities=new {alwaysMatch=new {}}},cancel);
            var addon=await Command(socket,"webExtension.install",new {extensionData=new {type="base64",value=Payload()}},cancel);
            if((string)addon["extension"]!="gecko@luma.invalid")throw new IOException("Не удалось подключить интерфейс Luma.");
            // Keep the one BiDi session occupied. No browsing events are requested.
            await Task.Run(()=>process.WaitForExit());
        }
    }
    [STAThread]
    static void Main(){
        Application.EnableVisualStyles();
        bool first;
        using(var mutex=new Mutex(true,@"Local\Luma.Gecko.2",out first)){
            if(!first){MessageBox.Show("Luma Gecko уже запущена. Перейдите к её окну через Alt+Tab.","Luma Gecko");return;}
            try{
                var exe=Runtime();
                if(exe==null){
                    if(MessageBox.Show("Установите Firefox x64 с сайта Mozilla и снова откройте Luma Gecko. Перейти на сайт?","Luma Gecko",
                        MessageBoxButtons.YesNo,MessageBoxIcon.Information)==DialogResult.Yes) Process.Start("https://www.mozilla.org/firefox/new/");
                    return;
                }
                string consent=Path.Combine(Root,"local-bidi-consent-v1");
                if(!File.Exists(consent)){
                    const string detail="Luma Gecko · экспериментальная версия\n\n"+
                    "Сайты открывает установленный Firefox в отдельном профиле Luma. Временное дополнение меняет новую вкладку, применяет тему и отклоняет необязательные cookie на поддерживаемых страницах.\n\n"+
                    "До закрытия Firefox на компьютере работает локальный WebDriver BiDi. Он даёт управление браузером, поэтому используйте эту версию только на доверенном личном ПК. Для обычной работы без WebDriver есть Luma WebView2.\n\n"+
                    "Разрешить такой запуск Luma Gecko на этом ПК? Решение сохранится в профиле Luma.";
                    if(MessageBox.Show(detail,"Luma Gecko",MessageBoxButtons.YesNo,MessageBoxIcon.Information,MessageBoxDefaultButton.Button2)!=DialogResult.Yes)return;
                    Directory.CreateDirectory(Root); File.WriteAllText(consent,"allowed");
                }
                Task.Run(()=>Run(exe)).GetAwaiter().GetResult();
            }catch(Exception e){
                MessageBox.Show("Luma Gecko не запустилась полностью. Закройте окно этого профиля перед повторным запуском.\n\n"+e.Message,"Luma Gecko",MessageBoxButtons.OK,MessageBoxIcon.Warning);
            }
        }
    }
}
