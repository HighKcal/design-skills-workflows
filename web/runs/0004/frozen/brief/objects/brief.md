# Saturday paper cuts

I run a paper-cutting class at a neighborhood print studio. We’re making a folded lesson sheet about the shapes you can see through a piece of metal. Our tutor marks up paper proofs of Japanese sword guards, or tsuba. The volunteer who prepares the sheet gets a few handwritten clues about each detail to trace. Four of the six photos have the same catalogue title.

Could you build a small English web tool for that volunteer? They work on a phone in the studio or a laptop at home. They need to examine all six photographs closely enough to tell a tiny opening from a bright mark on the metal. The tutor’s choices change each week.

Each sheet needs one photo for the **Warm-up** and a different one for the **Study**. The volunteer chooses both and writes a short tracing note for each, in their own words. They might spot a mistake halfway through. Changing one choice should leave the other exercise intact, and a new photo must never inherit the old photo’s note.

Our illustrator already has the same JPEGs. The volunteer is finished when they can download a plain text file with both exercises in teaching order. For each one, include its name, the museum’s object number, the exact JPEG filename and the volunteer’s note. Please credit the image source and CC0 once in the file. Only a complete pair with two nonblank notes is ready to download. If the volunteer revises it, the next file should reflect the changes.

The six photos, the catalogue details in `assets/data.js` and the credits in `assets/CREDITS.md` are supplied. Please keep this a single static site for our independent class. All work stays on the device, and we only need the draft during the current visit.
