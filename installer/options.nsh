!macro customInstallMode
  StrCpy $isForceCurrentInstall "1"
!macroend

!macro customPageAfterChangeDir
  Var MayKeyDesktopCheckbox
  Var MayKeyDesktopChoice
  Page custom MayKeyDesktopPage MayKeyDesktopPageLeave

  Function MayKeyDesktopPage
    !insertmacro MUI_HEADER_TEXT "Collegamenti" "Scegli come accedere a MayKey"
    nsDialogs::Create 1018
    Pop $0
    ${If} $0 == error
      Abort
    ${EndIf}
    ${NSD_CreateLabel} 0 0 100% 24u "MayKey verrà aggiunto al menu Start. Puoi creare anche un collegamento sul desktop."
    Pop $0
    ${NSD_CreateCheckbox} 0 30u 100% 12u "Crea un collegamento sul desktop"
    Pop $MayKeyDesktopCheckbox
    ${If} $MayKeyDesktopChoice == ""
      ${If} ${FileExists} "$DESKTOP\${SHORTCUT_NAME}.lnk"
        StrCpy $MayKeyDesktopChoice ${BST_CHECKED}
      ${Else}
        StrCpy $MayKeyDesktopChoice ${BST_UNCHECKED}
      ${EndIf}
    ${EndIf}
    ${NSD_SetState} $MayKeyDesktopCheckbox $MayKeyDesktopChoice
    nsDialogs::Show
  FunctionEnd

  Function MayKeyDesktopPageLeave
    ${NSD_GetState} $MayKeyDesktopCheckbox $MayKeyDesktopChoice
  FunctionEnd
!macroend

!macro customInstall
  ${If} $MayKeyDesktopChoice == ${BST_CHECKED}
    CreateShortCut "$newDesktopLink" "$appExe" "" "$appExe" 0
  ${ElseIf} $MayKeyDesktopChoice == ${BST_UNCHECKED}
    Delete "$newDesktopLink"
  ${EndIf}
!macroend

!macro customUnInstall
  ${IfNot} ${isUpdated}
    Delete "$DESKTOP\${SHORTCUT_NAME}.lnk"
  ${EndIf}
!macroend
