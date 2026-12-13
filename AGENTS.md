# MayKey

- Progetto Windows; RootEar è un riferimento in sola lettura.
- Fonte della versione: `package.json`. Allineare il README, le note della versione e l'interfaccia; la UI legge la versione dai metadati. Distinguere la versione dei sorgenti dall'ultimo installer realmente compilato.
- `dist/` e `build/` sono esclusi da Git. Conservare le release in `dist/releases/vX.Y.Z/` con `MayKey-Setup-X.Y.Z.exe`, `.exe.sha256` e `release.json`. Eventuali report devono riferirsi al setup reale. Conservare gli archivi precedenti e rifiutare sovrascritture incompatibili.
- A ogni release Windows richiesta preparare sempre anche `MayKey-Portable-X.Y.Z.exe` pronto alla prova. Usare `npm run prepare:release` sui due pacchetti già compilati: il comando archivia entrambi con checksum e manifest e lascia entrambi gli EXE direttamente in `dist/`. Vedere `docs/RELEASES.md`.
- Niente build di release, staging, commit, tag, push o pubblicazione senza richiesta esplicita. Il push non autorizza la pubblicazione. Non includere dati locali, segreti o certificati.
