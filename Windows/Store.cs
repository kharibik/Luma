using System;
using System.IO;
using System.IO.Compression;
using System.Net;
using System.Text;
using System.Text.RegularExpressions;
using System.Linq;
using System.Security.Cryptography;
using System.Collections.Generic;
using System.Threading.Tasks;
using System.Web.Script.Serialization;
using System.Windows.Forms;
using Microsoft.Web.WebView2.Core;

partial class Browser {
    CoreWebView2Controller manager;
    bool storeBusy;
    string addOns=Path.Combine(Program.Root,"Extensions");
    static int Number(BinaryReader r) {
        int n=0;
        for(int shift=0;shift<28;shift+=7) {
            byte b=r.ReadByte(); n|=(b&127)<<shift;
            if(b<128)return n;
        }
        throw new InvalidDataException();
    }
    static IEnumerable<byte[]> Fields(byte[] bytes,int index) {
        using(var r=new BinaryReader(new MemoryStream(bytes))) {
            while(r.BaseStream.Position<bytes.Length){
                int tag=Number(r);
                if((tag&7)!=2) throw new InvalidDataException();
                int n=Number(r);
                if(n>bytes.Length-r.BaseStream.Position)throw new InvalidDataException();
                byte[] field=r.ReadBytes(n);
                if(tag>>3==index) yield return field;
            }
        }
    }
    // Read the RSA SubjectPublicKeyInfo in a CRX3 developer proof.
    static byte[] Der(BinaryReader r,int expected) {
        if(r.ReadByte()!=expected)throw new InvalidDataException();
        int n=r.ReadByte();
        if(n==129)n=r.ReadByte();
        else if(n==130)n=r.ReadByte()*256+r.ReadByte();
        else if(n>=128)throw new InvalidDataException();
        byte[] value=r.ReadBytes(n);
        if(n!=value.Length)throw new InvalidDataException();
        return value;
    }
    static RSAParameters Parameters(byte[] spki) {
        var r=new BinaryReader(new MemoryStream(spki));
        r=new BinaryReader(new MemoryStream(Der(r,48)));
        Der(r,48);
        var bits=Der(r,3);
        if(bits[0]!=0)throw new InvalidDataException();
        r=new BinaryReader(new MemoryStream(bits,1,bits.Length-1));
        r=new BinaryReader(new MemoryStream(Der(r,48)));
        return new RSAParameters {Modulus=Der(r,2).SkipWhile(v=>v==0).ToArray(),Exponent=Der(r,2)};
    }
    static string Verify(byte[] file, string id, out int offset) {
        var reader=new BinaryReader(new MemoryStream(file));
        if(reader.ReadUInt32()!=0x34327243 || reader.ReadInt32()!=3)throw new InvalidDataException("Требуется пакет CRX3.");
        int n=reader.ReadInt32();
        if(n<=0||n>1048576||n+12>=file.Length)throw new InvalidDataException();
        offset=12+n;
        var header=reader.ReadBytes(n);
        var signed=Fields(header,10000).Single();
        var signedId=Fields(signed,1).Single();
        using(var hash=SHA256.Create()){
            var prefix=Encoding.ASCII.GetBytes("CRX3 SignedData\0").Concat(BitConverter.GetBytes(signed.Length)).Concat(signed).ToArray();
            hash.TransformBlock(prefix,0,prefix.Length,prefix,0);
            hash.TransformFinalBlock(file,offset,file.Length-offset);
            var digest=hash.Hash; hash.Initialize();
            foreach(var proof in Fields(header,2)) {
                var key=Fields(proof,1).Single();
                var keyId=hash.ComputeHash(key).Take(16).ToArray();
                var name=new string(keyId.SelectMany(x=>new[]{(char)('a'+(x>>4)),(char)('a'+(x&15))}).ToArray());
                if(name!=id || !keyId.SequenceEqual(signedId))continue;
                using(var rsa=new RSACng()){
                    rsa.ImportParameters(Parameters(key));
                    if(rsa.VerifyHash(digest,Fields(proof,2).Single(),HashAlgorithmName.SHA256,RSASignaturePadding.Pkcs1))
                        return Convert.ToBase64String(key);
                }
            }
        }
        throw new InvalidDataException("Не удалось подтвердить подпись расширения.");
    }
    static byte[] Download(string id,string version) {
        string url="https://clients2.google.com/service/update2/crx?response=redirect&prodversion="+Uri.EscapeDataString(version)+"&acceptformat=crx3&x=id%3D"+id+"%26installsource%3Dondemand%26uc";
        for(int i=0;i<6;i++) {
            var uri=new Uri(url);
            if(uri.Scheme!="https" || !(uri.Host.EndsWith(".google.com")||uri.Host.EndsWith(".googleusercontent.com")||uri.Host.EndsWith(".gstatic.com"))) throw new InvalidDataException("Неизвестный источник пакета.");
            var req=(HttpWebRequest)WebRequest.Create(uri);
            req.AllowAutoRedirect=false;req.Timeout=req.ReadWriteTimeout=30000;
            using(var response=(HttpWebResponse)req.GetResponse()) {
                if((int)response.StatusCode/100==3){url=response.Headers["Location"];continue;}
                if(response.StatusCode!=HttpStatusCode.OK)throw new InvalidDataException("Магазин не выдал пакет.");
                using(var src=response.GetResponseStream())using(var dst=new MemoryStream()){
                    byte[] buffer=new byte[65536];int count;
                    while((count=src.Read(buffer,0,buffer.Length))>0) {
                        if(dst.Length+count>67108864)throw new InvalidDataException("Размер пакета превышает 64 МБ.");
                        dst.Write(buffer,0,count);
                    }
                    return dst.ToArray();
                }
            }
        }
        throw new InvalidDataException();
    }
    static string Prepare(byte[] file,string id,string path) {
        int offset;
        string key=Verify(file,id,out offset);
        Directory.CreateDirectory(path);
        long total=0;
        using(var zip=new ZipArchive(new MemoryStream(file,offset,file.Length-offset),ZipArchiveMode.Read)) {
            if(zip.Entries.Count>20000)throw new InvalidDataException();
            foreach(var entry in zip.Entries) {
                var name=entry.FullName;
                if(name.StartsWith("_metadata/")||name.EndsWith("/"))continue;
                if(name.Contains("\\") || name.Contains(":") || name.Split('/').Any(s=>s.Length==0||s.TrimEnd(' ','.')!=s||Regex.IsMatch(s,@"^(CON|PRN|AUX|NUL|COM[0-9]|LPT[0-9])(\.|$)",RegexOptions.IgnoreCase))) throw new InvalidDataException();
                var target=Path.GetFullPath(Path.Combine(path,name));
                if(!target.StartsWith(path+Path.DirectorySeparatorChar,StringComparison.OrdinalIgnoreCase))throw new InvalidDataException();
                Directory.CreateDirectory(Path.GetDirectoryName(target));
                using(var stream=entry.Open()) using(var dst=new FileStream(target,FileMode.CreateNew,FileAccess.Write)) {
                    byte[] block=new byte[16384];int count;
                    while((count=stream.Read(block,0,block.Length))>0){
                        total+=count;
                        if(total>268435456)throw new InvalidDataException();
                        dst.Write(block,0,count);
                    }
                }
            }
        }
        var js=new JavaScriptSerializer();
        string manifest=Path.Combine(path,"manifest.json");
        var m=js.Deserialize<Dictionary<string,object>>(File.ReadAllText(manifest));
        if(Convert.ToInt32(m["manifest_version"])!=3)throw new InvalidDataException("Поддерживаются только расширения Manifest V3.");
        if(m.ContainsKey("key") && (string)m["key"]!=key)throw new InvalidDataException();
        m["key"]=key;
        File.WriteAllText(manifest,js.Serialize(m),new UTF8Encoding(false));
        string title=m["name"].ToString();
        if(title.StartsWith("__MSG_"))title=id=="ddkjiahejlhfcafbddmgiahcphecmpfh"?"uBlock Origin Lite":id=="mnjggcdmjocbbbhaepdhchncahnbgone"?"SponsorBlock":"Расширение";
        var access=new List<string>();
        foreach(string kind in new[]{"permissions","host_permissions"}) if(m.ContainsKey(kind))
            access.AddRange(((System.Collections.IEnumerable)m[kind]).Cast<object>().Select(x=>x.ToString()));
        if(m.ContainsKey("content_scripts"))foreach(var script in (System.Collections.IEnumerable)m["content_scripts"]) {
            var cfg=script as Dictionary<string,object>;
            if(cfg!=null && cfg.ContainsKey("matches"))access.AddRange(((System.Collections.IEnumerable)cfg["matches"]).Cast<object>().Select(x=>x.ToString()));
        }
        var permissions=String.Join(", ",access.Distinct());
        if(permissions.Length>520)permissions=permissions.Substring(0,520)+"… (список сокращён)";
        return TrimText(title,70)+"  "+m["version"]+"\n"+id+"\n\nРазрешения и сайты\n"+permissions;
    }
    string ExtensionDir(string id) {
        if(id==null || !Regex.IsMatch(id,@"\A[a-p]{32}\z") || !Directory.Exists(addOns)) return null;
        return Directory.GetDirectories(addOns,id+"-*").Where(d=>Regex.IsMatch(Path.GetFileName(d),@"\A[a-p]{32}-[a-f0-9]{32}\z"))
            .OrderByDescending(Directory.GetCreationTimeUtc).FirstOrDefault();
    }
    string OptionUrl(string id){
        try {
            var dir=ExtensionDir(id);
            if(dir==null)return null;
            var m=json.Deserialize<Dictionary<string,object>>(File.ReadAllText(Path.Combine(dir,"manifest.json")));
            string file=m.ContainsKey("options_page")?m["options_page"] as string:null;
            if(m.ContainsKey("options_ui"))file=((Dictionary<string,object>)m["options_ui"])["page"] as string;
            if(String.IsNullOrEmpty(file))return null;
            var url=new Uri(new Uri("chrome-extension://"+id+"/"),file);
            return url.Scheme=="chrome-extension" && url.Host==id?url.AbsoluteUri:null;
        }catch{return null;}
    }
    bool ApproveExtension(string details) {
        return MessageBox.Show(this,details+"\n\nРасширения могут читать и менять содержимое сайтов. Установить в обычный профиль Luma?","Luma · Chrome Web Store",MessageBoxButtons.YesNo,MessageBoxIcon.Question,MessageBoxDefaultButton.Button2)==DialogResult.Yes;
    }
    async void Store(string action,string id) {
        if(storeBusy)return;
        storeBusy=true;
        string status="", staging=null;
        try {
            if(action!="store"&&action!="install"&&ExtensionDir(id)==null)throw new InvalidDataException("Расширение не найдено");
            if(manager==null) {
                var opt=env.CreateCoreWebView2ControllerOptions();opt.ProfileName="Web";
                manager=await env.CreateCoreWebView2ControllerAsync(pages.Handle,opt);
                if(closing){manager.Close();return;}
                manager.IsVisible=false;
            }
            var p=manager.CoreWebView2.Profile;
            var list=await p.GetBrowserExtensionsAsync();
            var existing=list.FirstOrDefault(e=>e.Id==id);
            if(action=="options" && existing!=null && existing.IsEnabled) {
                var url=OptionUrl(id);
                if(url!=null) {
                    var tab=AddTab(null,true);tab.Extension=id;
                    Navigate(tab,url);
                }
            } else if(action=="install" && existing==null) {
                if(!Regex.IsMatch(id,@"\A[a-p]{32}\z"))throw new InvalidDataException("Укажите ссылку из Chrome Web Store.");
                string version=env.BrowserVersionString.Split(' ')[0];
                staging=Path.Combine(addOns,id+"-"+Guid.NewGuid().ToString("N"));
                var info=await Task.Run(()=>Prepare(Download(id,version),id,staging));
                if(!closing && ApproveExtension(info)) {
                    var item=await p.AddBrowserExtensionAsync(staging);
                    staging=null;
                    status=item.Name+" установлено. Обновите открытые страницы.";
                } else status="Установка отменена";
            } else if(action=="install"){status="Расширение уже установлено";
            } else if(existing!=null && action=="remove"){
                var folder=ExtensionDir(id);
                await existing.RemoveAsync();
                if(folder!=null)try{Directory.Delete(folder,true);}catch(IOException){}catch(UnauthorizedAccessException){}
                status="Расширение удалено из профиля";
            } else if(existing!=null && action=="toggle"){
                await existing.EnableAsync(!existing.IsEnabled); status="Обновите открытые страницы";
            }
        } catch(Exception e){ status="Ошибка. "+TrimText(e.Message,180); }
        if(staging!=null && Directory.Exists(staging)) try{Directory.Delete(staging,true);}catch{}
        try{
            if(!closing && manager!=null) {
                var list=await manager.CoreWebView2.Profile.GetBrowserExtensionsAsync();
                Send(new{type="store",status,items=list.Where(x=>ExtensionDir(x.Id)!=null).Select(x=>new{id=x.Id,name=x.Name,enabled=x.IsEnabled,options=OptionUrl(x.Id)!=null}).ToArray()});
            } else Send(new{type="store",status});
        }catch{Send(new{type="store",status="Расширения недоступны. Обновите WebView2."});}
        storeBusy=false;
    }
}


