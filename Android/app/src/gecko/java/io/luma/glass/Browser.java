package io.luma.glass;

import android.annotation.SuppressLint;
import android.app.*;
import android.content.*;
import android.graphics.*;
import android.net.Uri;
import android.os.*;
import android.view.*;
import android.view.inputmethod.InputMethodManager;
import android.webkit.*;
import android.widget.*;
import android.window.OnBackInvokedDispatcher;
import org.json.*;
import org.mozilla.geckoview.*;
import android.webkit.WebMessage;
import java.util.ArrayList;
import java.util.Collections;
import java.io.*;

public final class Browser extends Activity {
    private static final String ORIGIN="https://"+Navigation.UI;
    private static final int WALL=41, UPLOAD=42;
    private FrameLayout root, pages;
    private WebView shell;
    private WebMessagePort port;
    private SharedPreferences prefs;
    private File wall;
    private final ArrayList<Tab> tabs=new ArrayList<>();
    private Tab active;
    private int serial, top,bottom,ime,left,right;
    private boolean overlay,alive=true,ready,dark;
    private android.window.SplashScreenView launch;
    private boolean painted;
    private volatile boolean filtering;
    private boolean cookieGuard;
    
    private ValueCallback<Uri[]> chooser;
    private String pending;
    private static class Tab {
        int id,progress=100;
        String url="",title="",lastVisit="",error="";
        GeckoView web;
        GeckoSession session;
        boolean secret,back,forward;
        String addonHost;
        boolean accepts(String url){
            return Navigation.web(url)||(addonHost!=null&&url!=null&&url.startsWith("moz-extension://"+addonHost+"/"));
        }
        boolean home(){return web==null;}
    }
    private static JSONObject obj(Object... kv){
        JSONObject o=new JSONObject();
        try{for(int i=0;i<kv.length;i+=2)o.put((String)kv[i],kv[i+1]);}catch(JSONException ignored){}
        return o;
    }
    private int px(int d){return Math.round(d*getResources().getDisplayMetrics().density);}
    private int dp(int p){return Math.round(p/getResources().getDisplayMetrics().density);}
    private void send(JSONObject o){
        if(!alive||port==null)return;
        try{port.postMessage(new WebMessage(o.toString()));}catch(IllegalStateException ignored){}
    }
    private void notice(String t){if(alive)Toast.makeText(this,t,Toast.LENGTH_SHORT).show();}
    private static String clip(String text,int limit){return text==null?"":text.substring(0,Math.min(text.length(),limit));}
    private static String host(String url){
        String h=Uri.parse(url).getHost();return h==null?"":h;
    }
    private String fromIntent(Intent in){
        if(in!=null && Intent.ACTION_VIEW.equals(in.getAction())&&Navigation.web(in.getDataString()))return in.getDataString();
        return null;
    }
    @Override public void onCreate(Bundle b){
        super.onCreate(b);
        getSplashScreen().setOnExitAnimationListener(view->{
            if(painted){view.remove();return;}
            launch=view;
            view.postDelayed(this::finishLaunch,12000);
        });
        pending=fromIntent(getIntent());
        prefs=getSharedPreferences("Luma",MODE_PRIVATE);
        wall=new File(getFilesDir(),"backdrop.jpg");
        filtering=prefs.getBoolean("filter",true);
        cookieGuard=prefs.getBoolean("cookieGuard",true);
        dark=prefs.getBoolean("dark",true);
        getWindow().setDecorFitsSystemWindows(false);
        getWindow().setNavigationBarContrastEnforced(false);
        root=new FrameLayout(this);
        root.setBackgroundColor(0xff162453);
        shell=new WebView(this);
        shell.setBackgroundColor(0xff162453);
        root.addView(shell,new FrameLayout.LayoutParams(-1,-1));
        pages=new FrameLayout(this);
        pages.setVisibility(View.GONE);
        root.addView(pages,new FrameLayout.LayoutParams(-1,-1));
        root.setOnApplyWindowInsetsListener((v,insets)->{
            Insets safe=insets.getInsets(WindowInsets.Type.systemBars()|WindowInsets.Type.displayCutout());
            left=safe.left;right=safe.right;top=safe.top;bottom=safe.bottom;
            ime=insets.getInsets(WindowInsets.Type.ime()).bottom;
            layout();
            return WindowInsets.CONSUMED;
        });
        setContentView(root);
        getOnBackInvokedDispatcher().registerOnBackInvokedCallback(OnBackInvokedDispatcher.PRIORITY_DEFAULT,this::back);
        setupShell();
    }
    private void finishLaunch(){
        painted=true;
        if(launch!=null){launch.remove();launch=null;}
    }
    @Override protected void onNewIntent(Intent in){
        super.onNewIntent(in);
        String url=fromIntent(in);
        if(url==null)return;
        if(!ready){pending=url;return;}
        closeVideo();newTab(url);
    }
    private void layout(){
        int key=ime>bottom?ime:0;
        FrameLayout.LayoutParams p=(FrameLayout.LayoutParams)shell.getLayoutParams();
        if(p.bottomMargin!=key){p.bottomMargin=key;shell.setLayoutParams(p);}
        FrameLayout.LayoutParams frame=(FrameLayout.LayoutParams)pages.getLayoutParams();
        int below=key>0?key:(bottom+px(120));
        if(full){frame.setMargins(0,0,0,0);pages.setLayoutParams(frame);return;}
        if(frame.leftMargin!=left||frame.rightMargin!=right||frame.topMargin!=top||frame.bottomMargin!=below){
            frame.setMargins(left,top,right,below);pages.setLayoutParams(frame);
        }
        send(obj("type","insets","top",dp(top),"bottom",key>0?0:dp(bottom),"left",dp(left),"right",dp(right),"ime",key>0));
    }
    @SuppressLint("SetJavaScriptEnabled")
    private void setupShell(){
        WebSettings s=shell.getSettings();
        s.setJavaScriptEnabled(true);
        s.setAllowContentAccess(false);s.setAllowFileAccess(false);
        s.setSupportZoom(false);s.setBlockNetworkLoads(false);
        s.setCacheMode(WebSettings.LOAD_NO_CACHE);
        shell.setOverScrollMode(View.OVER_SCROLL_NEVER);
        shell.setVerticalScrollBarEnabled(false);
        shell.setHorizontalScrollBarEnabled(false);
        shell.setWebViewClient(new WebViewClient(){
            @Override public boolean shouldOverrideUrlLoading(WebView w,WebResourceRequest r){return true;}
            @Override public WebResourceResponse shouldInterceptRequest(WebView w,WebResourceRequest r){
                return asset(r.getUrl());
            }
            @Override public void onPageFinished(WebView w,String url){
                if(!alive||!(ORIGIN+"/").equals(url)||!(ORIGIN+"/").equals(w.getUrl()))return;
                if(port!=null)port.close();
                WebMessagePort[] pair=w.createWebMessageChannel();
                port=pair[0];
                port.setWebMessageCallback(new WebMessagePort.WebMessageCallback(){
                    @Override public void onMessage(WebMessagePort p,WebMessage m){
                        if(!alive || p!=port || m.getData()==null)return;
                        try{action(new JSONObject(m.getData()));}
                        catch(JSONException|IllegalArgumentException ex){notice("Не удалось выполнить действие");}
                    }
                });
                w.postWebMessage(new WebMessage("luma",new WebMessagePort[]{pair[1]}),Uri.parse(ORIGIN));
            }
        });
        shell.loadUrl(ORIGIN+"/");
    }
    private static WebResourceResponse blocked(){
        return new WebResourceResponse("text/plain","utf-8",403,"Blocked",Collections.emptyMap(),new ByteArrayInputStream(new byte[0]));
    }
    private WebResourceResponse asset(Uri u){
        if(!"https".equals(u.getScheme())||!Navigation.UI.equals(u.getHost())||u.getPath()==null)return blocked();
        String name=u.getPath().substring(1);
        String type;
        try {
            switch(name){
                case "":name="index.html";type="text/html";break;
                case "icons.js":case "app.js":type="application/javascript";break;
                case "app.css":type="text/css";break;
                case "alpine.png":case "wide.png":type="image/png";break;
                case "mark.svg":type="image/svg+xml";break;
                case "wall":type="image/jpeg";break;
                default:
                    if(!name.matches("thumb/[0-9]{1,8}"))return blocked();
                    byte[] jpg=ownShots.get(name.substring(6));
                    if(jpg==null)return blocked();
                    return new WebResourceResponse("image/jpeg",null,new ByteArrayInputStream(jpg));
            }
            InputStream data="wall".equals(name)?new FileInputStream(wall):getAssets().open(name);
            return new WebResourceResponse(type,type.startsWith("image/")?null:"utf-8",200,"OK",
              Collections.singletonMap("Cache-Control","no-store"),data);
        }catch(IOException ex){return blocked();}
    }
    private final java.util.Map<String,byte[]> ownShots=new java.util.concurrent.ConcurrentHashMap<>();
    private void snapshot(Tab t){
        if(t==null||t.home()||t.secret||!t.web.isShown()||t.web.getWidth()<8)return;
        GeckoView source=t.web;
        source.capturePixels().accept(b->{
            if(t.web!=source||b==null||!alive)return;
            Bitmap thumb=Bitmap.createScaledBitmap(b,360,Math.max(1,360*b.getHeight()/b.getWidth()),true);
            ByteArrayOutputStream out=new ByteArrayOutputStream();
            thumb.compress(Bitmap.CompressFormat.JPEG,74,out);
            ownShots.put(String.valueOf(t.id),out.toByteArray());
            publish();
        },err->{});
    }
    private void clearShot(Tab t){
        ownShots.remove(String.valueOf(t.id));
    }
    private void publish(){
        if(!ready||active==null||!alive)return;
        Tab a=active;
        JSONArray list=new JSONArray();
        for(Tab t:tabs)list.put(obj("id",t.id,"incognito",t.secret,"url",t.secret?"":t.url,"title",t.secret?"Инкогнито":t.home()?"Новая вкладка":t.title,
                "shot",ownShots.containsKey(String.valueOf(t.id))));
        send(obj("type","state","id",a.id,"incognito",a.secret,"tabs",list,"url",a.url,"title",a.title,
            "home",a.home(),"progress",a.progress,"error",a.error,"canBack",!a.home()||tabs.size()>1,
            "forward",!a.home()&&a.forward,"filter",filtering,"cookieGuard",cookieGuard,"dark",dark));
    }
    private void hideKeyboard(){getSystemService(InputMethodManager.class).hideSoftInputFromWindow(root.getWindowToken(),0);}
    private void focusEditor(){
        shell.requestFocus();
        shell.postDelayed(()->{if(alive&&overlay)getSystemService(InputMethodManager.class).showSoftInput(shell,InputMethodManager.SHOW_IMPLICIT);},90);
    }
    private Tab tab(int id){for(Tab t:tabs)if(t.id==id)return t;return null;}
    private void change(Tab t){
        if(t==null)return;
        hideKeyboard();closeVideo();
        if(active!=t){
            if(active!=null&&!active.home()){snapshot(active);active.session.setActive(false);}
            pages.removeAllViews();active=t;
            if(!t.home()){pages.addView(t.web,new FrameLayout.LayoutParams(-1,-1));t.session.setActive(true);}
        }
        if(t.secret)getWindow().addFlags(WindowManager.LayoutParams.FLAG_SECURE);
        else getWindow().clearFlags(WindowManager.LayoutParams.FLAG_SECURE);
        overlay=false;
        send(obj("type","close"));
        surface();
        publish();
    }
    private void surface(){
        boolean show=active!=null&&!active.home()&&!overlay&&active.error.isEmpty();
        pages.setVisibility(show?View.VISIBLE:View.GONE);
    }
    private Tab newTab(String next){return newTab(next,false);}
    private Tab newTab(String next,boolean secret){
        Tab t=new Tab();t.secret=secret;t.id=++serial;tabs.add(t);change(t);
        if(Navigation.web(next))visit(next);
        return t;
    }
    private void dispose(Tab t){
        clearShot(t);
        if(t.web!=null){
            GeckoView web=t.web;t.web=null;
            GeckoSession old=t.session;t.session=null;
            pages.removeView(web);web.releaseSession();old.close();
        }
    }
    private void removeTab(Tab t){
        if(t==null)return;
        boolean current=t==active;
        int idx=tabs.indexOf(t);
        tabs.remove(t);
        if(current)active=null;
        dispose(t);
        if(tabs.isEmpty())newTab(null);
        else if(current)change(tabs.get(Math.min(idx,tabs.size()-1)));
        else publish();
    }
    private void home(){
        if(active==null)return;
        closeVideo();dispose(active);active.url="";active.title="";active.lastVisit="";active.error="";active.progress=100;
        change(active);
    }
    private void back(){
        if(full){closeVideo();return;}
        if(overlay){send(obj("type","back"));return;}
        if(active!=null&&!active.home()){
            if(active.back){active.error="";active.session.goBack();surface();publish();}
            else home();
        }else if(active!=null&&tabs.size()>1)removeTab(active);
        else moveTaskToBack(true);
    }
    private void visit(String url){
        if(!active.accepts(url)){notice("Проверьте адрес сайта");return;}
        Tab t=active;
        hideKeyboard();overlay=false;
        send(obj("type","close"));
        if(t.home()){
            t.web=makeWeb(t);
            pages.addView(t.web,new FrameLayout.LayoutParams(-1,-1));
        }
        t.error="";t.url=url;t.title=host(url);t.progress=1;
        surface();publish();t.web.requestFocus();t.session.loadUri(url);
    }
    private void action(JSONObject msg) throws JSONException{
        String cmd=msg.optString("cmd"),v=msg.optString("value");int id=msg.optInt("id");
        switch(cmd){
            case "private":newTab(null,true);break;
            case "options":case "store":case "install":case "remove":case "toggle":store(cmd,v);break;
            case "pair":connect(v);break;
            case "ready":
                ready=true;
                runtime(); // Begin loading the built-in guard before the first site opens.
                send(obj("type","init","engine","GeckoView","data",prefs.getString("data","{}"),"wall",wall.exists(),"accent",color(android.R.color.system_accent1_200),"ink",color(android.R.color.system_accent1_900),"base",color(android.R.color.system_neutral1_900),"tonal",color(android.R.color.system_accent2_800),"alt",color(android.R.color.system_accent3_200)));
                layout();
                if(active==null)newTab(pending);else publish();
                pending=null;
                shell.postVisualStateCallback(1,new WebView.VisualStateCallback(){
                    @Override public void onComplete(long id){
                        if(alive)shell.postOnAnimation(()->shell.postOnAnimation(Browser.this::finishLaunch));
                    }
                });
                break;
            case "save":if(v.length()<2000000)prefs.edit().putString("data",v).apply();break;
            case "overlay":
                if("tabs".equals(v)){snapshot(active);publish();}
                overlay=!v.isEmpty();surface();
                if(!overlay)hideKeyboard();
                break;
            case "keyboard":focusEditor();break;
            case "open":case "newUrl":case "pin":
                String dest=Navigation.target(v,msg.optString("engine"),cmd.equals("pin"));
                if(dest.isEmpty()){notice("Проверьте адрес или запрос");break;}
                if(cmd.equals("pin"))send(obj("type","pin","url",dest));
                else if(cmd.equals("newUrl"))newTab(dest);
                else visit(dest);
                break;
            case "new":newTab(null);break;
            case "switch":change(tab(id));break;
            case "closeTab":removeTab(tab(id));break;
            case "home":home();break;
            case "back":back();break;
            case "forward":if(!active.home()&&active.forward){active.error="";surface();active.session.goForward();}break;
            case "reload":if(!active.home()){active.error="";active.progress=1;surface();if(active.session.isOpen())active.session.reload();else{String retry=active.url;dispose(active);visit(retry);}publish();}break;
            case "stop":if(!active.home()){active.session.stop();active.progress=100;publish();}break;
            case "share":if(!active.home())startActivity(Intent.createChooser(new Intent(Intent.ACTION_SEND)
                  .setType("text/plain").putExtra(Intent.EXTRA_TEXT,active.url),"Поделиться ссылкой"));break;
            case "cookieGuard":
                cookieGuard=id==1;prefs.edit().putBoolean(cmd,cookieGuard).apply();
                if(engine!=null)configureGuard();
                publish();break;
            case "dark":case "filter":
                if(cmd.equals("dark"))dark=id==1;else filtering=id==1;
                prefs.edit().putBoolean(cmd,id==1).apply();
                if(engine!=null)engine.getSettings().setPreferredColorScheme(scheme());
                for(Tab t:tabs)if(t.session!=null)t.session.getSettings().setUseTrackingProtection(filtering);
                publish();break;
            case "picture":
                try{startActivityForResult(new Intent(Intent.ACTION_OPEN_DOCUMENT).setType("image/*").addCategory(Intent.CATEGORY_OPENABLE),WALL);}
                catch(ActivityNotFoundException e){notice("Выбор файлов недоступен");}
                break;
            case "downloads":
                try{startActivity(new Intent(DownloadManager.ACTION_VIEW_DOWNLOADS));}
                catch(ActivityNotFoundException e){notice("Откройте папку «Загрузки» в приложении «Мои файлы»");}
                break;
        }
    }
    private String color(int id){return String.format(java.util.Locale.US,"#%06x",getColor(id)&0xffffff);}
    private static GeckoRuntime engine;
    private String installing="";
    private boolean storeBusy,exchanging,full;
    private String pendingExchange;
    private int scheme(){return dark?GeckoRuntimeSettings.COLOR_SCHEME_DARK:GeckoRuntimeSettings.COLOR_SCHEME_LIGHT;}
    private GeckoRuntime runtime(){
        if(engine==null){
            engine=GeckoRuntime.create(getApplicationContext(),
                new GeckoRuntimeSettings.Builder().preferredColorScheme(scheme()).build());
            configureGuard();
        }
        return engine;
    }
    private void configureGuard(){
        final WebExtensionController c=engine.getWebExtensionController();
        c.ensureBuiltIn("resource://android/assets/cookie-guard/","cookie-guard@luma.invalid")
         .accept(x->{
            if(x==null || !alive)return;
            if(x.metaData==null || x.metaData.enabled!=cookieGuard){
                int source=WebExtensionController.EnableSource.USER;
                (cookieGuard?c.enable(x,source):c.disable(x,source)).accept(
                    item->publish(),this::guardFailed);
            }
         },this::guardFailed);
    }
    private void guardFailed(Throwable failure){
        notice("GeckoView не смог настроить Cookie Guard");
    }
    private void connect(String info){
        if(exchanging)return;
        if(Build.VERSION.SDK_INT>=37 && checkSelfPermission("android.permission.ACCESS_LOCAL_NETWORK")!=android.content.pm.PackageManager.PERMISSION_GRANTED){
            pendingExchange=info;
            requestPermissions(new String[]{"android.permission.ACCESS_LOCAL_NETWORK"},91);return;
        }
        exchanging=true;
        String code=String.format(java.util.Locale.US,"%06d",new java.security.SecureRandom().nextInt(1000000));
        send(obj("type","pair","code",code,"status","Сравните этот код с кодом в окне Luma на ПК и подтвердите обмен на ПК."));
        new Thread(()->{
            try{
                JSONObject o=new JSONObject(info);
                String data=Pair.exchange(o.getString("ip"),o.getString("pin"),code,o.getString("data"));
                runOnUiThread(()->{exchanging=false;send(obj("type","pair","data",data));});
            }catch(Exception e){
                runOnUiThread(()->{exchanging=false;send(obj("type","pair","status","Нет соединения. Начните обмен на ПК заново, проверьте сеть, адрес и ключ."));});
            }
        }).start();
    }
    @Override public void onRequestPermissionsResult(int id,String[] names,int[] results){
        super.onRequestPermissionsResult(id,names,results);
        if(id==91&&pendingExchange!=null){
            String info=pendingExchange;pendingExchange=null;
            if(results.length>0&&results[0]==android.content.pm.PackageManager.PERMISSION_GRANTED)connect(info);
            else send(obj("type","pair","status","Для обмена разрешите доступ к локальной сети в настройках Android."));
        }
    }
    private final WebExtensionController.PromptDelegate prompts=new WebExtensionController.PromptDelegate(){
        @Override public GeckoResult<WebExtension.PermissionPromptResponse> onInstallPromptRequest(WebExtension extension,String[] permissions,String[] origins,String[] collection){
            var result=new GeckoResult<WebExtension.PermissionPromptResponse>();
            var deny=new WebExtension.PermissionPromptResponse(false,false,false);
            if(!alive||!extension.id.equals(installing)){result.complete(deny);return result;}
            runOnUiThread(()->{
                if(!alive||isFinishing()){result.complete(deny);return;}
                String desc="Расширение может читать и менять содержимое сайтов.\n\nРазрешения и сайты\n"+
                    String.join(", ",permissions)+"\n"+String.join(", ",origins);
                if(collection.length>0&&!"none".equals(collection[0]))desc+="\n\nСбор данных\n"+String.join(", ",collection);
                new AlertDialog.Builder(Browser.this).setTitle("Установить "+extension.metaData.name+"?")
                    .setMessage(desc+"\n\nДоступ в инкогнито отключён.")
                    .setPositiveButton("Установить",(d,w)->result.complete(new WebExtension.PermissionPromptResponse(true,false,false)))
                    .setNegativeButton("Отмена",(d,w)->result.complete(deny))
                    .setOnCancelListener(d->result.complete(deny)).show();
            });
            return result;
        }
    };
    private void listStore(String status){
        if(!alive)return;
        installing="";
        runtime().getWebExtensionController().list().accept(list->{
            JSONArray items=new JSONArray();
            for(WebExtension x:list)if(!x.isBuiltIn)items.put(obj("id",x.id,"name",x.metaData.name,"enabled",x.metaData.enabled,"options",x.metaData.optionsPageUrl!=null,"version",x.metaData.version));
            storeBusy=false;
            send(obj("type","store","items",items,"status",status));
        },err->{storeBusy=false;send(obj("type","store","status","Не удалось прочитать список расширений."));});
    }
    private void failStore(Throwable err){
        android.util.Log.w("LumaStore","Add-on operation failed",err);
        listStore("Установка отменена или недоступна. Проверьте подключение и совместимость с Firefox для Android.");
    }
    private void store(String action,String value){
        if(storeBusy)return;
        storeBusy=true;
        WebExtensionController controller=runtime().getWebExtensionController();
        controller.setPromptDelegate(prompts);
        if(action.equals("store")){listStore("");return;}
        if(action.equals("install")){
            if(!value.matches("[A-Za-z0-9_-]{1,120}")){listStore("Проверьте ссылку Mozilla Add-ons.");return;}
            new Thread(()->{
                try{
                    var con=(javax.net.ssl.HttpsURLConnection)new java.net.URL("https://addons.mozilla.org/api/v5/addons/addon/"+value+"/").openConnection();
                    con.setConnectTimeout(15000);con.setReadTimeout(18000);
                    JSONObject info;
                    try(InputStream in=con.getInputStream(); ByteArrayOutputStream data=new ByteArrayOutputStream()){
                        int n;byte[] b=new byte[8192];
                        while((n=in.read(b))!=-1){if(data.size()+n>2097152)throw new IOException();data.write(b,0,n);}
                        info=new JSONObject(data.toString("UTF-8"));
                    }finally{con.disconnect();}
                    JSONObject version=info.getJSONObject("current_version");
                    final String url=version.getJSONObject("file").getString("url");
                    final String guid=info.getString("guid");
                    if(!version.getJSONObject("compatibility").has("android")||!url.startsWith("https://addons.mozilla.org/firefox/downloads/file/")||guid.isEmpty())throw new IOException();
                    runOnUiThread(()->{
                        if(!alive)return;
                        installing=guid;
                        controller.install(url).accept(x->listStore(x.metaData.name+" установлено. Обновите открытые страницы."),this::failStore);
                    });
                }catch(Exception e){runOnUiThread(()->failStore(e));}
            }).start();return;
        }
        controller.list().accept(list->{
            for(WebExtension x:list)if(!x.isBuiltIn&&x.id.equals(value)){
                if(action.equals("options")){
                    String url=x.metaData.optionsPageUrl;
                    if(x.metaData.enabled&&url!=null&&url.startsWith("moz-extension://")){
                        Tab t=newTab(null);t.addonHost=host(url);
                        visit(url);
                    }
                    listStore("");
                }else if(action.equals("remove"))controller.uninstall(x).accept(n->listStore("Расширение удалено"),this::failStore);
                else{
                    int user=WebExtensionController.EnableSource.USER;
                    (x.metaData.enabled?controller.disable(x,user):controller.enable(x,user)).accept(n->listStore("Обновите открытые страницы"),this::failStore);
                }
                return;
            }
            listStore("");
        },this::failStore);
    }
    private void setFullscreen(boolean enable){
        full=enable;
        if(enable)getWindow().getInsetsController().hide(WindowInsets.Type.systemBars());
        else getWindow().getInsetsController().show(WindowInsets.Type.systemBars());
        layout();
    }
    private void closeVideo(){
        if(full){if(active!=null&&!active.home())active.session.exitFullScreen();setFullscreen(false);}
    }
    private GeckoView makeWeb(final Tab t){
        GeckoView view=new GeckoView(this);
        GeckoSession session=new GeckoSession(new GeckoSessionSettings.Builder().usePrivateMode(t.secret).useTrackingProtection(filtering).build());
        t.session=session;t.back=t.forward=false;
        session.setNavigationDelegate(new GeckoSession.NavigationDelegate(){
            @Override public void onLocationChange(GeckoSession s,String url,java.util.List<GeckoSession.PermissionDelegate.ContentPermission> perms,Boolean gesture){
                if(t.session!=s||!t.accepts(url))return;
                t.url=url;publish();
            }
            @Override public void onCanGoBack(GeckoSession s,boolean b){if(t.session==s)t.back=b;}
            @Override public void onCanGoForward(GeckoSession s,boolean b){if(t.session==s){t.forward=b;publish();}}
            @Override public GeckoResult<AllowOrDeny> onLoadRequest(GeckoSession s,LoadRequest r){
                boolean ok=t.accepts(r.uri);
                if(r.target==TARGET_WINDOW_NEW){
                    if(Navigation.web(r.uri)&&r.hasUserGesture&&active==t)shell.post(()->{if(alive&&t.session==s)newTab(r.uri,t.secret);});
                    ok=false;
                }
                return GeckoResult.fromValue(ok?AllowOrDeny.ALLOW:AllowOrDeny.DENY);
            }
            @Override public GeckoResult<String> onLoadError(GeckoSession s,String url,WebRequestError err){
                if(t.session==s){
                    t.error="Проверьте адрес, подключение или сертификат сайта.";t.progress=100;
                    if(t==active)surface();publish();
                }
                return null;
            }
        });
        session.setProgressDelegate(new GeckoSession.ProgressDelegate(){
            @Override public void onPageStart(GeckoSession s,String url){
                if(t.session!=s||!t.accepts(url))return;
                t.progress=5;t.url=url;t.title=host(url);t.error="";
                if(active==t)surface();publish();
            }
            @Override public void onProgressChange(GeckoSession s,int n){
                if(t.session!=s)return;t.progress=n;
                if(active==t)send(obj("type","progress","n",n));
            }
            @Override public void onPageStop(GeckoSession s,boolean ok){
                if(t.session!=s)return;
                t.progress=100;publish();
                if(ok&&!t.secret&&t.error.isEmpty()&&Navigation.web(t.url)&&!t.url.equals(t.lastVisit)){
                    t.lastVisit=t.url;send(obj("type","visit","url",t.url,"title",t.title));
                }
            }
        });
        session.setContentDelegate(new GeckoSession.ContentDelegate(){
            @Override public void onTitleChange(GeckoSession s,String title){
                if(t.session==s&&title!=null&&!title.isBlank()){t.title=clip(title,150);publish();}
            }
            @Override public void onFullScreen(GeckoSession s,boolean on){if(active==t&&t.session==s)setFullscreen(on);}
            @Override public void onCloseRequest(GeckoSession s){if(t.session==s)removeTab(t);}
            @Override public void onCrash(GeckoSession s){
                if(t.session!=s)return;
                t.error="Вкладка остановлена. Откройте страницу ещё раз.";t.progress=100;surface();publish();
            }
            @Override public void onExternalResponse(GeckoSession s,org.mozilla.geckoview.WebResponse r){
                if(r.body==null)return;
                Runnable cancel=()->{try{r.body.close();}catch(IOException ignored){}};
                if(!alive||active!=t||t.session!=s){cancel.run();return;}
                String name=URLUtil.guessFileName(r.uri,r.headers.get("Content-Disposition"),r.headers.get("Content-Type")).replaceAll("[^\\p{L}\\p{N}._ -]","_");
                new AlertDialog.Builder(Browser.this).setTitle("Сохранить в загрузках?").setMessage(clip(name,130)+(t.secret?"\nФайл останется после закрытия инкогнито.":""))
                .setNegativeButton("Отмена",(d,i)->cancel.run()).setOnCancelListener(d->cancel.run())
                .setPositiveButton("Скачать",(d,i)->new Thread(()->{
                    var resolver=getContentResolver();Uri uri=null;
                    try(InputStream in=r.body){
                        ContentValues cv=new ContentValues();
                        cv.put("_display_name",clip(name,150));cv.put("is_pending",1);
                        uri=resolver.insert(android.provider.MediaStore.Downloads.EXTERNAL_CONTENT_URI,cv);
                        try(OutputStream out=resolver.openOutputStream(uri)){in.transferTo(out);}
                        cv.clear();cv.put("is_pending",0);resolver.update(uri,cv,null,null);
                        runOnUiThread(()->notice("Файл сохранён"));
                    }catch(Exception e){
                        if(uri!=null)resolver.delete(uri,null,null);
                        runOnUiThread(()->notice("Не удалось сохранить файл"));
                    }
                }).start()).show();
            }
        });
        session.setPromptDelegate(new GeckoSession.PromptDelegate(){
            @Override public GeckoResult<PromptResponse> onFilePrompt(GeckoSession s,FilePrompt prompt){
                if(active!=t||chooser!=null||prompt.type==FilePrompt.Type.FOLDER)return null;
                GeckoResult<PromptResponse> result=new GeckoResult<>();
                chooser=uris->result.complete(uris==null?prompt.dismiss():prompt.confirm(Browser.this,uris));
                Intent pick=new Intent(Intent.ACTION_OPEN_DOCUMENT).setType("*/*").addCategory(Intent.CATEGORY_OPENABLE);
                pick.putExtra(Intent.EXTRA_ALLOW_MULTIPLE,prompt.type==FilePrompt.Type.MULTIPLE);
                try{startActivityForResult(pick,UPLOAD);}catch(ActivityNotFoundException err){chooser.onReceiveValue(null);chooser=null;}
                return result;
            }
        });
        session.open(runtime());view.setSession(session);
        return view;
    }


