package io.luma.glass;

import java.net.URI;
import java.net.IDN;
import java.net.URLEncoder;
import java.util.Locale;
import java.nio.charset.StandardCharsets;

final class Navigation {
    static final String UI = "luma.invalid";
    static boolean web(String raw) {
        if(raw==null || raw.length()>16384 || raw.indexOf('\\')>=0) return false;
        try {
            URI u = URI.create(raw);
            String h=u.getHost();
            return ("https".equalsIgnoreCase(u.getScheme()) || "http".equalsIgnoreCase(u.getScheme()))
                && h!=null && !h.isEmpty() && u.getRawUserInfo()==null && !UI.equalsIgnoreCase(h)
                && u.getPort()<=65535;
        } catch(IllegalArgumentException ex) { return false; }
    }
    static String target(String raw,String provider,boolean linkOnly) {
        String v=raw.trim();
        if(v.isEmpty() || v.length()>6000 || v.matches("(?is)^(javascript|file|content|intent|data|about|blob|tel|mailto|chrome|ftp):.*"))return "";
        boolean explicit=v.matches("(?is)^https?://.*");
        boolean local=v.matches("(?i)^(localhost|127(?:\\.\\d+){3}|\\[::1\\])([:/?#].*)?$");
        boolean domain=v.matches("(?iu)^([^\\s./?#:]+\\.)+[^\\s./?#:]+(:\\d+)?([/?#].*)?$");
        if(explicit||local||domain||linkOnly) {
            try {
                String url=explicit?v:(local?"http://":"https://")+v;
                URI u=URI.create(url.replace(" ","%20"));
                String auth=u.getRawAuthority();
                if(auth==null || auth.contains("@") || auth.contains("%"))return "";
                if(u.getHost()==null && !auth.startsWith("[")){
                    int i=auth.lastIndexOf(':');
                    String ascii=IDN.toASCII(i<0?auth:auth.substring(0,i),IDN.USE_STD3_ASCII_RULES);
                    String suffix=i<0?"":auth.substring(i);
                    String tail=u.toString().substring(u.getScheme().length()+3+auth.length());
                    url=u.getScheme()+"://"+ascii+suffix+tail;
                    u=URI.create(url);
                }
                String result=u.toASCIIString();
                if(web(result))return result;
            }catch(IllegalArgumentException ignored){}
            if(explicit||linkOnly)return "";
        }
        if(linkOnly || v.contains("://"))return "";
        String prefix="Яндекс".equals(provider)?"https://yandex.ru/search/?text=":
              "DuckDuckGo".equals(provider)?"https://duckduckgo.com/?q=":"https://www.google.com/search?q=";
        String out=prefix+URLEncoder.encode(v, StandardCharsets.UTF_8);
        return web(out)?out:"";
    }
    static final String[] HOSTS={
        "doubleclick.net","googleadservices.com","googlesyndication.com","adservice.google.com",
        "adnxs.com","adsrvr.org","adform.net","amazon-adsystem.com","adsystem.com",
        "adfox.ru","an.yandex.ru","mc.yandex.ru","ad.mail.ru","top-fwz1.mail.ru","ads.vk.com",
        "criteo.com","criteo.net","taboola.com","outbrain.com","pubmatic.com","openx.net",
        "rubiconproject.com","smartadserver.com","moatads.com","ads-twitter.com","connect.facebook.net",
        "scorecardresearch.com","google-analytics.com","hotjar.com","quantserve.com","adroll.com",
        "casalemedia.com","bidswitch.net","ads.yahoo.com","ads.linkedin.com","ads.tiktok.com"
    };
    static boolean blocked(String name){
        if(name==null)return false;
        String host=name.toLowerCase(Locale.ROOT);
        if(host.endsWith("."))host=host.substring(0,host.length()-1);
        for(String rule:HOSTS)if(host.equals(rule)||host.endsWith("."+rule))return true;
        return false;
    }
}
