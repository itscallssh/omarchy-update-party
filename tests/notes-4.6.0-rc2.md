> **⚠️ This is a release candidate, not a final release.** Expect bugs, rough edges, and the occasional thing that breaks outright. Run it on a test machine, or make sure you have a working backup (or a snapshot you know how to roll back to) before you upgrade a machine you depend on.

Omarchy 4.6 brings open models home. Your coding agents can now run on a model that lives entirely on your own machine, or on another machine on your tailnet, set up right from the agents panel. The same local models make pictures in Fantasi and endless music in Flowtunes.

Beyond local models, Omarchy gets its own file manager in Folio, media viewer in Omaview, config editor in Plain, and a little arcade in Game Vibes. New installs switch to Google Chrome, icons now come in themed sets, and the display panel has been rebuilt around a map you can drag your monitors around on. Boot, shutdown, and the desktop under memory pressure are all noticeably faster, a new Region setup brings Omarchy to China, and Snapdragon support grows by another row of laptops.

Try it on an existing machine with `Update > Channel > RC`, then `Update > Omarchy`. Please report anything that breaks on [GitHub](https://github.com/omacom/omarchy/issues).

Install on new machines with the ISO:

**x86_64:**

- Download: [https://iso.omarchy.org/omarchy-4.6.0-rc2-x86.iso](https://iso.omarchy.org/omarchy-4.6.0-rc2-x86.iso)
- SHA256: `6d14a0ef84be147e2af373840ca803074491d7fe5474fc19f383f516a8d3ef49`

**aarch64:**

- Download: [https://iso.omarchy.org/omarchy-4.6.0-rc2-aarch64.iso](https://iso.omarchy.org/omarchy-4.6.0-rc2-aarch64.iso)
- SHA256: `f005e4afab3cc74b542ff2e8fc8386e5f32f9609bc0b2b41a421a22de0b04757`

**Snapdragon:**

- Download: [https://iso.omarchy.org/omarchy-4.6.0-rc2-snapdragon.iso](https://iso.omarchy.org/omarchy-4.6.0-rc2-snapdragon.iso)
- SHA256: `792788df7cd362ade375b8d556d3f4dd3b7d762135458bfc9b40c08af6d36b40`

**China editions:**

- x86_64: [https://iso.omarchy.cn/omarchy-cn-4.6.0-rc2-x86.iso](https://iso.omarchy.cn/omarchy-cn-4.6.0-rc2-x86.iso) (`d5400fb8d6e2fe693445e34a82d48683752a87ff0402469b34744863da80f176`)
- aarch64: [https://iso.omarchy.cn/omarchy-cn-4.6.0-rc2-aarch64.iso](https://iso.omarchy.cn/omarchy-cn-4.6.0-rc2-aarch64.iso) (`732ed8394d2f38421f203bf63b5b1658cd77487fddaf21450aaf15a9736d8b3d`)
- Snapdragon: [https://iso.omarchy.cn/omarchy-cn-4.6.0-rc2-snapdragon.iso](https://iso.omarchy.cn/omarchy-cn-4.6.0-rc2-snapdragon.iso) (`88501f9c3b5c6f236e10a19e6d62db81c359f8c89ef2eb7693b1fe92ccfc4437`)

Note: If the installer stick isn't offered or won't start in Legacy/CSM boot mode, boot it in UEFI mode instead. (mostly affects devices older than 2011)

## New in rc2

- **Omarchy boot splash and greetd login screen:** Replaces Plymouth and SDDM with Omarchy's own boot splash (with `systemd-boot` and HiDPI support) and greetd login screen, fading directly from desktop to logo on shutdown and reboot.
- **Transparent menu bar, floating titlebars, and dock polish:** New installs start on a transparent menu bar with adaptive text contrast over low-contrast wallpapers; floating windows get themed Omarchy titlebars with a tile button and app icons; Chromium-family browsers use the system titlebar; and the dock gains configurable visibility while staying out of the way on tiled desktops and bottom bars.
- **Faster desktop, boot, and browser launches:** Keeps the default browser running hidden so it opens immediately; speeds up first-boot LUKS re-key and hybrid NVIDIA UKI builds; switches Btrfs mounts to `noatime` and `compress=zstd:1`; raises Mesa and NVIDIA shader caches to 4 GiB; and trims idle memory and startup overhead across the shell, UDisks2 automounter, socket-activated CUPS, and 8 GiB machines.
- **Power, battery, and laptop hardware:** Adds battery history, sleep drain visibility, battery health, and charge limits to the power panel; enables `intel-lpmd` and Wi-Fi power save on Intel Meteor Lake / Arrow Lake-U / Wildcat Lake; adds `nvidia-powerd` Dynamic Boost on supported NVIDIA laptops; matches Razer laptop keyboard lighting to the active theme; adds speaker and deep-sleep tuning on ASUS Zenbook 14 (UX3480QA) and re-enables `s2idle` on Zenbook A16; and ships Snapdragon X1 `s2idle`, hibernate, and eDP kernel fixes.
- **Gaming improvements:** Autoloads `ntsync` for Proton/Wine, enables low-latency display options for fullscreen gaming, silences notifications on fullscreen displays, keeps the touchpad live while typing in games, adds controller udev rules across installers, and fixes hybrid-GPU `lib32` / `nvidia-prime` setups.
- **Security, browsers, and region setup:** Adds Passwordless Login under `Setup > Security`, encrypted drive unlock via keyfile, GitHub sign-in from `Setup > Git`, Ladybird in the browser install/remove/default menus, and China/Global edition switching under `Setup > Region > Edition` (with `Maple Mono NF CN` and China ARM mirrors).
- **Installer and live ISO:** Every install is now encrypted; installs are significantly faster with pre-built `omarchy-splash` UKIs, overlapped LUKS calibration, and fast staged LUKS enrollment; every root image block is checksum-verified before writing and the disk is wiped only after preflight checks pass; Try Omarchy hands off cleanly from the welcome screen without a blank flash and rebinds Wi-Fi drivers needing late firmware; and Snapdragon live ISOs now boot from Ventoy.
- **Key fixes since rc1:** Stops boots from freezing after a correct disk password, fixes installer flicker on Intel laptops, persists Wayland clipboard selections after the source app closes, removes the stale `.NET 9` runtime blocking `omarchy update`, repairs Git credentials left pointing at the retired `gh` shim, fixes Chromium hardware video decode/encode, and updates the RC Arch mirror with the `libcupsfilters` multi-copy printing fix.

Changes since rc1: https://github.com/omacom/omarchy/compare/v4.6.0-rc1...v4.6.0-rc2

## Highlights

- **Local models for your agents:** Open the agents panel with Super + Ctrl + X, or run `omarchy models use best text`, and Omarchy installs a catalog model that fits your machine in a locked-down container with no network; they open in Pi (now shipped with Omarchy), can be shared over Tailscale, and two cabled DGX Sparks can run a model together.
- **One agents panel for everything:** Subscriptions, pay-as-you-go providers, and local models now live in one reorderable list, where you can star a default (Super + Shift + Ctrl + A and the Quake console open it), add a second Claude or Codex account, and keep shared instructions in `~/.agents/AGENTS.md`.
- **Fantasi and Flowtunes:** Both install by default and run on local models: Fantasi makes pictures, video clips, and songs on your machine, and Flowtunes plays endless music in the genre you pick, with the media keys and the bar treating it like any other player.
- **Game Vibes:** A full-screen arcade for the games your agent makes, with Checkmate, Cards, Neon Swarm, and Death Wish included; make a new one from Make something cool, or install someone else's from git under Install > Gaming > Game Vibes.
- **Folio replaces Nautilus:** Omarchy's own file manager replaces Nautilus on every install, existing ones included, still opens with Super + Shift + F, and also handles Open and Save dialogs for other apps.
- **Omaview replaces imv and mpv:** Omarchy's own picture viewer and media player, listed as Media Viewer, opens a photo, video, song, or whole folder in one window, including HEIC, AVIF, and JPEG XL, and screen recordings and yt-dlp downloads open in it when they finish.
- **Plain for config files, Omawrite for Markdown:** New installs open config and text files in Plain (existing installs keep Neovim as their editor), Markdown files open in Omawrite, and whatever you pick under Setup > Defaults > Editor now opens text files from every app.
- **Google Chrome is the default browser:** New installs get Chrome instead of Chromium, plus Spotify and Netflix as default web apps; existing installs keep the browser they have, and Chromium users get an offer to switch after updating.
- **Icon sets in your theme's colors:** Icons are now a separate set drawn in your theme's colors, picked under Appearance > Icons (Papercraft is the default, with Arcade and Original included); the Yaru icon theme is gone, and Qt apps theme through qtengine.
- **Live background loops and new theme intros:** New intros ship for Gruvbox, Kanagawa, Lupine, and Solitude, background switches slide across every monitor without a black flash, and eight themes can play a live background loop when animations are on (the still shows on battery).
- **A rebuilt display panel:** The panel now shows one monitor at a time with its own brightness, scale, resolution, and refresh rate, plus a map you can drag and snap; settings are saved per physical monitor, not per port, and `~/.config/hypr/monitors.lua` migrates automatically.
- **Touchpad gestures on by default:** Three- and four-finger gestures are now on for switching workspaces, the agent console, the Omarchy menu, moving a window, and fullscreen; the update leaves custom gestures alone, or set `omarchy_default_gestures = false` in `~/.config/hypr/hyprland.lua` to turn them off.
- **A native screensaver:** The screensaver is now a native Wayland surface from tobi that draws across every display at once and disappears as soon as you move the mouse, click, scroll, or press a key.
- **Faster boot, shutdown, and desktop under memory pressure:** Boot no longer waits on the network, shutdown is quicker, Hyprland and the shell stay off swap (worst frame stalls drop from about 160 ms to 17 ms), and integrated AMD and Intel GPUs can use all but 8 GiB of RAM.
- **More Snapdragon laptops and other hardware:** Support grows by another row of Snapdragon machines (Surface, ASUS, HP, Lenovo, and X2 laptops among them), with disk unlock on the built-in screen and firmware packages, plus NVIDIA prebuilt drivers, Apple-silicon display and camera fixes, and work on the HP ZBook Ultra G3a, Dell XPS 16, and Raspberry Pi 4.
- **Setup > Region, and Omarchy in China:** Region now holds Language, Timezone, and the new Formats setting; the China ISO binds local apps and keys, uses local package mirrors, and starts on the Jade Horse theme.
- **First-boot setup matches the installer:** First boot uses the same screens as the installer, with a language step and a review at the end, and the machine is named after you and the hardware (change it under Setup > Network > Hostname).
- **Try Omarchy live from the ISO:** Boot the x86_64 ISO and press Space on the welcome screen to run a full Omarchy desktop in RAM without touching your disks; install apps, switch themes, and test your hardware, then reboot to install when you're ready.

## Features

- Replace Plymouth with the Omarchy boot splash and SDDM with greetd's login screen by @outfoxxed in #20404 (plus systemd-boot support in #20746, HiDPI simpledrm scaling in #20925, and direct desktop-to-logo shutdown fade in #20574)
- Default new installs to a transparent menu bar with adaptive text contrast and soft mist over low-contrast wallpapers by @dhh in #20624, #20591 and #20671
- Add floating titlebars everywhere (with app icons and a tile button) and configurable dock visibility on every workspace by @dhh and @omarchybot in #20529, #20572, #20778, #20796 and #20981
- Give Chromium-family browsers Omarchy's titlebar on the system title bar by @dhh in #20557, #20583, #20642 and #20776
- Keep the default browser running hidden so it opens instantly by @omarchybot in #20910 and #20928
- Add battery history, sleep drain visibility, battery health, and charge limit to the power panel by @dhh in #20379 and #20881
- Add Passwordless Login to Setup > Security by @dhh in #20406 and #20448
- Unlock encrypted drives with a keyfile before asking for the password by @omarchybot in #20457
- Add Ladybird to the browser install, remove, and default menus by @dhh in #20537 and #20728
- Sign in to GitHub from Setup > Git with a prefilled token page by @dhh in #20768
- Switch between the China and global editions under Setup > Region > Edition, start China installs on Maple Mono NF CN, and use China ARM mirrors by @omarchybot in #20924, #20944, #20956 and #20936
- Turn Game Vibes into a live-reloading Studio app by @dhh in #20810
- Add tooltips on bar indicator icons by @abdulkalam1233 in #19205
- Shake the lock screen field on a wrong password by @jankeesvw in #20682
- Enable hardware video decode and encode in Chromium-based browsers by @dhh in #20376
- Autoload `ntsync` for Proton/Wine, enable Hyprland low-latency fullscreen display options, silence fullscreen notifications, add controller udev rules, and keep the touchpad live while typing in games by @dhh in #20584, #20585, #20586, #20587 and #20938
- Tune kernel VM, Btrfs mounts (`noatime`, `compress=zstd:1`), 4 GiB Mesa/NVIDIA shader caches, 8 GiB zram/memory limits, lightweight UDisks2 automounter, and socket-activated CUPS by @dhh and @omarchybot in #20410, #20412, #20420, #20422, #20426, #20729, #20731 and #20732
- Enable Intel HWP dynamic boost, `intel-lpmd` on Meteor Lake / Arrow Lake-U / Wildcat Lake, AX211 Wi-Fi power save, and `nvidia-powerd` Dynamic Boost on supported laptops by @dhh in #20377, #20393, #20394, #20397 and #20937
- Match Razer laptop keyboards to the active theme by @dhh in #20440
- Add speaker and PSCI deep-sleep tuning for the ASUS Zenbook 14 (UX3480QA) and re-enable `s2idle` on the ASUS Zenbook A16 (UX3607OA) by @dhh and @emirb in #20416, #20434 and #20541
- Add one-shot `omarchy agent resume` for next login and progressive CLI install status in the Agents panel by @dhh in #20454 and #20467
- Make the look tools and make skills work for agents on local models by @dhh in #20203
- Cycle workspace layouts as tiling, floating, scrolling and cascade floating windows from the centre by @dhh in #20769, #20795 and #20801
- Add `omarchy refresh dock` and mouse actions across Menu, Clipboard, and Agents panels by @dhh in #20560, #20561 and #20782
- Keep Serbian Latin native across installer, unlock, and desktop by @emirb in #20818
- Use `agy` CLI for Antigravity usage limits to include weekly quotas by @dhh in #20916
- Speed up first-boot LUKS re-key, hardware setup, and hybrid NVIDIA UKI builds by @dhh in #20908 and #20931
- Add systemd-boot, with snapshot boot and restore by @omarchybot in #19667
- Add a camera panel with live brightness, warmth, and tint by @dhh in #20304
- Add a Shure MV7+ panel for the mic's onboard sound processing by @dhh in #20298
- Add a full-screen fingerprint setup panel by @dhh in #20337
- Add omarchy network and omarchy bluetooth for Wi-Fi, Ethernet, and Bluetooth from the terminal by @dhh, @emirb in #20331
- Add omarchy rollcall to check a machine's hardware by @omarchybot in #20107
- Add the initial oligarchy tests by @ThePrimeagen in #16926
- Add Hex as a local dictation engine next to Superwhisper and Voxtype by @dhh in #17186
- Add the Herdr desktop app to Install > AI, with your theme and the same keybindings as the terminal herdr, by @jankeesvw, @claytonfaria and @dhh in #17132, #17118 and #18073
- Add Antigravity to Install > AI by @pranavb in #19557
- Add Notion and WeChat to Install > Service by @dhh in #17557 and #19654
- Add Terminal, Browser, and Activity Monitor to the app launcher, and show the focused app's version there, by @dhh in #18658, #18764 and #18647
- Make Glassy windows apply to every window, terminals and floating workspaces included, by @dhh in #18186
- Show Dropbox sync progress and transfer speed in its panel by @dhh in #18356
- Show the microphone level on the screen recording indicator by @jankeesvw in #18359
- Rename Tailscale connections from the panel, and label them by tailnet, by @dhh in #18615 and #18614
- Show the Wi-Fi password as spaced dots, with a toggle to reveal it, by @dhh in #19103
- Show the first update as the bar's update icon instead of a notification by @dhh in #19644
- Invite you to set up an agent and fingerprint as soon as you're online, instead of after the first update, by @dhh in #17628
- Use warm amber for the Gruvbox keyboard backlight by @fldc in #20031
- Label 5120x2160 ultrawide modes 5K2K by @JeppeBylov in #20026
- Install coding agents and CLI tools as packages instead of mise tools by @dhh in #19917
- Keep browsers and terminals responsive while a local model runs by @dhh in #20095
- Cut the bar's video memory use by about 155 MiB per 4K screen by @omarchybot in #20230
- Stop starting the herdr server at login by @dhh in #20314
- Ask for encrypted drive passwords in the shell's own password card by @dhh in #20099
- Show which agent a password prompt comes from, and why it's asking, by @jankeesvw, @dhh in #20103
- Cap large screen recordings at 4K so the GPU's H.264 encoder can handle them by @jorgemanrubia in #20105
- Turn off the built-in updaters in Firefox and Zen, since pacman updates them by @omarchybot in #20003
- Open the agents panel with Super + Ctrl + X by @dhh in #18444
  If you still had it bound to dictation from an older install, the update moves that over so the two don't fire together.
- Open your default agent with Super + Shift + Ctrl + A by @dhh in #19923
  Super + Shift + A still opens ChatGPT.
- Record the screen without audio with Super + Shift + Ctrl + Alt + C by @dhh in #19108
- Hold Alt in the System menu to turn Reboot into Reboot to BIOS by @dhh in #19003
- Change your login and disk passwords together under Update > Password by @dhh in #19770
- Move Reset Computer to Remove > Factory Reset, About to the System menu, and Git setup to Setup > Git by @dhh in #19417
  Direct Boot is gone.
- Pin Omarchy's own apps in the dock on new installs by @dhh in #18667
- Start the top row of ASUS and Apple-style keyboards on the media keys on new installs by @dhh in #17258
  Hold Fn for F1 to F12, or run `omarchy device keyboard toprow fnkeys` to make function keys the default. All keyboard settings now live under Setup > Keyboard.
- Make hotkeys follow your keyboard layout by @dhh in #19860
  Bindings on / and . work on layouts that need Shift for them, the keybindings menu names keys as they're printed, and holding Right Alt to dictate works on layouts that use it as AltGr.
- Cycle the workspace layout with the display key by @dhh in #17262
  On laptops like the Zenbook A16, it works like Super + L.
- Replace Evince with Papers as the document viewer by @dhh in #18200
  Papers doesn't open PostScript or DVI files.
- Remove the iA Writer fonts by @dhh in #19571
  Omawrite now uses IBM Plex Mono.
- Remove Moonlight from the default install by @dhh in #18397
  It's under Install > Gaming, and existing installs keep it.
- Remove automatic switching between agent subscription accounts by @dhh in #19743
- Improve the ASUS Zenbook A16's speakers, and turn on Panel Self Refresh and Wi-Fi power save by @dhh in #20283
- Add speaker tuning for the Dell XPS 16 on N1x and the Flower Sakura by @dhh in #20122
- Support the Dell XPS 16 N1x's haptic touchpad by @dhh in #20108
- Support the Anduril BlueChip's speakers and microphones by @dhh in #18002

## Fixes

- Stop boots from freezing after a correct disk password by @emirb in #20909
- Stop the installer flickering on Intel laptops by @emirb in #20901
- Persist Wayland clipboard selection when the source app closes by @dhh in #20762
- Remove the .NET 9 runtime that blocked `omarchy update` by @jasasonc in #20447
- Repair Git credentials left pointing at the retired `gh` shim by @omarchybot in #20362
- Reset partial shell palettes on reload and select clicked dropdown rows by @ryanrhughes in #20353
- Fix hybrid-GPU gaming `lib32` drivers, `nvidia-prime`, and Integrated-mode hints by @dhh in #20588
- Fix mouse interaction issues across shell panels, tooltips, sliders, context menus, and dropdowns by @dhh in #20558, #20562 and #20563
- Keep the agent usage refresh from stuttering games and cap parallel usage collectors by @itstxl and @eisen0419 in #19831 and #19026
- Hold `power-profiles-daemon` down while the `battery_aware` migration writes its state by @jasasonc in #20499
- Remove agent launchers left by the 4.6 upgrade for uninstalled agents by @jasasonc in #20432
- Use host page size when checking swapfile hibernation magic and refresh Qualcomm DTBs on `omarchy-boot-rebuild` by @shuruheel in #20686 and #20698
- Call a Snapdragon device a laptop only when it boots through UEFI by @TechLuddite in #17977
- Pick the right N1x UCM audio profile on the HP OmniBook X 14 by @kk1987 in #17664
- Recover user session D-Bus socket in notification helpers by @maralcbr in #20718
- Block only `hci*` rfkill switches when turning Bluetooth off by @dhh in #20378
- Ask for the password once when switching channel and route shell IPC cleanly afterwards by @omarchybot and @emirb in #20403 and #20703
- Open overlays on the focused monitor after monitor changes and share wallpaper cache with the lock screen by @emirb in #20543 and #20622
- Don't stall splash stop for 3s when `seatd` lingers after `simpledrm` unbind by @dhh in #20959
- Harden config refresh, lock files, launchers, and plugin loading against path and symlink tricks by @DegenApeDev, @dhh in #10413
- Fix desktop apps getting silently killed by giving PipeWire realtime priority through rtkit by @emirb in #16824
- Make updates sturdier: fetch the signing keys without public keyservers, restart a stale shell before migrations, and skip the config error banner when Hyprland itself is upgraded, by @emirb and @dhh in #18508, #17524 and #17553
- Fix a docked laptop suspending when its Thunderbolt displays reconnect by @dhh in #20325
- Fix the bar clock falling behind after the system clock or timezone changes by @stevederico, @emirb in #20255
- Fix workspaces left stranded when their monitor goes away by @omarchybot in #20185
- Fix SoundWire speakers dropping their HiFi profile by @dhh in #20153
- Fix MediaTek MT7925 Bluetooth not unloading cleanly at shutdown and reboot by @dhh in #19939
- Mute Hyprland's system bell so terminals stop chiming by @dhh and @alexissan in #17152 and #18047
- Turn off animations when Hyprland renders on the CPU by @scottjones in #17035
- Keep hibernation available while Bitwarden runs on encrypted installs by @birkskyum in #16212
- Show Wi-Fi signal bars that agree with each other by @emirb in #18091
- Refresh the weather and update status as soon as the network comes online by @dhh in #18083
- Fix the weather forecast being refused by Open-Meteo by @AnPod in #19133
- Bind the Quake console to the key above Tab on every layout by @AnPod in #17708
- Keep the lock screen dark after a media key wakes it by @raffsmagic in #18595
- Recover the login screen after sleep when no local session exists by @Sebo1411 in #19273
- Warn about low battery even when a weak charger is plugged in by @sanjyay in #11161
- Re-arm idle timers after changing them by @rookepoole in #9570
- Leave unplugged microphones out of the audio panel by @jasasonc in #18725
- Install Ghostscript so driverless printers print again by @jasasonc in #18472
- Snap a screenshot click on any monitor, not only the focused one, by @falkoro in #19030
- Keep the charging icon steady right after plugging in by @fidecastro in #19046
- Force the GL renderer for GTK4 apps on NVIDIA by @gladimdim in #9814
- Avoid GPU hangs on AMD Baffin cards during screen recording by @andrewrbrady in #10125
- Make Wine tray icons respond to double-click and right-click by @ryanrhughes in #18597
- Escape the commands tdlm queues in each tmux window by @ThePrimeagen in #18822
- Open no editor when eff's file picker is cancelled by @ThePrimeagen in #18821
- Print usage for omarchy-notification-send --help instead of sending a notification by @ThePrimeagen in #18819
- Pass the full command to every swarm pane by @ThePrimeagen in #18818
- Show keyboard and input method errors in the current language by @ThePrimeagen in #18815
- Print usage on -h/--help in omarchy-tailscale-send by @ThePrimeagen in #18806
- Quit the running ChatGPT app before removing it by @ThePrimeagen in #18799
- Exit 1 when a command that needs an argument is run without one by @ThePrimeagen in #18797
- Exit quietly when there is no clipboard history file to paste from by @ThePrimeagen in #18794
- Show usage and exit 1 when omarchy snapshot gets an unknown command by @ThePrimeagen in #18792
- Print the current background name on its own line by @ThePrimeagen in #18790

**Full Changelog**: https://github.com/omacom/omarchy/compare/v4.5.0...v4.6.0-rc2
