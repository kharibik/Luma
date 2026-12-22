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
import androidx.webkit.WebViewCompat;
import androidx.webkit.WebViewFeature;
import androidx.webkit.ProfileStore;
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
        WebView web;
        String segmentId;
        boolean secret;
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
        sponsor=prefs.getBoolean("sponsor",false);
        reader=prefs.getBoolean("reader",false);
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
        cleanPrivateProfiles();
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
        if(t==null||t.secret||t.home()||!t.web.isShown()||t.web.getWidth()<8||t.web.getHeight()<8)return;
        try{
            int w=360,h=312;
            Bitmap b=Bitmap.createBitmap(w,h,Bitmap.Config.RGB_565);
            Canvas c=new Canvas(b);c.drawColor(dark?0xff172236:Color.WHITE);
            float scale=(float)w/t.web.getWidth();
            c.scale(scale,scale);c.translate(-t.web.getScrollX(),-t.web.getScrollY());t.web.draw(c);
            ByteArrayOutputStream out=new ByteArrayOutputStream();
            b.compress(Bitmap.CompressFormat.JPEG,78,out);
            b.recycle();ownShots.put(String.valueOf(t.id),out.toByteArray());
        }catch(RuntimeException ignored){}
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
            "forward",!a.home()&&a.web.canGoForward(),"filter",filtering,"cookieGuard",cookieGuard,"dark",dark,"reader",reader,"sponsor",sponsor));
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
            if(active!=null&&!active.home()){snapshot(active);active.web.onPause();}
            pages.removeAllViews();active=t;
            if(!t.home()){pages.addView(t.web,new FrameLayout.LayoutParams(-1,-1));t.web.onResume();}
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
        clearShot(t);t.segmentId=null;
        if(t.web!=null){
            WebView web=t.web;t.web=null;
            pages.removeView(web);web.stopLoading();web.destroy();
        }
    }
    private void removeTab(Tab t){
        if(t==null)return;
        boolean current=t==active;
        int idx=tabs.indexOf(t);
        tabs.remove(t);
        if(current)active=null;
        dispose(t);
        if(t.secret && tabs.stream().noneMatch(entry->entry.secret)){
            privateProfile=null;cleanPrivateProfiles();
        }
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
        if(video!=null){closeVideo();return;}
        if(overlay){send(obj("type","back"));return;}
        if(active!=null&&!active.home()){
            if(active.web.canGoBack()){active.error="";active.web.goBack();surface();publish();}
            else home();
        }else if(active!=null&&tabs.size()>1)removeTab(active);
        else moveTaskToBack(true);
    }
    private void visit(String url){
        if(!Navigation.web(url)){notice("Проверьте адрес сайта");return;}
        Tab t=active;
        hideKeyboard();overlay=false;
        send(obj("type","close"));
        if(t.home()){
            t.web=makeWeb(t);
            if(t.web==null){surface();publish();return;}
            pages.addView(t.web,new FrameLayout.LayoutParams(-1,-1));
        }
        t.error="";t.url=url;t.title=host(url);t.progress=1;
        surface();publish();t.web.requestFocus();t.web.loadUrl(url);
    }
    private void action(JSONObject msg) throws JSONException{
        String cmd=msg.optString("cmd"),v=msg.optString("value");int id=msg.optInt("id");
        switch(cmd){
            case "private":
                if(!profiles()){notice("Для инкогнито обновите Android System WebView");break;}
                newTab(null,true);break;
            case "tool":updateTools(v,id==1);break;
            case "pair":connect(v);break;
            case "ready":
                ready=true;
                send(obj("type","init","engine","WebView","release",WebView.getCurrentWebViewPackage()==null?"":WebView.getCurrentWebViewPackage().versionName,"data",prefs.getString("data","{}"),"wall",wall.exists(),"accent",color(android.R.color.system_accent1_200),"ink",color(android.R.color.system_accent1_900),"base",color(android.R.color.system_neutral1_900),"tonal",color(android.R.color.system_accent2_800),"alt",color(android.R.color.system_accent3_200)));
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
            case "forward":if(!active.home()&&active.web.canGoForward()){active.error="";surface();active.web.goForward();}break;
            case "reload":if(!active.home()){active.error="";active.progress=1;surface();active.web.reload();publish();}break;
            case "stop":if(!active.home()){active.web.stopLoading();active.progress=100;publish();}break;
            case "share":if(!active.home())startActivity(Intent.createChooser(new Intent(Intent.ACTION_SEND)
                  .setType("text/plain").putExtra(Intent.EXTRA_TEXT,active.url),"Поделиться ссылкой"));break;
            case "cookieGuard":
                cookieGuard=id==1;prefs.edit().putBoolean(cmd,cookieGuard).apply();
                if(!cookieGuard)for(Tab t:tabs)if(t.web!=null&&!t.home())
                    t.web.evaluateJavascript("window.dispatchEvent(new Event('luma-cookie-stop'))",null);
                publish();break;
            case "dark":case "filter":
                if(cmd.equals("dark"))dark=id==1;else filtering=id==1;
                prefs.edit().putBoolean(cmd,id==1).apply();
                for(Tab t:tabs)if(t.web!=null)t.web.getSettings().setAlgorithmicDarkeningAllowed(dark&&(t.secret||!reader));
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
    private boolean exchanging, sponsor, reader;
    private String pendingExchange;
    private View video;
    private WebChromeClient.CustomViewCallback customDone;
    private String privateProfile;
    private static final String PRIVATE_PREFIX="LumaPrivate-";
    private boolean profiles(){
        return WebViewFeature.isFeatureSupported(WebViewFeature.MULTI_PROFILE);
    }
    private void cleanPrivateProfiles(){
        if(!profiles())return;
        try{
            ProfileStore store=ProfileStore.getInstance();
            for(String name:store.getAllProfileNames()){
                if(!name.startsWith(PRIVATE_PREFIX)||name.equals(privateProfile))continue;
                try{store.deleteProfile(name);}catch(IllegalStateException ignored){/* Retry on next start. */}
            }
        }catch(UnsupportedOperationException ignored){}
    }
    private boolean assignPrivate(Tab t, WebView view){
        if(!t.secret)return true;
        try{
            if(!profiles())throw new UnsupportedOperationException();
            if(privateProfile==null)privateProfile=PRIVATE_PREFIX+java.util.UUID.randomUUID();
            WebViewCompat.setProfile(view,privateProfile);
            return true;
        }catch(RuntimeException e){
            view.destroy();
            notice("Нет изолированного профиля. Обновите Android System WebView.");
            return false;
        }
    }
    private void updateTools(String name,boolean enabled){
        if(!name.equals("reader")&&!name.equals("sponsor")&&!name.equals("filter"))return;
        if(name.equals("reader"))reader=enabled;
        if(name.equals("sponsor"))sponsor=enabled;
        if(name.equals("filter"))filtering=enabled;
        prefs.edit().putBoolean(name,enabled).apply();
        for(Tab t:tabs){
            if(t.home()||t.secret)continue;
            t.web.getSettings().setAlgorithmicDarkeningAllowed(dark&&!reader);
            if(name.equals("reader"))applyReader(t);
            if(name.equals("sponsor")){
                t.segmentId=null;
                t.web.evaluateJavascript("window.__lumaStopSkip?.()",null);
                if(enabled)checkSegments(t,t.url);
            }
        }
        publish();
    }
    private String cookieScript;
    private void runGuard(WebView view) {
        if(!cookieGuard)return;
        try{
            if(cookieScript==null)try(InputStream src=getAssets().open("cookie-guard/cookie-guard.js")){
                cookieScript=new String(src.readAllBytes(),java.nio.charset.StandardCharsets.UTF_8);
            }
            view.evaluateJavascript(cookieScript,null);
        }catch(IOException failure){ notice("Cookie Guard недоступен"); }
    }
    private String darkScript;
    private void applyReader(Tab t){
        if(t.home()||t.secret||!Navigation.web(t.url))return;
        if(!reader){t.web.evaluateJavascript("window.__lumaReader?.disable()",null);return;}
        if(darkScript==null)try(InputStream src=getAssets().open("darkreader.js")){
            darkScript="(()=>{if(!window.__lumaReader){const module={exports:{}},exports=module.exports;"+
                new String(src.readAllBytes(),java.nio.charset.StandardCharsets.UTF_8)+
                "\nwindow.__lumaReader=module.exports;}window.__lumaReader.enable({brightness:100,contrast:94,sepia:3});})()";
        }catch(IOException err){notice("Не удалось загрузить Dark Reader");return;}
        t.web.evaluateJavascript(darkScript,null);
    }
    private void checkSegments(Tab t,String url){
        if(t.secret||t.home()||!sponsor)return;
        String id=Segments.videoId(url);
        if(id==null){t.segmentId=null;return;}
        if(id.equals(t.segmentId))return;
        t.segmentId=id;
        WebView web=t.web;
        segmentWorker.execute(()->{
            try{
                JSONArray segments=Segments.fetch(id);
                runOnUiThread(()->{
                    if(!alive||!sponsor||web!=t.web||!id.equals(t.segmentId)||!id.equals(Segments.videoId(web.getUrl())))return;
                    web.evaluateJavascript(Segments.script(id,segments),null);
                });
            }catch(Exception ignored){/* Leave playback unchanged if the public API is offline. */}
        });
    }
    private final java.util.concurrent.ExecutorService segmentWorker=java.util.concurrent.Executors.newSingleThreadExecutor();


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
    @SuppressLint("SetJavaScriptEnabled")
    private WebView makeWeb(final Tab t){
        WebView w=new WebView(this);
        if(!assignPrivate(t,w))return null;
        if(t.secret)w.setImportantForAutofill(View.IMPORTANT_FOR_AUTOFILL_NO_EXCLUDE_DESCENDANTS);
        WebSettings s=w.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setAllowContentAccess(false);s.setAllowFileAccess(false);
        s.setSupportZoom(true);s.setBuiltInZoomControls(true);s.setDisplayZoomControls(false);
        s.setUseWideViewPort(true);s.setLoadWithOverviewMode(true);
        s.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        s.setSafeBrowsingEnabled(true);
        s.setAlgorithmicDarkeningAllowed(dark&&(t.secret||!reader));
        if(t.secret)s.setCacheMode(WebSettings.LOAD_NO_CACHE);
        s.setMediaPlaybackRequiresUserGesture(true);
        s.setJavaScriptCanOpenWindowsAutomatically(false);
        s.setSupportMultipleWindows(true);
        CookieManager.getInstance().setAcceptThirdPartyCookies(w,false);
        w.setBackgroundColor(dark?0xff15213b:Color.WHITE);
        w.setWebViewClient(new WebViewClient(){
            @Override public boolean shouldOverrideUrlLoading(WebView view,WebResourceRequest r){
                if(!r.isForMainFrame())return false;
                String u=r.getUrl().toString();
                if(Navigation.web(u))return false;
                if(r.hasGesture())notice("Поддерживаются только HTTP и HTTPS");
                return true;
            }
            @Override public WebResourceResponse shouldInterceptRequest(WebView view,WebResourceRequest r){
                String domain=r.getUrl().getHost();
                if(Navigation.UI.equalsIgnoreCase(domain)||(!r.isForMainFrame()&&filtering&&Navigation.blocked(domain)))return blocked();
                return null;
            }
            @Override public void onPageStarted(WebView view,String u,Bitmap logo){
                if(t.web!=view)return;
                if(!Navigation.web(u)){view.stopLoading();t.error="Этот адрес не поддерживается";surface();publish();return;}
                t.url=u;t.title=host(u);t.error="";t.progress=1;t.segmentId=null;clearShot(t);
                if(t==active)surface();publish();
            }
            @Override public void doUpdateVisitedHistory(WebView view,String u,boolean reload){
                if(view==t.web&&Navigation.web(u)){t.url=u;publish();checkSegments(t,u);}
            }
            @Override public void onPageFinished(WebView view,String u){
                if(t.web!=view||!Navigation.web(u)||!u.equals(view.getUrl()))return;
                t.url=u;t.progress=100;
                if(t.error.isEmpty()){
                    runGuard(view);
                    String title=clip(view.getTitle(),140);
                    if(title.length()>0)t.title=title;
                    if(!t.secret){
                        if(reader)applyReader(t);
                        checkSegments(t,u);
                    }
                    if(!t.secret&&!u.equals(t.lastVisit)){
                        send(obj("type","visit","url",t.url,"title",t.title));t.lastVisit=u;
                    }
                }
                publish();
            }
            @Override public void onReceivedError(WebView view,WebResourceRequest request,WebResourceError err){
                if(view!=t.web||!request.isForMainFrame())return;
                t.progress=100;
                t.error=err.getErrorCode()==ERROR_FAILED_SSL_HANDSHAKE?"Не удалось подтвердить защищённое соединение":
                        "Проверьте адрес и подключение к интернету";
                if(t==active)surface();publish();
            }
            @Override public void onReceivedSslError(WebView view,SslErrorHandler handler,android.net.http.SslError error){
                handler.cancel();
                if(view==t.web&&t.url.equals(error.getUrl())){
                    t.error="Сертификат сайта не прошёл проверку";t.progress=100;
                    if(t==active)surface();publish();
                }
            }
            @Override public boolean onRenderProcessGone(WebView view,RenderProcessGoneDetail detail){
                if(view==t.web){
                    pages.removeView(view);t.web=null;view.destroy();
                    t.url="";t.title="";t.error="";t.progress=100;
                    if(t==active){surface();notice("Страница остановлена. Откройте её ещё раз.");}
                    publish();
                }
                return true;
            }
        });
        w.setWebChromeClient(new WebChromeClient(){
            @Override public void onProgressChanged(WebView view,int n){
                if(view!=t.web)return;
                t.progress=n;
                if(t==active)send(obj("type","progress","n",n));
            }
            @Override public void onReceivedTitle(WebView view,String title){
                if(t.web==view&&title!=null&&!title.isEmpty()){t.title=clip(title,140);publish();}
            }
            @Override public boolean onCreateWindow(WebView view,boolean dialog,boolean gesture,Message result){
                if(!gesture||t!=active||overlay||t.web!=view)return false;
                WebView gate=new WebView(Browser.this);
                if(!assignPrivate(t,gate))return false;
                gate.getSettings().setAllowFileAccess(false);
                gate.getSettings().setAllowContentAccess(false);
                gate.getSettings().setBlockNetworkLoads(true);
                gate.setWebViewClient(new WebViewClient(){
                    boolean done;
                    @Override public boolean shouldOverrideUrlLoading(WebView v,WebResourceRequest req){
                        if(!done&&req.isForMainFrame()){
                            done=true;String url=req.getUrl().toString();
                            root.post(()->{if(alive&&t==active&&Navigation.web(url))newTab(url,t.secret);v.destroy();});
                        }
                        return true;
                    }
                });
                ((WebView.WebViewTransport)result.obj).setWebView(gate);result.sendToTarget();
                return true;
            }
            @Override public void onShowCustomView(View content,CustomViewCallback cb){
                if(t!=active||overlay||video!=null){cb.onCustomViewHidden();return;}
                video=content;customDone=cb;
                root.addView(content,new FrameLayout.LayoutParams(-1,-1));
                getWindow().getInsetsController().hide(WindowInsets.Type.systemBars());
            }
            @Override public void onHideCustomView(){closeVideo();}
            @Override public boolean onShowFileChooser(WebView view,ValueCallback<Uri[]> cb,FileChooserParams p){
                if(t!=active||overlay)return false;
                if(chooser!=null)chooser.onReceiveValue(null);
                chooser=cb;
                Intent i=new Intent(Intent.ACTION_OPEN_DOCUMENT).setType("*/*").addCategory(Intent.CATEGORY_OPENABLE);
                i.putExtra(Intent.EXTRA_ALLOW_MULTIPLE,p.getMode()==FileChooserParams.MODE_OPEN_MULTIPLE);
                try{startActivityForResult(i,UPLOAD);return true;}
                catch(ActivityNotFoundException e){chooser=null;return false;}
            }
        });
        w.setDownloadListener((url,ua,disposition,mime,length)->{
            if(t!=active||overlay||!alive)return;
            if(!Navigation.web(url)){notice("Для загрузки нужна прямая ссылка HTTP или HTTPS");return;}
            String file=clip(URLUtil.guessFileName(url,disposition,mime),144).replaceAll("[^\\p{L}\\p{N}._() -]","_");
            String name=file.startsWith(".")?"Luma"+file:file;
            new AlertDialog.Builder(this).setTitle("Скачать файл?")
               .setMessage(name+"\n"+host(url)+(t.secret?"\nФайл останется на устройстве после закрытия инкогнито.":"")).setNegativeButton("Отмена",null)
               .setPositiveButton("Скачать",(d,which)->{
                  try{
                    DownloadManager.Request r=new DownloadManager.Request(Uri.parse(url));
                    r.setTitle(name).setNotificationVisibility(DownloadManager.Request.VISIBILITY_VISIBLE_NOTIFY_COMPLETED)
                        .setDestinationInExternalPublicDir(Environment.DIRECTORY_DOWNLOADS,name);
                    getSystemService(DownloadManager.class).enqueue(r);
                    notice("Загрузка началась");
                  }catch(RuntimeException err){notice("Не удалось начать загрузку");}
               }).show();
        });
        return w;
    }
    private void closeVideo(){
        if(video==null)return;
        root.removeView(video);video=null;
        WebChromeClient.CustomViewCallback cb=customDone;customDone=null;
        getWindow().getInsetsController().show(WindowInsets.Type.systemBars());
        if(cb!=null)cb.onCustomViewHidden();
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
        super.onPause();if(active!=null&&!active.home())active.web.onPause();if(shell!=null)shell.onPause();
        CookieManager.getInstance().flush();
    }
    @Override protected void onResume(){
        super.onResume();if(shell!=null)shell.onResume();if(active!=null&&!active.home())active.web.onResume();
    }
    @Override protected void onDestroy(){
        alive=false;
        segmentWorker.shutdownNow();
        if(chooser!=null)chooser.onReceiveValue(null);
        if(port!=null)port.close();
        for(Tab t:tabs)dispose(t);
        privateProfile=null;cleanPrivateProfiles();
        root.removeAllViews();shell.destroy();
        super.onDestroy();
    }
}
