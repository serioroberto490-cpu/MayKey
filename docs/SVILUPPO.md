# Sviluppo

Da Windows x64, usare Node.js 24 con npm:

```powershell
npm.cmd ci
npm.cmd start
npm.cmd test
npm.cmd run test:desktop
```

Il test desktop avvia la finestra Electron con un profilo temporaneo, carica
il banco audio e controlla la mappatura del tastierino, incluse più note
premute, alterazioni, cambio di registro e rilascio alla perdita del focus.
I test musicali verificano anche la copertura dei campioni ai limiti del registro.

`package.json` è la fonte della versione. La finestra serve solo risorse locali:
interfaccia da `src/`, campioni e catalogo da `assets/salamander/`. Il coro e
l'icona sono SVG originali. Il README, le note e il changelog vanno allineati
quando si cambia versione.

Per produrre l'installer su richiesta, vedi [RELEASES.md](RELEASES.md).
