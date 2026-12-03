; Pinterest UI Research — Single-File Portable EXE (auto-extracts WebView2Loader.dll on first run)
Name "Pinterest UI Research"
OutFile "target\release\bundle\nsis\Pinterest-UI-Research_1.0.11_x64-portable.exe"
Icon "icons\icon.ico"
Unicode True
SilentInstall silent
RequestExecutionLevel user
AutoCloseWindow true

Section "RunPortable"
  StrCpy $0 "$LOCALAPPDATA\PinScopeUI-Portable\1.0.11"
  CreateDirectory "$0"
  SetOutPath "$0"

  IfFileExists "$0\WebView2Loader.dll" +2 0
    File "target\release\WebView2Loader.dll"

  IfFileExists "$0\pinterest-ui-research-panel.exe" +2 0
    File "target\release\pinterest-ui-research-panel.exe"

  Exec '"$0\pinterest-ui-research-panel.exe"'
SectionEnd
