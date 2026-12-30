# Weekblocks

Standalone static export of the original Weekblocks calendar, nutrition tracker, workout routines, expenses tracker and reminders. No build step. Optional nutrition-label scanning loads a browser OCR engine from the internet on demand.

## Deploy on GitHub Pages

1. Create a GitHub repository (e.g. `weekblocks`).
2. Extract this ZIP and upload all its contents to the repository root, not the ZIP itself. Ensure `index.html` is at the root.
3. In repository Settings > Pages, select Deploy from a branch, select main and / (root), then Save.
4. Once published, open the Pages URL shown in Settings > Pages.

For free GitHub Pages hosting a public repository is generally required; the source and page may be public. The starter calendar includes example labels referring to Vanarin and Alloy and example calendar times. These can be edited in app.js if you prefer not to publish them. The site has no authentication or cloud sync.

## Move your existing data

Before changing URLs, export the calendar JSON (not just ICS), fitness JSON, workout JSON and (if you used the Expenses tab) expenses JSON, and reminders JSON (if used) from your current Weekblocks site. Open the new site in your browser and import each JSON in the corresponding section. Keep those backups private; never upload them to your repository. The import operation replaces the corresponding section's existing data.

The app saves data in browser localStorage, scoped to the website origin and browser profile. It does not automatically synchronise across devices. The app code contains no existing browser-saved logs or personal goals. Your original site remains unchanged.

For convenient iPhone access, open the published site in Safari, use Share, then Add to Home Screen.

## Expenses

Use the month selector to view income, variable spending and fixed expenses. Fixed costs count toward total expenses and net balance for the selected month only. Copy the previous month’s fixed list if the costs repeat; edits do not change other months. Amounts are in euros. This is a manual tracker, not a connection to a bank. Export a private JSON backup from the Expenses tab.

## Updating an existing GitHub Pages installation

Replace the application files in the same repository with these files, retaining the same URL. Existing browser data uses unchanged storage keys for the planner, nutrition and workouts; make backups before updating.

## Reminders

Three manual checklists: Daily tasks, Monthly tasks and General reminders. Add items quickly, check them off, edit or move them between lists, and clear completed tasks. Lists persist until you change them; they do not automatically reset daily or monthly and do not send push notifications. The Reminders tab has its own JSON export and import for private backups.

## Nutrition: scan labels and reuse favourites

In Fitness > Log food, tap Take photo or Upload to read a nutrition label. Tesseract.js 5.1.1 and its worker/language files are loaded over the internet on first use; label recognition runs in the browser rather than sending the image to a nutrition API. English and Italian are supported. OCR can misread numbers and columns: compare every result to the original label, choose the correct column and whether the label is per 100 g/ml or per serving, then enter the amount consumed and use the verified values. Leave calories blank only if you want the existing macro-based estimate. Manual entry remains available if OCR does not load. The camera and live OCR pipeline were not tested on an actual iPhone; text parsing, scaling and saved-meal behaviour were tested.

Check Save this food for later while logging a food, or use Save meal beside a logged meal group to save all its entries as one reusable favourite. Saved foods & meals lets you add copies to the selected date and meal category. Existing nutrition backups remain compatible; new exports include favourites.

## Timezone

Click the timezone button next to Weekly calendar and choose your region or your device timezone. Existing blocks keep the same local clock times, making this a travel-friendly routine planner rather than an absolute-time appointment converter. The date highlight and This week use the selected zone; ICS exports convert those local times to UTC with date-specific timezone offsets. The selection is stored with planner backups.

## Body composition

Fitness includes body composition measurements. Upload a PDF or edit manually, review the scan date and each detected measurement, and save to replace the current scan. PDF.js (loaded on demand) reads selectable text; for image-only or difficult PDFs, the existing OCR engine may scan the first two pages. Recognition requires an internet connection to load the libraries, but processing happens in the browser. Actual PDF and mobile-camera processing have not been tested end-to-end. Scan results are browser-local, and no personal measurements are included in this GitHub export. Import your separate private scan JSON using Fitness > Body composition > Import scan data. Never commit your private scan JSON or PDF to a public repository.

## Reminder workflow

Every reminder now has a phase: Starting task (green), Under review (orange), or Complete (blue). Select the phase on any task, or tick its checkbox to complete it quickly. Clear completed immediately removes only completed tasks from the corresponding list. Undo clear restores the removed items during the current page session. Existing checkbox-only reminders and JSON exports migrate automatically; completed tasks remain complete. All task changes are saved in the same existing localStorage key.

## Storage and caching

Weekblocks continues to store personal data in browser localStorage. This is separate from the browser’s website-asset cache. Versioned offline caching is available in this release; cross-device synchronisation is not included. Keep private JSON backups and never commit personal records to GitHub.

## Offline mode and installable app

1. Upload all extracted files (including sw.js, manifest.webmanifest and icons) into your GitHub Pages repository root. Enable HTTPS.
2. Open the published site online, then tap App & backup and wait for Offline ready.
3. On iPhone open the site in Safari, tap Share > Add to Home Screen; enable Open as Web App if offered. Open the installed app online once and wait for Offline ready in that environment, before switching to airplane mode.
4. Desktop browsers can use the website normally or install it if the browser provides an Install option.

Manual calendar, fitness, workouts, expenses and reminders work offline after the app shell downloads. OCR/photo/PDF recognition may require an internet connection to load external libraries. Cached files are versioned, and new versions are checked online; use App & backup > Check for updates and Update & reload when available. If editing application files yourself, bump VERSION in sw.js to ensure an updated offline snapshot.

Use App & backup > Export everything for a full JSON backup of all six data sections. Import using Choose backup, review, then Restore & reload. Browser and installed app storage can be separate and do not synchronise automatically. Export from the original environment and import into the new one if needed. Browser storage can be cleared or evicted, so save backups privately. The public-safe ZIP includes no personal body-scan values or existing activity/financial logs.

Verification: local Chrome preview successfully reloaded after the server stopped; a reminder was added offline and survived another reload. Full-backup validation and restore/rollback were tested. Actual iPhone installation and offline behavior on your specific hosting environment still need a device check.
