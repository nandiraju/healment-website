# How to update the app screenshots

The home page gallery shows the real iOS screens stored in `assets/screenshots/ios/`.

## Files

| File | Used for |
| :--- | :--- |
| `01_today_midnight.webp` ... `12_settings_themes.webp` | Full size (600 px wide). Used by the gallery and the full-screen viewer |
| `01_today_midnight-450.webp` ... `11_wellness_quiz-450.webp` | Smaller copy (450 px wide) that phones and tablets with standard screens download instead |

The list shown in the full-screen viewer is `ALL_IOS_SHOTS` in `app.js`. The gallery tiles are in the
`arcRing` block of `index.html`.

## Replacing a screenshot

1. Export the new screen as WebP, 600 px wide, and save it over the file with the same name.
2. Make the 450 px wide copy with the same name plus `-450` (for example `04_breathe_stillness-450.webp`).
3. Keep the same height-to-width ratio as the existing files so the phone frame in the gallery still fits.

## Adding a new screenshot

1. Add both files (600 px and 450 px).
2. Add a `portal` block in `index.html` (copy an existing one and change the angle, title and file name).
3. Add the 600 px file to `ALL_IOS_SHOTS` in `app.js`.
