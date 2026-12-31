# MahsaSaharkhiz.github.io

My website. GitHub turns these files into pages by itself, about a minute after every change.

## Add a post

1. Open the `_posts` folder and choose **Add file**, then **Create new file**.
2. Name it with the date and a short title: `2027-02-15-aag-in-new-york.md`
3. Start with this, then write below it:

```
---
title: AAG in New York
tags: [LiDAR, Conferences]
linkedin: https://www.linkedin.com/...
refs:
  - cite: "Saharkhiz, M., Karimi, S. (2027). Title. <i>Conference</i>, City."
    link: https://...
---
First paragraph.

<!--more-->

The rest, which shows after "Read the rest".
```

Every post needs a picture, a short text and a full reference. For a post that is not about a paper, the reference is the news story, app, event or data it talks about. `linkedin` is the link to the same post there. The home page, the archive and the topics update by themselves.

The home page shows the newest post first. Two lines can change that: `home_spot: 2` puts a post second, whatever its date (use it for one post at a time), and `community: true` moves it to Community work at the end of the page.

## Add a picture

Upload it to `assets/img`, then write this line in the post, with the real width and height:

```
{% include fig.html src="my-picture.jpg" w="1200" h="800" alt="What the picture shows" cap="Caption" %}
```

A picture that is 1000 pixels wide or more opens large on the same page when someone clicks it, with a Close button.

## Add a publication or a talk

Edit `_data/publications.yml`. Copy an entry, change it, and keep the spaces at the start of the lines. Add `method: rs` to a remote sensing entry or `method: abm` to an agent-based modeling entry: the method is then written in bold above it, and the entry shows when a visitor picks that method in the "By method" row.

## Update the timeline on the About page

Edit `_data/timeline.yml`. Newest first. Copy an entry, change it, and keep the spaces at the start of the line. A red line separates the places. `drawing` describes the picture below a place (`assets/scenes/city-....webp`); a place without it has no picture.

## Add a project to the drawing on the Research page

Edit `_data/net.yml`. Copy a project, put it at the top, and change it. `when` sets how far back the project sits: the oldest work is farthest from you, the newest is closest. `ties` holds the subjects it belongs to, each with a short reason; every tie becomes a line from the project to that subject, and the drawing places the project between its subjects by itself. `links` at the bottom joins two projects when one uses the data, the place or the method of the other, and says why. `pairs` says why two subjects belong together. `bold: true` marks the three subjects I study (housing, global change, urban policy) and `method: true` the two ways I study them (remote sensing, agent-based modeling); all five are drawn largest, and the two methods get a second rim. A project grows with the number of bold subjects it belongs to. No line is drawn without a reason, and pointing at a line shows it. On a phone the same subjects run down the screen as a list.

## Add a project to the Projects page

Edit `_data/projects.yml`. The page has four lists, in this order: professional projects, academic projects, competitions, and volunteer work. The map at the top is drawn from the same file, with jobs on the upper line and degrees on the lower line, so you only add a project once.

- An academic project goes under its degree in `academic`, newest first, with `course:` and, for a course at the University at Buffalo, `instructor:`. A thesis has `thesis:` instead of `course:`.
- A competition or a workshop goes in `competitions`, with `line: study` or `line: work` (the line of the map its star sits on) and `at:` (when it was, as a year with decimals: 2024.05 is January 2024).
- A professional project goes under its job in `professional`: the organization, then the role, then the project. A new job needs `from:` and `to:` (years with decimals) and a short `label:` for the map.
- Volunteer work goes in `volunteer`, the same way as a job (organization, role, project), newest first. It is listed on the page but not drawn on the map.
- Names in `_data/people.yml` (instructors, and Parviz Piran) become blue, underlined links wherever they appear in a project's text, its instructor line or a job's `unit:` line. A click opens their page in a window over the page, with a Close button and a link to open it in its own tab. In the instructor line a name goes to the UB profile; in the text it goes to the person's own website when there is one (Andrew Crooks's gisagents.org).
- A job can link a name inside its title: `role_link:` with `t:` (the words to link) and `to:` (the page). The Building and Environment Visualization Lab (BEVL) opens its UB page this way.
- `collab: true` marks work I joined as a collaborator. It is shown in gray, with the words "As a collaborator", in the list and on the map.
- Extras a project can carry: `figs` (pictures; a picture with `en:` gets an English line under each part of it, as under the five book covers), `embed` (a website shown as a picture that opens the live page in place, as for the Landscaper profile) and `chart` (a diagram kept in `_includes/`, as `roots-chart.html` with the numbers from the Roots pro forma, and `regen-steps.html`, the six steps into Darvi drawn as small pen pictures on the red thread: one row on wide screens, two rows on phones, with the details folded under "What each step involved").

