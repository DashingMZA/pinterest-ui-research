; Pinterest UI Research — Windows NSIS Installer
!include "MUI2.nsh"

Name "Pinterest UI Research"
OutFile "target\release\bundle\nsis\Pinterest-UI-Research_1.0.11_x64-setup.exe"
Unicode True
InstallDir "$LOCALAPPDATA\Programs\Pinterest UI Research"
InstallDirRegKey HKCU "Software\PinScope\PinterestUIResearch" "InstallDir"
RequestExecutionLevel user

!define MUI_ABORTWARNING
!define MUI_ICON "icons\icon.ico"
!define MUI_UNICON "icons\icon.ico"
!define MUI_FINISHPAGE_RUN "$INSTDIR\pinterest-ui-research-panel.exe"
!define MUI_FINISHPAGE_RUN_TEXT "Launch Pinterest UI Research"

!insertmacro MUI_PAGE_WELCOME
!insertmacro MUI_PAGE_DIRECTORY
!insertmacro MUI_PAGE_INSTFILES
!insertmacro MUI_PAGE_FINISH

!insertmacro MUI_UNPAGE_CONFIRM
!insertmacro MUI_UNPAGE_INSTFILES

!insertmacro MUI_LANGUAGE "English"
!insertmacro MUI_LANGUAGE "PortugueseBR"

Section "Pinterest UI Research" SecMain
  ; Close any running instance cleanly before replacing binaries (user session/cookies in ~/.pinterest-ui-research/state.json stay intact)
  nsExec::ExecToStack 'taskkill /F /IM pinterest-ui-research-panel.exe'
  Pop $0
  Pop $1
  Sleep 400

  SetOutPath "$INSTDIR"
  File "target\release\pinterest-ui-research-panel.exe"
  File "target\release\WebView2Loader.dll"
  File "icons\icon.ico"

  WriteRegStr HKCU "Software\PinScope\PinterestUIResearch" "InstallDir" "$INSTDIR"
  WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\PinterestUIResearch" "DisplayName" "Pinterest UI Research"
  WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\PinterestUIResearch" "DisplayVersion" "1.0.11"
  WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\PinterestUIResearch" "Publisher" "PinScope UI"
  WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\PinterestUIResearch" "DisplayIcon" "$INSTDIR\icon.ico"
  WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\PinterestUIResearch" "UninstallString" '"$INSTDIR\Uninstall.exe"'
  WriteRegDWORD HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\PinterestUIResearch" "NoModify" 1
  WriteRegDWORD HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\PinterestUIResearch" "NoRepair" 1

  WriteUninstaller "$INSTDIR\Uninstall.exe"

  CreateDirectory "$SMPROGRAMS\Pinterest UI Research"
  CreateShortcut "$SMPROGRAMS\Pinterest UI Research\Pinterest UI Research.lnk" "$INSTDIR\pinterest-ui-research-panel.exe" "" "$INSTDIR\icon.ico"
  CreateShortcut "$SMPROGRAMS\Pinterest UI Research\Uninstall.lnk" "$INSTDIR\Uninstall.exe" "" "$INSTDIR\icon.ico"
  CreateShortcut "$DESKTOP\Pinterest UI Research.lnk" "$INSTDIR\pinterest-ui-research-panel.exe" "" "$INSTDIR\icon.ico"
SectionEnd

Section "Uninstall"
  Delete "$DESKTOP\Pinterest UI Research.lnk"
  Delete "$SMPROGRAMS\Pinterest UI Research\Pinterest UI Research.lnk"
  Delete "$SMPROGRAMS\Pinterest UI Research\Uninstall.lnk"
  RMDir "$SMPROGRAMS\Pinterest UI Research"

  Delete "$INSTDIR\pinterest-ui-research-panel.exe"
  Delete "$INSTDIR\WebView2Loader.dll"
  Delete "$INSTDIR\icon.ico"
  Delete "$INSTDIR\Uninstall.exe"
  RMDir "$INSTDIR"

  DeleteRegKey HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\PinterestUIResearch"
  DeleteRegKey HKCU "Software\PinScope\PinterestUIResearch"
SectionEnd
