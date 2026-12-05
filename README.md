# VetPrep · Autumn Edition

This release expands the Version 3 archive and preserves the original numeric IDs 0–238. The first 50 Version 3 questions match the live repository's original sequence. Existing results stored under the `vetprep` key are read on the same origin and are available in the new interface. Earlier math and a duplicate concept remain accessible in the Version 3 archive, outside the new flashcard target.

## Package contents

- 600 flashcards, including 500 VTNE and 100 Wisconsin certification cards.
- Three individually fixed 170-question exam forms. Forms have disjoint item IDs and stems. The flashcards intentionally reuse study concepts and prompts from the VTNE bank. The forms are independent of one another.
- Each exam form has the same distribution across AAVSB's 10 domains. The study weights scale the official scored-item allocation from 150 to 170 using whole items. A raw practice score has no official-score conversion.
- 50 medical math exercises with worked calculations, 30 case discussions, 15 quick-reference sheets and five interactive anatomy diagrams.
- A 145-page US Letter study textbook with a linked contents page and PDF bookmarks.
- A spaced-repetition queue, missed-item review, local progress, timed and untimed practice, and JSON export and merge restore.

## Preview privately

Extract all files into one folder. Open a terminal in its parent folder and serve it with `python -m http.server 8000`. For a folder named `vetprep`, open `http://localhost:8000/vetprep/`. Service workers require a secure origin, including localhost. First open the app online and wait for “Offline study ready” before testing offline. The PDF is also available from the extracted files directly.

## GitHub Pages, after approval

Use the existing GitHub Pages publishing folder and copy the extracted files into it at the same level as the current `index.html`. Change no base path. All runtime references are relative, so the existing project path `/vetprep/` is supported. Existing users should revisit the same Pages address on the same browser profile to migrate local results. If the earlier cached app appears during the update, let the page finish loading and then reload once. Avoid clearing site data, which also clears local study progress. Use the backup screen to move progress between browser profiles, devices or origins.

## Content and verification

The app links to AAVSB, Wisconsin DATCP and the Wisconsin Legislature, Merck Veterinary Manual, RECOVER, veterinary universities and other specialty sources. See the in-app Sources section and the textbook bibliography. The project is an independent study aid. There is no independent veterinary, legal or psychometric review of every item. Some fixed distractors draw on related concepts in the same domain.

Browser checks covered desktop Chromium, Chromium with a Pixel 7 profile and WebKit with an iPhone 13 profile. Tests covered flashcard scheduling, missed review, all three exam entry points, timing and expiry, save/resume, marking questions, backup import/export, specialty activities, local legacy progress migration and cached study/PDF access. The WebKit cache check interrupted the local server. Physical phones and home-screen installation behavior were not tested.
