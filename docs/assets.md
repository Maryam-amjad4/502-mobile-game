# 502 Mobile Game — Asset and Visual Content Plan

**Status:** Asset specification; this document does not claim that artwork or animations have already been produced.  
**Design source:** [`ui-ux.md`](ui-ux.md). Gameplay behavior remains in [`reference-rules.md`](reference-rules.md).  
**Goal:** A distinctive, readable mobile card game with a small, inspectable set of assets that the team can explain and lawfully ship.

## 1. Default production approach

Draw the **52 card faces as reusable React Native components**, using rank/suit text, simple shapes, and theme tokens. Do not export 52 separate card pictures. Give the bot and draw pile a single original card-back motif, also rendered as components if practical. This keeps cards sharp on different screen sizes and lets the game expose rank, suit, and action to accessibility services.

Reserve static files for the app icon, splash mark if needed, and any original decorative illustration. An optional celebration animation is the only asset that might require a third-party animation file. The core match must still work with that file absent. No downloaded visual is needed to ship a complete first version.

The reference website is evidence for **rules**, not an art library. Do not screenshot, trace, extract, hotlink, or closely imitate its card designs, logo, layout, background, animations, or other branded elements. Standard rank and suit notation is enough to identify the same game mechanics without copying its presentation.

## 2. Asset inventory

| Item | Planned form | Required? | Purpose and acceptance check |
| --- | --- | --- | --- |
| Card face | `Card.tsx` with rank, suit glyph, border and neutral card background | **Yes** | Every rank A, 2–10, J, Q, K and four suits is readable. Special cards gain a small text cue such as `Wild`, `Skip`, or `+2` when helpful, without altering their rank/suit. |
| Card back | Original shape/pattern in component; optional single local SVG/PNG | **Yes** | Same neutral back for bot hand and draw pile; no hidden rank leaks. Recognizable at small size. |
| Suit symbols | Text glyphs `♣ ♦ ♥ ♠`, with accessible suit names | **Yes** | Render consistently on Android/iOS. Heart/diamond are `redSuit`; club/spade are dark on light cards. In suit picker, icon accompanies written name. |
| Table treatment | Solid colors, rounded panels, subtle borders from `ui-ux.md` tokens | **Yes** | No busy photo or texture behind the top card, action, or hand. |
| Home mark | Original `502` typography plus one or two abstract cards | **Yes** | Distinctive Home identity without a copied reference logo. Can be built from text/views. |
| App icon | Original high-resolution source exported to current Expo icon requirements | **Yes for build** | Legible silhouette at small launcher size; no tiny rule text; verify on both platforms. |
| Splash mark | Same original mark, only if needed beyond Expo's simple configured splash | **Optional** | Fast, quiet launch; not a fake loading step. Verify in a build because Expo Go/dev client can differ. |
| Empty-history illustration | Small original card-stack motif, or text only | **Optional** | Clarifies there are no saved games without implying cloud save succeeded. |
| Celebration animation | Short original motion or carefully licensed Lottie/Rive asset | **Optional** | Restrained result feedback; reduced-motion and static fallback mandatory. |
| Custom font | Bundled open-licensed family only if it materially improves hierarchy | **Optional** | Card ranks and action labels must remain readable with system-font fallback. |
| Sound/haptic assets | None in first implementation | **No** | Gameplay meaning is conveyed by text and visual state. |

## 3. Card component specification

- Each card has a consistent aspect ratio, large top-left rank/suit, and a prominent central suit glyph. A mirrored corner is optional if it does not make a small hand card crowded. Use normal playing-card rank labels (`A`, `2` … `10`, `J`, `Q`, `K`); never substitute unfamiliar fantasy symbols.
- The card face uses `#F7F4EC`, dark rank text, and `#B52E42` for hearts/diamonds. A legal card may have a small teal outline or dot; an illegal card remains readable rather than being faded to low contrast. Use text for special effect explanations near the action strip, not a tiny icon-only legend.
- The same component renders a large discard and a smaller hand card by size variants. Its semantic data comes from the engine card ID, not from an image filename or a visually inferred suit.
- Render bot cards face down. The bot zone may show one representative stack plus an exact count rather than fanning 25 card backs; do not create dozens of overlapping accessibility targets for hidden cards.
- Human hand cards in a long hand use a horizontal scroll strip with **separate touch targets**. A visual card may be narrower than a large discard, but the tappable area and rank/suit visibility must remain adequate. Test seven and at least 20 cards on both platforms.
- Confirm glyph coverage in the actual chosen font and on both devices. If a suit glyph renders as tofu, emoji, multicolor art, or inconsistent weight, bundle an appropriate licensed font or use a simple original SVG path with a text label. Do not rely on platform emoji for the only critical suit identification.