`short:` is the name on the map; keep it to about 24 letters. `id:` is the project's address on the page (`/projects/#id`); keep it once something links to it, because the drawing at the top and other pages use these addresses. On the map the stations are evenly spaced, like a transit map: the years show the order, not the length of time.

## Names that open a person's page

The same window works on every page and post. `_data/people.yml` holds each person's UB profile (and their own website, if any). Where a name should open it, write `{% include who.html n="Lucie Laurian" %}` in place of the name. Lucie Laurian and Mohamed Aly Etman open this way on About, Research and in the posts. In `_data/timeline.yml`, a moment with `who: [Lucie Laurian]` turns that name in its line into the same link. Names inside references and picture descriptions stay plain.

## The puzzle of certificates on the About page

The names, dates and captions are in `_data/certificates.yml`, the first one first: the puzzle is laid from the bottom left up, so the newest lies on top. The pictures are `assets/img/certificate-....webp`. To change a picture, put the new one there under the same name and correct `w` and `h` (its size in pixels).

An entry with `card` has no picture yet: a drawn card stands in for it. When the picture of that certificate is there, save it under the same name, correct `w` and `h`, and delete `card`.

The puzzle is cut for nineteen pieces (`_includes/puzzle` and `assets/scenes/puzzle`). `_draw/puzzle.py` drew the nineteenth in the same pen. It works when the new piece starts a row in both layouts (three across on a computer, two on a phone); for the other places its left side still has to be written. The sketches `icon-N.svg` follow the order of the certificates: when one goes in between, the later ones move up by one number. In `assets/css/site.css`, each piece has a line `.puzzle li:nth-child(N)` for the moment when the pieces come together.

## The jobs at the top of the About page

The words under the drawing are in `_data/words.yml`, under `about`. `y` is the year in which the job began and `to` is the part of the timeline that opens with a click. The sign `|` breaks a word into two lines. The order is the order of the drawing.

## Put a change online

The website lives at https://mahsasaharkhiz.github.io, in the repository MahsaSaharkhiz/MahsaSaharkhiz.github.io. The branch `source` holds these files. The branch `main` holds the finished pages that GitHub shows: build them with `jekyll build` (Jekyll 4.3, no plugins), copy the result into `main` with an empty `.nojekyll` file beside it, and push. GitHub puts it online a minute or two later (Settings, Pages: Deploy from a branch, `main`, root).

## The advisors' room

The Advisors page holds only a door: a username and a password. Behind it works a small program in my own Google account (the Apps Script project **Advisors room for mahsasah.github.io** in mhs.saharkhizofficial@gmail.com; its address is `room_api` in `_config.yml`). It checks the password, opens the one Drive folder that belongs to that person, and keeps the comments in a private spreadsheet. Nobody needs a Google account, and no draft, title or password is ever in this repository.

The drafts are in Google Drive, in the folder **Website: drafts for my advisors**, with one folder for each person.