    @Override protected void onActivityResult(int request,int result,Intent data){
        super.onActivityResult(request,result,data);
        if(request==UPLOAD&&chooser!=null){
            ArrayList<Uri> uris=new ArrayList<>();
            if(result==RESULT_OK&&data!=null){
                ClipData list=data.getClipData();
                if(list!=null)for(int j=0;j<list.getItemCount();j++)addContent(uris,list.getItemAt(j).getUri());
                else addContent(uris,data.getData());
            }
            chooser.onReceiveValue(uris.isEmpty()?null:uris.toArray(new Uri[0]));chooser=null;
        }
        if(request==WALL&&result==RESULT_OK&&data!=null&&data.getData()!=null){
            Uri uri=data.getData();
            new Thread(()->{
                try{
                    ImageDecoder.Source src=ImageDecoder.createSource(getContentResolver(),uri);
                    Bitmap bitmap=ImageDecoder.decodeBitmap(src,(decoder,info,source)->{
                        int w=info.getSize().getWidth(),h=info.getSize().getHeight();
                        double q=Math.min(1,2400.0/Math.max(w,h));
                        decoder.setTargetSize(Math.max(1,(int)(w*q)),Math.max(1,(int)(h*q)));
                        decoder.setAllocator(ImageDecoder.ALLOCATOR_SOFTWARE);
                    });
                    File temp=new File(getFilesDir(),"temp.jpg");
                    try(FileOutputStream file=new FileOutputStream(temp)){
                        if(!bitmap.compress(Bitmap.CompressFormat.JPEG,93,file))throw new IOException();
                    }
                    bitmap.recycle();
                    if(!temp.renameTo(wall))throw new IOException();
                    runOnUiThread(()->send(obj("type","wall")));
                }catch(Exception e){runOnUiThread(()->notice("Не удалось открыть изображение"));}
            }).start();
        }
    }
    private void addContent(ArrayList<Uri> result,Uri u){
        if(u!=null&&"content".equals(u.getScheme())&&checkUriPermission(u,android.os.Process.myPid(),android.os.Process.myUid(),Intent.FLAG_GRANT_READ_URI_PERMISSION)==android.content.pm.PackageManager.PERMISSION_GRANTED)result.add(u);
    }
    @Override protected void onPause(){
        super.onPause();if(active!=null&&!active.home())active.session.setActive(false);if(shell!=null)shell.onPause();
        CookieManager.getInstance().flush();
    }
    @Override protected void onResume(){
        super.onResume();if(shell!=null)shell.onResume();if(active!=null&&!active.home())active.session.setActive(true);
    }
    @Override protected void onDestroy(){
        alive=false;
        if(engine!=null)engine.getWebExtensionController().setPromptDelegate(null);
        if(chooser!=null)chooser.onReceiveValue(null);
        if(port!=null)port.close();
        for(Tab t:tabs)dispose(t);
        root.removeAllViews();shell.destroy();
        super.onDestroy();
    }
}
