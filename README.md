<p align="center">
  <img src="assets/banner.svg" alt="PTP Noir" width="100%">
</p>

<p align="center">
  <b>Lights down, brass up.</b><br>
  A dark, quiet theme for PassThePopcorn, and a companion userscript that finishes the job.
</p>

<p align="center">
  <a href="#install">Install</a> ·
  <a href="#the-theme">The Theme</a> ·
  <a href="#the-suite">The Suite</a> ·
  <a href="#customize-noir">Customize Noir</a> ·
  <a href="#credits">Credits</a>
</p>

---

## What's Inside

| File | What It Is |
| --- | --- |
| `PTP Noir Theme.css` | The stylesheet. Near-black panels, silver text, one brass accent, Inter throughout. Works on its own. |
| `PTP Noir Suite.user.js` | The Tampermonkey userscript. Rebuilds search, enriches the torrent list and brings IMDb onto movie pages. Made for the theme. |

Use the theme alone if you only want the look. Add the suite for everything else.

## Install

**The Theme**

1. Open your PTP settings and switch the stylesheet to an external one.
2. Paste the hosted address:
   ```
   https://ptp-noir.vercel.app/PTP%20Noir%20Theme.css
   ```
3. Save. Every page picks it up straight away.

**The Suite**

1. Install [Tampermonkey](https://www.tampermonkey.net/) if you don't have it.
2. Open [`PTP Noir Suite.user.js`](PTP%20Noir%20Suite.user.js) and click **Raw**. Tampermonkey offers to install it.
3. Turn off any of the scripts listed under [Replaces](#replaces) so nothing shows twice.

Your choices live in Tampermonkey, so updating the script never resets them.

## The Theme

One idea, applied everywhere: the page goes dark and gets out of the way, and brass marks the one thing that matters on each row, link or button.

- **Panels, tables and posts** sit on the page as soft, see-through layers with hairline edges, not boxes.
- **Posters** stay slightly muted until you hover, so the page doesn't shout.
- **Dropdowns, radios and checkboxes** are drawn by the theme, not the browser, including the select menus in Chrome.
- **Every size, colour and corner** is a variable at the top of the file, if you'd like to tune it by hand.

## The Suite

**Search**
- One header field with a scope menu: Movies, People, Collections, Requests, Forums, Log and Users.
- Search-first filters on Movies and Collections, with everything else tucked into a drawer.
- A request search with labelled rows and toggle chips instead of checkbox walls.

**Torrent List**
- Colour-coded tags for source, HDR and Dolby Vision, audio, Remux, scene, release group and freeleech, as coloured text, coloured pills or plain.
- A Time column, with recent uploads and the latest one marked.
- Remux and full-disc rows highlighted, with Copy File Name.
- The largest torrent in each section marked, and lower qualities folded when a better one exists.
- Subtitle languages pulled out of MediaInfo and BDInfo boxes.

**Movie Pages, From IMDb**
- Ratings & Parents Guide, with severity bars and notes you can open.
- Cast photos in billing order, with Supporting Cast behind a fold.
- Technical Specs, Box Office, Awards, Alternate Versions, Soundtrack, Keywords and More Like This.

**Everywhere**
- One Show / Hide chevron for every box on the site, with a short slide instead of a jump.
- New movies this week, plus digital and physical releases, in a Coming Soon panel on the home page.
- Optional still frames for animated forum avatars and signatures. Hover over one to play it.
- Back to top, the film-frame tab icon, and side cards that line up with the posters beside them.
- Pages load without rearranging themselves: the parts the suite rebuilds appear once they're ready.

## Customize Noir

Everything above can be switched and styled from one panel, with a picture of every choice. Open it from **More → Customize Noir** on PTP, or from the Tampermonkey menu.

<table>
  <tr>
    <td width="50%"><img src="assets/customize-appearance.png" alt="Appearance: posters, spacing, corners and text size"></td>
    <td width="50%"><img src="assets/customize-search.png" alt="Search: header, links, movie and request search layouts"></td>
  </tr>
  <tr>
    <td align="center"><sub><b>Appearance</b> · Posters, Spacing, Corners, Text Size</sub></td>
    <td align="center"><sub><b>Search</b> · Four header layouts, three link spacings, every search form</sub></td>
  </tr>
  <tr>
    <td width="50%"><img src="assets/customize-movie-pages.png" alt="Movie Pages: tag style, torrent list and IMDb panels"></td>
    <td width="50%"><img src="assets/customize-home-extras.png" alt="Home & Extras: Coming Soon panel, extras and forums"></td>
  </tr>
  <tr>
    <td align="center"><sub><b>Movie Pages</b> · Tag Style, Torrent List, IMDb Panels</sub></td>
    <td align="center"><sub><b>Home & Extras</b> · Coming Soon, Extras, Forums</sub></td>
  </tr>
</table>

Prefer editing by hand? The `CONFIG` block at the top of the script covers the same ground and more, like renaming or recolouring individual tags. Whatever you pick in the panel wins over it.

## Replaces

The suite covers what these do. Turn them off when you install it:

- PTP Torrent Table Helpers and Blu-ray Highlighter
- PTP Improved Tags
- PTP Subtitle Tags in BDInfo and MediaInfo boxes
- PTP - Add Time Column and Highlight Recent Torrents
- PTP Add cast photos
- PTP - iMDB Combined Script
- The Parents Guide part of PTP Suite (All-in-One), and Get Technical Information from IMDb

## Credits

The suite stands on the shoulders of these scripts and their authors. Links go to their PTP threads and profiles.

| Script | Author |
| --- | --- |
| [Cast Photos](https://passthepopcorn.me/forums.php?action=viewthread&threadid=33013) | [Chameleon](https://passthepopcorn.me/user.php?id=63066) |
| [Combined iMDB](https://passthepopcorn.me/forums.php?action=viewthread&threadid=44361) | [Audionut](https://passthepopcorn.me/user.php?id=86843) |
| [Coming Soon](https://passthepopcorn.me/forums.php?action=viewthread&threadid=39968) | [bluecarpet](https://passthepopcorn.me/user.php?id=117626) |
| [IMDB GraphQL API](https://passthepopcorn.me/forums.php?action=viewthread&threadid=44185) | [hyperstupid](https://passthepopcorn.me/user.php?id=127915) |
| [IMDb Technical Info](https://passthepopcorn.me/forums.php?action=viewthread&threadid=39622) | [astonmartin34](https://passthepopcorn.me/user.php?id=111982) |
| [PTP Improved Tags](https://passthepopcorn.me/forums.php?action=viewthread&threadid=44070) | [jmxd](https://passthepopcorn.me/user.php?id=89094) |
| [PTP Sideways](https://passthepopcorn.me/forums.php?action=viewthread&threadid=47425) | [Prism16](https://passthepopcorn.me/user.php?id=121309) |
| [PTP Subtitle Tags](https://passthepopcorn.me/forums.php?action=viewthread&threadid=39088&postid=1887953#post1887953) | [SB100](https://passthepopcorn.me/user.php?id=123855) |
| [Time Column](https://passthepopcorn.me/forums.php?action=viewthread&threadid=38189) | [mcnellis](https://passthepopcorn.me/user.php?id=22759) |

IMDb data comes from IMDb's public GraphQL API. Release dates come from dvdsreleasedates.com. Neither is affiliated with this project, and neither is PassThePopcorn.

---

<p align="center"><sub>Made by ASSASSIN21 · Noir is a look, not a fork: PTP stays PTP underneath.</sub></p>
