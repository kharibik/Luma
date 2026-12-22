'use strict';
browser.theme.update({colors:{
  frame:'#1a1d26',tab_background_text:'#e3e7f2',tab_selected:'#303541',
  tab_line:'#83d6ff',toolbar:'#26282f',toolbar_text:'#f9fafd',
  toolbar_field:'#1b1d22',toolbar_field_text:'#f9fafd',icons:'#edf3ff',
  popup:'#26282f',popup_text:'#f9fafd',button_background_hover:'#363d4a'
}});
// Open our dashboard in a new tab. Never rewrite a restored browsing tab.
browser.tabs.create({url:browser.runtime.getURL('home.html'),active:true});