## 4. Theme and state artwork

The theme tokens in `ui-ux.md` are the source of truth: navy `#10172B`, surface `#1D2841`, warm card `#F7F4EC`, teal `#49E1D0`, coral `#FF705E`, gold `#FFD166`. Decorative assets must respect this palette and leave enough contrast around text. Use a plain surface under scores and messages; avoid transparency that changes text contrast unpredictably.

Required visual states for card and action components:

| State | Treatment | Meaning remains available through |
| --- | --- | --- |
| Playable card | Thin teal border/dot, normal rank/suit | Screen reader label and valid engine action. |
| Unplayable card | Normal readable face, no playable marker | Brief explanation on tap or accessible disabled state. |
| Pressed/selected | Lift/scale or border plus stable focus | Accessible selected/pressed state; no move until action is committed. |
| Bot's turn | Action controls inactive; bot zone named | `Bot's turn` status. |
| Penalty | Coral strip and explicit amount | `Draw N`, `Draw 5`, or `Accept skip · 0 cards`. |
| Result | Gold or teal highlight, based on actual match outcome | Persistent headline, scores, and next action. |

Do not use the same trophy/celebration for a 7♥ **round** win and a **match** win when elimination makes them diverge. The result illustration is subordinate to the computed winner text and scores.

## 5. File formats, packaging, and performance

Keep component-drawn art in source files and static images under `assets/` with descriptive lowercase names such as `app-icon.png`, `splash-mark.png`, or `card-back.png`. Use a source master for raster exports; do not repeatedly upscale a small image. Expo supports local static assets and its app config declares icon/splash paths. Check the exact current SDK configuration at implementation time and verify the result in real Android and iOS builds. A splash preview in Expo Go alone is not build verification.

Use SVG only when it helps a simple reusable symbol or original mark; `react-native-svg` is available through Expo's compatible install path. Otherwise ordinary `View`/`Text` avoids an extra dependency. Bundle frequently used assets locally rather than fetching them from a remote URL during play. Cards and essential controls must render offline. Do not make gameplay depend on a third-party CDN or animation playback.

If choosing a custom font, use a licensed local font and Expo's documented `expo-font` route. The config plugin is recommended for Android/iOS bundled fonts; runtime loading is also supported. Have a system-font fallback during startup and verify suit symbols and number widths on both platforms. A network-loaded font adds an unnecessary failure path.

Export visual sources with enough margin for platform icon masks; avoid putting the `502` digits against the very edge. The Android adaptive icon may need a foreground asset and background color; iOS applies its own icon mask. Follow the chosen Expo SDK's app config and check actual launcher appearance, not only the source image.

## 6. Animation source and license decision

The instructor did not mandate an animation website. The chosen runtime is **React Native Reanimated** with `react-native-worklets`. Build card travel, penalty feedback, suit changes, and short result accents from original components. No downloaded motion asset or animation site is required. Document both packages in the final `package.json`/README and check the selected Expo SDK's compatible versions.

For any downloaded animation, verify the **individual item's** download rights and license at the time of download. A free LottieFiles animation may carry the Lottie Simple License; premium, marketplace, AI-generated, or externally sourced items can have different terms. Keep the item URL, creator, license URL, download date, and any required license text. Avoid redistributing an asset until its applicable terms are understood. A self-created component animation avoids third-party art licensing but still needs platform and reduced-motion checks.

Even with a chosen package, motion remains presentational: a played card, draw, pending effect, and result can animate **after** the engine commits. Use a static end state under reduced motion or failure. The next turn and scores cannot depend on animation completion.

## 7. Asset provenance manifest

Create `ASSET-CREDITS.md` in the implemented repository **only when there are actual external assets**, with one row per asset. Keep the source URL and license text or link in the repository as required by that license; a credit line alone may be insufficient. Original assets can be listed as “Created for this project” with author/team and date. Do not claim an asset is original if it was traced or generated from a copyrighted reference visual.

| Final file or component | Creator | Source URL | License/terms | Changes made | In-app use |
| --- | --- | --- | --- | --- | --- |
| `Card.tsx` (planned) | Project team | Original | Project-created | Renders 52 faces from data | Hand and discard |
| `app-icon.png` (planned) | **Fill after creation** | **Fill after creation** | **Fill after creation** | **Fill after creation** | Launcher |
| Optional external animation asset | **Fill only if actually added** | **Fill if added** | **Fill if added** | **Fill if added** | **Fill if added** |

This table is a **template**, not proof that those files or rights currently exist. Remove unused rows when implementation is complete. If using a Google Font, record its exact family and license file; Google Fonts says its catalog fonts are open licensed, but record the specific font's terms in the repository. Do not copy this document into a credits file and leave placeholders in the final submission.

## 8. Deliverable and review checklist

1. Cards remain recognizable without an asset network connection; bot hand faces are never exposed.
2. All 52 rank/suit combinations display correctly; special effects have readable labels and never depend on color or animation alone.
3. The icon and splash treatment are original and coherent with the table, with Android and iOS launcher/build previews checked.
4. On small phones and with 20+ cards, touch targets and suit/rank labels are usable; no tiny overlapping hitbox prevents selecting the intended card.
5. Large text, screen readers, and reduced motion retain the same information and playable controls.
6. Every external font, image, icon, or animation has documented provenance and valid usage rights; unused template images and libraries are removed.
7. Screenshots and gameplay recording come from the implemented app; design sketches or mockups are labeled as such.
8. Each retained asset and dependency has a one-sentence purpose that the team can explain in the viva.

## Research basis

- [Expo: Assets](https://docs.expo.dev/develop/user-interface/assets/), [font integration](https://docs.expo.dev/develop/user-interface/fonts/), and [splash/app icon](https://docs.expo.dev/develop/user-interface/splash-screen-and-app-icon/) for local packaging and build behavior.
- [Expo: `react-native-svg`](https://docs.expo.dev/versions/latest/sdk/svg/) for the optional vector path.
- [Apple: App icons](https://developer.apple.com/design/human-interface-guidelines/app-icons/) for readable masked icons.
- [LottieFiles: Animation licensing](https://help.lottiefiles.com/animation-licensing-basics-) and [Lottie Simple License](https://lottiefiles.com/page/license) for the conditional asset route.
- [Google Fonts](https://developers.google.com/fonts/) for optional open-licensed font sourcing.

Final platform behavior and license compliance depend on the **actual** assets and packages chosen during implementation; this plan cannot certify assets that do not yet exist.

## Implemented inventory — 22 November 2026

| Actual source | Provenance | Use / verification |
| --- | --- | --- |
| [Shared card component](../src/components/ui.tsx) | Original rank/suit and geometric card-back composition created for this project; system fonts, no bundled external font/art | Human hand, physical discard, concealed bot/draw motif; native glyph/device checks pending. |
| [Launcher source](../scripts/create-icon.ps1) and [PNG](../assets/icon.png) | Original geometric cards, diamond and hand-defined digit grid; generated with Windows System.Drawing | 1024px launcher icon; source image visually inspected, native masks/build preview pending. |
| [Reanimated presentation](../src/components/ui.tsx) | Original transform/opacity code; no downloaded animation file | Committed-card travel/settle, status transition and result entrance; reduced-motion path; native visual verification pending. |

No external visual/font/animation asset is included, so no third-party asset credits file is needed. Package licenses remain with installed packages. This inventory does not replace Android/iOS rendering checks.
