# Installer e release Windows

Per provare MayKey senza installazione apri `dist/MayKey-Portable-0.2.0.exe`.

## Installare o aggiornare

1. Apri `MayKey-Setup-0.2.0.exe` per installare nella tua utenza Windows.
2. Scegli se aggiungere anche l'icona sul desktop. Il collegamento nel menu
   Start viene creato comunque.
3. Per aggiornare, chiudi MayKey e avvia il nuovo setup sopra l'installazione
   precedente. Tonalità, modo e registro restano nel profilo dell'utente.
4. Per disinstallare: **Impostazioni → App → App installate → MayKey**.

## Preparare la distribuzione

```powershell
npm.cmd ci
npm.cmd test
npm.cmd run test:desktop
$env:CSC_IDENTITY_AUTO_DISCOVERY = 'false'
npm.cmd run build:win
npm.cmd run prepare:release
```

Il setup e il portatile vengono compilati in `build/windows/`. Lo script di preparazione
verifica la versione del file e il checksum, controlla eventuali conflitti e
prepara gli allegati in `dist/releases/vX.Y.Z/`:

- `MayKey-Setup-X.Y.Z.exe`
- `MayKey-Setup-X.Y.Z.exe.sha256`
- `MayKey-Portable-X.Y.Z.exe` e `MayKey-Portable-X.Y.Z.exe.sha256`
- `release.json` con `version`, `source_commit` e `artifacts`, lista di oggetti
  con `name`, `sha256` e `size_bytes` per ogni EXE.
  L'attuale script lascia `source_commit` a `null`, perché non certifica la commit di build.

Entrambi gli EXE sono disponibili anche direttamente in `dist/`. Gli archivi esistenti non vengono
sostituiti con contenuti differenti. I file sopra sono gli allegati previsti
per una release GitHub; la preparazione non pubblica nulla.

Prima di distribuire, verificare versione, SHA-256, stato Authenticode,
installazione, avvio, aggiornamento e disinstallazione. Per controllare una
copia scaricata, confronta il digest restituito da `Get-FileHash` in PowerShell
con quello riportato nel file `.exe.sha256`.
