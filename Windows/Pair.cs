using System;
using System.IO;
using System.Linq;
using System.Net;
using System.Net.NetworkInformation;
using System.Net.Sockets;
using System.Net.Security;
using System.Security.Authentication;
using System.Security.Cryptography;
using System.Security.Cryptography.X509Certificates;
using System.Text;
using System.Threading;
using System.Threading.Tasks;
using System.Windows.Forms;

partial class Browser {
    const int PairPort = 49623;
    CancellationTokenSource pairing;
    static bool Local(IPAddress ip) {
        if (ip.AddressFamily!=AddressFamily.InterNetwork) return false;
        byte[] b=ip.GetAddressBytes();
        return b[0]==10 || (b[0]==192 && b[1]==168) || (b[0]==172 && b[1]>=16 && b[1]<=31);
    }
    static string ReadFrame(Stream s) {
        var len=IPAddress.NetworkToHostOrder(new BinaryReader(s).ReadInt32());
        if (len<=0 || len>1048576) throw new InvalidDataException();
        var data=new byte[len];
        for(int p=0;p<len;) {
            int n=s.Read(data,p,len-p);
            if(n<=0) throw new EndOfStreamException();
            p+=n;
        }
        return new UTF8Encoding(false,true).GetString(data);
    }
    static void WriteFrame(Stream s,string text) {
        var data=Encoding.UTF8.GetBytes(text);
        if(data.Length>1048576) throw new InvalidDataException();
        var size=BitConverter.GetBytes(IPAddress.HostToNetworkOrder(data.Length));
        s.Write(size,0,4); s.Write(data,0,data.Length); s.Flush();
    }
    void StopPair() {
        if(pairing!=null) pairing.Cancel();
        pairing=null;
        Send(new { type="pair", status="Обмен остановлен" });
    }
    async void Pair(string data) {
        if(pairing!=null) return;
        var life=pairing=new CancellationTokenSource(TimeSpan.FromMinutes(3));
        var token=life.Token;
        try {
            string received=await Task.Run(delegate {
                var ip=NetworkInterface.GetAllNetworkInterfaces()
                    .Where(x=>x.OperationalStatus==OperationalStatus.Up)
                    .OrderBy(x=>x.NetworkInterfaceType==NetworkInterfaceType.Wireless80211 ? 0 :
                        x.NetworkInterfaceType==NetworkInterfaceType.Ethernet && x.GetIPProperties().GatewayAddresses.Count>0 ? 1 : 2)
                    .SelectMany(x=>x.GetIPProperties().UnicastAddresses).Select(x=>x.Address).FirstOrDefault(Local);
                if(ip==null) throw new InvalidOperationException("Подключите компьютер к домашней сети.");
                using(var key=new RSACng(2048)) {
                    var request=new CertificateRequest("CN=Luma Pair",key,HashAlgorithmName.SHA256,RSASignaturePadding.Pkcs1);
                    using(var generated=request.CreateSelfSigned(DateTimeOffset.Now.AddMinutes(-5), DateTimeOffset.Now.AddMinutes(10)))
                    using(var cert=new X509Certificate2(generated.Export(X509ContentType.Pfx)))
                    using(var hash=SHA256.Create()) {
                        string pin=BitConverter.ToString(hash.ComputeHash(cert.RawData),0,8).Replace("-","");
                        var server=new TcpListener(ip, PairPort);
                        server.Start(2);
                        using(token.Register(server.Stop)) try {
                            BeginInvoke(new Action(delegate {
                                if(!token.IsCancellationRequested) Send(new {type="pair",ip=ip.ToString(),pin,status="Введите адрес и ключ на телефоне. Ключ действует 3 минуты."});
                            }));
                            using(var peer=server.AcceptTcpClient())
                            using(token.Register(peer.Close))
                            using(var s=new SslStream(peer.GetStream())) {
                                var remote=((IPEndPoint)peer.Client.RemoteEndPoint).Address;
                                if(!Local(remote)) throw new InvalidDataException();
                                s.ReadTimeout=15000;s.WriteTimeout=15000;
                                s.AuthenticateAsServer(cert,false,SslProtocols.Tls12,false);
                                var code=ReadFrame(s);
                                if(!System.Text.RegularExpressions.Regex.IsMatch(code,@"\ALUMA2 [0-9]{6}\z")) throw new InvalidDataException();
                                bool ok=(bool)Invoke(new Func<bool>(delegate {
                                    if(token.IsCancellationRequested || closing) return false;
                                    return ApprovePair(remote.ToString(),code.Substring(6));
                                }));
                                token.ThrowIfCancellationRequested();
                                if(!ok){WriteFrame(s,"NO");throw new OperationCanceledException();}
                                WriteFrame(s,"OK");
                                string phone=ReadFrame(s);
                                if(!phone.StartsWith("{") || !phone.EndsWith("}")) throw new InvalidDataException();
                                WriteFrame(s,data);
                                if(ReadFrame(s)!="DONE") throw new InvalidDataException();
                                return phone;
                            }
                        } finally { server.Stop(); }
                    }
                }
            });
            if(life==pairing) Send(new {type="pair",data=received});
        } catch(Exception e) {
            if(life==pairing) Send(new {type="pair",status=token.IsCancellationRequested?"Время подключения истекло":e is OperationCanceledException?"Обмен отклонён":e is InvalidOperationException?e.Message:"Не удалось подключиться. Проверьте сеть и повторите обмен."});
        } finally { if(life==pairing)pairing=null; life.Dispose(); }
    }
    bool ApprovePair(string peer,string code) {
        return MessageBox.Show(this,"Телефон "+peer+" запрашивает обмен закладками и обычными вкладками.\n\nКод на телефоне совпадает с "+code+"?\n\nПодтвердите только при совпадении.","Luma · Синхронизация",MessageBoxButtons.YesNo,MessageBoxIcon.Question,MessageBoxDefaultButton.Button2)==DialogResult.Yes;
    }
}

