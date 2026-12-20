package io.luma.glass;

import java.io.*;
import java.net.*;
import java.security.*;
import java.security.cert.*;
import java.util.Locale;
import javax.net.ssl.*;
import static java.nio.charset.StandardCharsets.UTF_8;

final class Pair {
    private static void write(DataOutputStream out,String value)throws IOException {
        byte[] bytes=value.getBytes(UTF_8);
        if(bytes.length>1048576)throw new IOException();
        out.writeInt(bytes.length);out.write(bytes);out.flush();
    }
    private static String read(DataInputStream in)throws IOException {
        int n=in.readInt();
        if(n<1||n>1048576)throw new IOException();
        byte[] bytes=new byte[n];in.readFully(bytes);
        return new String(bytes,UTF_8);
    }
    static String exchange(String ip,String key,String code,String data)throws Exception {
        if(!ip.matches("[0-9]{1,3}(\\.[0-9]{1,3}){3}")||!key.matches("[0-9A-F]{16}"))throw new IllegalArgumentException();
        String[] parts=ip.split("\\.");
        byte[] raw=new byte[4];
        for(int i=0;i<4;i++){int b=Integer.parseInt(parts[i]);if(b>255)throw new IllegalArgumentException();raw[i]=(byte)b;}
        InetAddress local=InetAddress.getByAddress(raw);
        if(!local.isSiteLocalAddress())throw new IllegalArgumentException();
        SSLContext context=SSLContext.getInstance("TLS");
        context.init(null,new TrustManager[]{new X509TrustManager(){
            public X509Certificate[] getAcceptedIssuers(){return new X509Certificate[0];}
            public void checkClientTrusted(X509Certificate[] c,String s)throws CertificateException{throw new CertificateException();}
            public void checkServerTrusted(X509Certificate[] c,String s)throws CertificateException{
                if(c==null||c.length!=1)throw new CertificateException();
                try{
                    c[0].checkValidity();c[0].verify(c[0].getPublicKey());
                    byte[] digest=MessageDigest.getInstance("SHA-256").digest(c[0].getEncoded());
                    StringBuilder check=new StringBuilder();
                    for(int i=0;i<8;i++)check.append(String.format(Locale.US,"%02X",digest[i]));
                    if(!key.equals(check.toString()))throw new CertificateException();
                }catch(GeneralSecurityException err){throw new CertificateException(err);}
            }
        }},null);
        try(SSLSocket socket=(SSLSocket)context.getSocketFactory().createSocket()){
            socket.connect(new InetSocketAddress(local,49623),8000);
            socket.setSoTimeout(90000);
            socket.setEnabledProtocols(new String[]{"TLSv1.2"});
            socket.startHandshake();
            DataOutputStream out=new DataOutputStream(socket.getOutputStream());
            DataInputStream in=new DataInputStream(socket.getInputStream());
            write(out,"LUMA2 "+code);
            if(!"OK".equals(read(in)))throw new IOException();
            write(out,data);
            String reply=read(in);
            if(!reply.startsWith("{")||!reply.endsWith("}"))throw new IOException();
            write(out,"DONE");return reply;
        }
    }
}
