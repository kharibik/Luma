package io.luma.glass;

import java.io.*;
import java.net.*;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import javax.net.ssl.HttpsURLConnection;
import org.json.*;

final class Segments {
    static String videoId(String url){
        if(!Navigation.web(url))return null;
        URI uri=URI.create(url);
        if(!"https".equals(uri.getScheme())||!"/watch".equals(uri.getPath())||uri.getRawQuery()==null)return null;
        String h=uri.getHost();
        if(!"www.youtube.com".equals(h)&&!"m.youtube.com".equals(h)&&!"youtube.com".equals(h))return null;
        for(String p:uri.getRawQuery().split("&"))if(p.matches("v=[A-Za-z0-9_-]{11}"))return p.substring(2);
        return null;
    }
    static JSONArray fetch(String id)throws Exception{
        byte[] hash=MessageDigest.getInstance("SHA-256").digest(id.getBytes(StandardCharsets.UTF_8));
        String prefix=String.format(java.util.Locale.US,"%02x%02x",hash[0],hash[1]);
        var conn=(HttpsURLConnection)new URL("https://sponsor.ajay.app/api/skipSegments/"+prefix+"?category=sponsor").openConnection();
        conn.setRequestProperty("User-Agent","Luma-WebView/2.1");
        conn.setConnectTimeout(6000);conn.setReadTimeout(7000);
        conn.setInstanceFollowRedirects(false);
        JSONArray result=new JSONArray();
        try{
            if(conn.getResponseCode()!=200)return result;
            try(InputStream in=conn.getInputStream()){
                byte[] data=in.readNBytes(1048577);
                if(data.length>1048576)return result;
                JSONArray videos=new JSONArray(new String(data,StandardCharsets.UTF_8));
                for(int i=0;i<videos.length();i++){
                    JSONObject video=videos.getJSONObject(i);
                    if(!id.equals(video.optString("videoID")))continue;
                    JSONArray rows=video.getJSONArray("segments");
                    for(int j=0;j<rows.length()&&result.length()<128;j++){
                        JSONObject row=rows.getJSONObject(j);
                        if(!"sponsor".equals(row.optString("category"))||!"skip".equals(row.optString("actionType","skip")))continue;
                        JSONArray range=row.getJSONArray("segment");
                        double a=range.getDouble(0),b=range.getDouble(1);
                        if(a>=0&&b>a&&b<86400)result.put(new JSONArray().put(a).put(b));
                    }
                }
            }
        }finally{conn.disconnect();}
        return result;
    }
    static String script(String id,JSONArray segments){
        return String.format(java.util.Locale.ROOT, """
            (()=>{
              const id=%s, ranges=%s;
              const match=()=>location.pathname==='/watch'&&new URL(location.href).searchParams.get('v')===id;
              if(!match())return;
              window.__lumaStopSkip?.();
              const check=e=>{
                const v=e.target;
                if(!(v instanceof HTMLVideoElement)||v.paused||v.seeking||!match()||document.querySelector('.ad-showing'))return;
                for(const [a,b] of ranges)if(v.currentTime>=a&&v.currentTime<b-.15&&b<=v.duration){v.currentTime=b;break}
              };
              document.addEventListener('timeupdate',check,true);
              window.__lumaStopSkip=()=>document.removeEventListener('timeupdate',check,true);
            })()
            """, JSONObject.quote(id),segments.toString());
    }
}