- To give someone something to read: put a Word or PDF file in their folder. It shows up in their room right away. Folders inside their folder become headings ("1-EV paper" reads "EV paper"; the number only sets the order). Only one level of folders is read.
- To show what changed since the last version: put in a Word file with tracked changes (Word: Review, Track Changes, or Review, Compare). The room shows new words in blue and removed words crossed out, with a button to hide the marks; the download keeps them as tracked changes. Without tracked changes in the file, a new version only gets the label "New since your last visit".
- To say what you want to hear: sign in as `mahsa`, choose the person, and open **Write what you would like to hear**.
- To answer a comment: sign in, open the draft, and choose **Answer**. An email arrives for every new comment.
- Advisors can change the words of a Word draft or a Google Doc: **Edit the text**, then type (on a phone, tap a paragraph). Words they take out are crossed out, words they add are underlined, and it saves by itself. Your own file is never touched: each change is a row in the sheet **Edits**, which the room makes the first time. When they press **Done** or leave, one email lists what is new. A PDF can only be commented on.
- To use their changes: open the draft and press **Download**. The Word file has every open change as a tracked change under their name, to accept or reject in Word. Then press **Settled** on a change, or **Settle all**. When you put a new version of the draft in the folder, the changes you took over are marked as being in the draft, and the others find their place again.
- Pictures, equations, tabs and note numbers are protected: they cannot be deleted in the room.
- To replace a password: sign in, choose the person, and open **Make a new password for this room**. The password you send works once: at the first sign-in the person chooses their own.
- The room keeps no record of visits. You see each comment, change, download and print with its date.
- To open fast, the room keeps a reading copy of each draft in the folder **Room: reading copies (made by the room, safe to delete)**, next to the spreadsheet. It makes one in the background the first time someone sees a draft in the list, and a new one when the draft changes. Everything in that folder can be deleted; the room makes it again. After adding many drafts at once, you can run **makeReadingCopiesNow** in the Apps Script project to make them all right away.
- A Google Doc travels to the room as a Word file. The program downloads it from docs.google.com, which is why Google asks for the permission "Connect to an external service". If Google cannot turn a very large one into Word, it comes as a PDF.
- The room keeps the spreadsheet's rows for five minutes, so a change you type into the sheet by hand (a watermark, a stage) can take up to five minutes to show. A new person can sign in at once.
- In a browser where someone chose to stay signed in, a draft they opened is kept in that browser and opens at once next time; signing out empties it.
- Each person's personal link (in your private passwords file) opens their room once and asks them to choose their own password. A new password you make in the room comes with its own personal link.
- People can stay signed in on their own computer or phone for 30 days. Signing out, or a new password, ends it.
- To send someone straight to one draft: open their room, press **Copy a link to this draft** and paste it into your email.
- To add a person: make a folder for them, and add a row to the sheet **People** in the spreadsheet **Advisors room: people, notes and comments**: in `user` their first name in small letters (for example mohamed), then their name as the room greets them, the word advisor, the folder's id from its address, and in `login` their first and last name (for example Mohamed Aly Etman). Then make a password for them in the room.
- People sign in with their first and last name (the `login` column). Capital letters and extra spaces do not matter, and the short name in `user` still works too.
- To take a person out: delete their row in the same sheet.
- **The watermark.** On the screen every draft is clean. The room puts the watermark into every copy that leaves it: a Word file or a Google Doc gets it in the header of every section (Word's own kind of watermark), a PDF gets it across every page, and a page printed straight from the room gets it on paper only. There is nothing to add to the files by hand; a Word file that already carries the same words does not get them twice. The words are `room_mark` in `_config.yml`; the ones before the first comma are drawn large. For other words on one draft, write them in the column `mark` of its row in the sheet **Papers**. The code is in `assets/js/room-mark.js`, with pdf-lib for PDFs. An old `.doc` file cannot carry it, so advisors cannot download one: my view says so under the draft.
- **My own copy.** In my view, **Download my copy** is the file without the watermark (with the changes in the text as tracked changes), and **Download as Andrew gets it** is the copy with it.
- **Downloads and prints.** When an advisor downloads a draft, or opens the print window on it in the room, the room writes one row in the sheet **Downloads** (it makes the sheet the first time; the column `how` says download or print) and sends one email to my buffalo.edu address. My view shows it under the draft. The same thing again within five minutes counts once. A browser only tells that the print window opened, not whether it was printed, and nothing is known about a copy printed from Word. The note at the top of every room tells the advisors about these emails; keep it there as long as downloads and prints are recorded.
- A person's name can start with Professor or Dr.: the room then greets them as Professor and their last name, not by first name.

The address of the program is `room_api` in `_config.yml`. While it is empty, the page says that the room opens soon.

Never upload a draft, or write its title, in this repository. Everything here is public.

## The model on the map of Buffalo

Owners and renters by census tract are in `assets/data/buffalo.json`, from the American Community Survey, 2020 to 2024, table B25036. One house is 100 households. The rules in `assets/js/buffalo.js` are invented. The Stella model below it is a picture that turns into the live model from isee Exchange when someone clicks it; the electric-car post has the same one (`{% include stella.html cap="Caption" %}`). Set `stella_live: false` in `_config.yml` to let the picture lead to the Stella page instead.

The same trick opens the recap video and the UB news pages in their own place: `{% include embed.html go="Read it here" src="address to show" title="What it is" img="picture.webp" w="1084" h="906" alt="What the picture shows" cap="Caption" %}`. Add `class="page-in" read=true` for a news page, `class="film portrait"` for an upright video. Two news pages side by side go inside `<div class="news">`, two posters inside `<div class="posters">`. Set `embeds_live: false` in `_config.yml` to turn them into plain links.

## The live Figma prototype

The App design page shows the DwellFair file live from Figma, so a change in Figma shows up here by itself. It works while the file is shared as **Anyone, can view**. If the file ever becomes private, change `figma_live: true` to `false` in `_config.yml`, and the page falls back to the clickable copy.

The three tasks under "Try it" come first: each one walks a visitor through the clickable copy, with a red ring on the next thing to click. A link ending in `/app-design/#try` opens the page right at "Try it" (handy in an email). On a phone the tasks sit above the phone. The picture of the Figma file under "How I got there" (`dwellfair-flow-figma.webp`) is pieced together from close-up views of the file, so it stays sharp when opened large.

Keep the property record covered. The file's versions from May 2025 still hold the real house. They are locked on the free Figma plan, but a paid plan would open them to everyone with the link. Before upgrading, copy the screens into a new file and share that one instead.

## Replace the CV

Upload the new PDF as `assets/Mahsa-Saharkhiz-CV.pdf`. The month is written in `_includes/sidebar.html` and `contact.html`.

## The drawings

Every page has its own pen drawing at the top, with the red string under it and a few handwritten words on the string.

- The pictures are in `assets/scenes`: one for small screens (`about-1600.webp`) and one for big screens (`about-3200.webp`) for each tab. The city pictures of the timeline are there too.
- The words on the string, where they hang, what they link to, and the description for screen readers are in `_data/words.yml`.
- The small sketches beside projects are in `assets/sketches`. To use one in a page: `{% include sketch.html src="trees" alt="What the sketch shows" %}`.

The style is the same everywhere: pen on paper, no straight lines, no color except the red string, and true scale for people, doors, cars and houses. What changes is the subject, so each drawing shows what its own page is about. The person in solid black is me.

The red string always runs from left to right: from the first to the newest, or from the first step to the last. Small arrows show the direction. The strings are drawn files (`_includes/cord-about.svg` and so on), so a word that moves to a new place needs a new drawing of its string.

The home page has its own banner (`assets/scenes/home-1920.webp` and `home-3840.webp`). The string, the keywords and the small diagrams under it are in `_includes/home-banner.html`: the years and titles are plain text there (the line in parentheses under two of the titles, "(remote sensing)" and "(agent-based modeling)", is `<span class="how">`), and `--at` is the moment the string reaches each one, from 0 to 1. The light red shadows behind the five parts of the drawing are `assets/scenes/part-1.webp` to `part-5.webp`; each one passes when the string reaches its stage, and comes back when somebody points at that part or at the stage under it. `--T:9s` in `site.css` and `T = 9000` in `home.js` are the length of the run and must match. While the page scrolls, the drawing and its string stay at the top and the right column stays at the side. `assets/js/home.js` does this: `.42` is the largest part of the window that the banner may take on a computer, and `.25` on a phone.

## Where things are from

The handwriting is Kalam and the typeface is Overpass (both SIL Open Font License). The globe on the home page is from Natural Earth, and the census tracts are from the U.S. Census Bureau. The laser scan on the Research page is McMaster Street, Owego, New York, from USGS 3DEP data. The North Tonawanda map uses the public data of the [BEVL heat sandbox](https://github.com/bevl-lab/nt-heat-sandbox).
