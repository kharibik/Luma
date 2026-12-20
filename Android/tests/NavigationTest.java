package io.luma.glass;
public class NavigationTest {
  static int checks;
  static void check(boolean ok){if(!ok)throw new AssertionError(checks);checks++;}
  public static void main(String[] args) {
    check(Navigation.target("example.com","Google",false).equals("https://example.com"));
    check(Navigation.target("пример.рф","Яндекс",false).equals("https://xn--e1afmkfd.xn--p1ai"));
    check(Navigation.target("привет мир","Яндекс",false).startsWith("https://yandex.ru/search/?text=%D0%BF"));
    check(Navigation.target("test query","DuckDuckGo",false).equals("https://duckduckgo.com/?q=test+query"));
    check(Navigation.target("localhost:8443","",false).equals("http://localhost:8443"));
    check(Navigation.target("https://example.com/some path","Google",false).equals("https://example.com/some%20path"));
    check(Navigation.target("hello world","Google",true).isEmpty());
    check(Navigation.target("javascript:alert(1)","",false).isEmpty());
    check(Navigation.target("https://name:password@foo.test/","",false).isEmpty());
    check(!Navigation.web("file:///home.html"));
    check(!Navigation.web("content://foo.com"));
    check(!Navigation.web("https://luma.invalid/"));
    check(Navigation.blocked("doubleclick.net"));
    check(Navigation.blocked("ads.doubleclick.net"));
    check(!Navigation.blocked("notdoubleclick.net"));
    check(!Navigation.blocked("example.com"));
    System.out.println("PASS "+checks+" checks");
  }
}
