; Runs at the end of the Windows installer. Tauri gives .screenplay files the
; icon of the app itself; this puts the script page in its place. "screenplay"
; is the name Tauri registers the file type under (the extension).
!macro NSIS_HOOK_POSTINSTALL
  WriteRegStr SHCTX "Software\Classes\screenplay\DefaultIcon" "" "$\"$INSTDIR\document.ico$\""
  ; Tell Explorer that file icons have changed (SHCNE_ASSOCCHANGED)
  System::Call 'shell32::SHChangeNotify(i 0x08000000, i 0, p 0, p 0)'
!macroend
