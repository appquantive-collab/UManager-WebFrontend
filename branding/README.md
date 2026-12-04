# VoiceMunshi branding

`VoiceMunshi Namaste Logo Badge.png` is the current supplied master, preserved
as received. The complete badge and its VoiceMunshi wordmark are kept. The
generator clips only stray pixels outside the circular edge, with transparent
corners and no extra square or border. The older supplied SVG remains for reference.

Run `npm run brand:generate` from `web` after replacing the master. This updates:

- Website logos, desktop favicon ICO, PNG/SVG favicons and social preview image.
- PWA install/maskable icons, Apple touch icon and iPhone/iPad launch screens.
- React Native bundled logos, Android launcher/round/adaptive icons and splash.
- iOS app-icon source images and the earlier Android web-wrapper's icon sources.

The Android adaptive version frames the portrait for the actual 72dp circular
viewport inside the 108dp layer, with a peach background extending to the edges.
Regular logo images have transparent circular corners. This avoids a square tile
or a second border inside the system mask. The notification icon remains
a white microphone because Android status icons require a monochrome silhouette.

The circular portrait is used for app/install icons and authentication; sign-in
logos have no background wrapper or square shadow. As requested, the compact web/native header and circular
Munshi navigation button use the original orange voice-wave badge, with no outer
border or white ring. Existing voice action icons and illustrations keep
their functional roles. A service-worker cache version and icon URL version
invalidate the previous web branding when the updated web build is deployed.

Android release builds and runtime validation use `../voicemunshi-app/scripts/`.
iOS assets are prepared here; an iOS binary still requires a Mac/Xcode build.

Pixel Launcher adds a colored prediction ring to suggested dock icons, independently
of APK artwork. If the icon's accessibility label says `Predicted app: VoiceMunshi`,
long-press it and choose **Pin Prediction** to make it a normal favorite. This was
verified on the emulator; it does not require an APK rebuild. See
[Google Pixel Help](https://support.google.com/pixelphone/answer/2781850?hl=en).
