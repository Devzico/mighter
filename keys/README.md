# The signing key

Part of [Mighter](../README.md).

`mighter.keystore` is the key this app is signed with. Alias `mighter`, store and key password
`android`, RSA 2048, valid for 30 years.

Android installs an update over an installed app only when the new APK is signed with the same key as
the old one. That is the whole reason this file matters:

- **Keep it, and back it up somewhere that is not this repository.** Without it you cannot ship an
  update to a phone that already has the game. The only way out is to uninstall, which deletes the
  saved progress.
- **Do not commit it.** [.gitignore](../.gitignore) already keeps `keys/*.keystore` out of git. A
  keystore in a public repository lets anyone sign an update that Android will accept as this app.
- **The password is in [build.sh](../build.sh).** That is fine for a game on your own phone. Before
  publishing anywhere, generate a fresh key with your own passwords and update the `apksigner` line.

The file travels in this archive because the archive is the whole project and the phone copy needs it
to keep updating. If you push this to GitHub, delete the file from the repository after you back it up
elsewhere, or keep the repository private.

Building and installing are in [docs/BUILD.md](../docs/BUILD.md).
