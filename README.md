# Firing Angle · Interactive power electronics

Live site: https://firing-angle.vercel.app

Interactive lessons on power electronics for B.Tech EEE students preparing for written university exams.
The full converter has nine bookmarkable activities. The sidebar switches views without discarding simulator or quiz state.

- fundamentals dialogs, written answers, printable revision and a ten-question concept quiz

- an animated circuit that shows which thyristors conduct and where the current flows
- live waveforms (v<sub>s</sub>, v<sub>o</sub>, i<sub>o</sub>, i<sub>s</sub>, v<sub>T</sub>) in step with the circuit
- derivations with every step named, and worked numericals that open in the simulator
- previous-year exam questions with their official keys
- a practice test that matches wrong answers to common slips and builds a study plan

Designed by Dr M V Srikanth, EEE, VWU.

## Structure

```
index.html                                   home and resume link
courses.html                                 course library
assets/lesson.css, assets/lesson.js           lesson views, dialogs, progress and concept quiz
404.html                                     not-found page
assets/site.css                              styles for the home and site pages
assets/hero.js                               animated waveform on the home page
assets/favicon.svg, assets/og.png            icon and link-preview image
lessons/<lesson-slug>/index.html             lesson content, simulator and practice
vercel.json                                  clean URLs and headers for Vercel
```

It is a static site with no build step. Lessons load KaTeX and the Figtree font from public CDNs.

## Adding a lesson

1. Create `lessons/<lesson-slug>/index.html`. Copy the site bar and footer links from `lessons/single-phase-full-converter/index.html`.
2. In `courses.html`, move the new lesson out of the upcoming list and add a link to `/lessons/<lesson-slug>` in the corresponding unit. Update the available count, total and unit summary as needed.
3. Commit and push. Vercel redeploys the site automatically.

## Run locally

```
npx vercel dev
```

Open the URL shown by Vercel. Clean URLs map /courses to courses.html. The lesson uses #sim, #ideas, #derive, #examples, #written, #revision, #check, #test and #glossary. Progress is stored locally per browser.
