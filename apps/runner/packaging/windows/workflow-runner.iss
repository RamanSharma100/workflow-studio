#define MyAppName "Workflow Studio Runner"
#define MyAppExeName "workflow-runner.exe"
#ifndef MyAppVersion
  #define MyAppVersion "0.1.0"
#endif
#ifndef BinaryPath
  #define BinaryPath "..\..\target\release\workflow-runner.exe"
#endif

[Setup]
AppId={{8F6D6E85-9A1D-4C2B-9E74-0F2C81E7D5A1}
AppName={#MyAppName}
AppVersion={#MyAppVersion}
AppPublisher=Workflow Studio
AppPublisherURL=https://studio.rsharma.tech
AppSupportURL=mailto:founder@studio.rsharma.tech
AppUpdatesURL=https://github.com/RamanSharma100/workflow-studio/releases/latest
DefaultDirName={localappdata}\Programs\WorkflowStudioRunner
DefaultGroupName={#MyAppName}
PrivilegesRequired=lowest
OutputDir=..\..\..\..\dist\installers
OutputBaseFilename=workflow-runner-windows-x64-setup
Compression=lzma
SolidCompression=yes
WizardStyle=modern
DisableProgramGroupPage=yes

[Languages]
Name: "english"; MessagesFile: "compiler:Default.isl"

[Tasks]
Name: "autostart"; Description: "Start Workflow Runner automatically when I sign in to Windows"; GroupDescription: "Additional options:"; Flags: checkedonce

[Files]
Source: "{#BinaryPath}"; DestDir: "{app}"; Flags: ignoreversion
Source: "MANUAL.txt"; DestDir: "{app}"; Flags: ignoreversion

[Icons]
Name: "{group}\{#MyAppName}"; Filename: "{app}\{#MyAppExeName}"
Name: "{group}\Beta User Manual"; Filename: "{app}\MANUAL.txt"
Name: "{group}\Uninstall {#MyAppName}"; Filename: "{uninstallexe}"

[Registry]
Root: HKCU; Subkey: "Software\Microsoft\Windows\CurrentVersion\Run"; ValueType: string; ValueName: "WorkflowStudioRunner"; ValueData: """{app}\{#MyAppExeName}"""; Flags: uninsdeletevalue; Tasks: autostart

[Run]
Filename: "{app}\{#MyAppExeName}"; Description: "Launch {#MyAppName} and authorize this device now"; Flags: nowait postinstall skipifsilent
