# YouTube – Clean Title Copy

A lightweight userscript for copying the current YouTube video's title without selecting unrelated navigation or account text. It also removes common promotional suffixes from music video titles.

## Installation

1. Install a userscript manager such as [Violentmonkey](https://violentmonkey.github.io/).
2. Open [youtube-clean-title.user.js](https://github.com/Nekrux/YouTube-Clean-Title-Copy./raw/refs/heads/main/youtube-clean-title.user.js) and install it, or copy its contents into a new userscript.
3. Disable any older copy-title userscript and reload YouTube.
4. Open a video and click the copy icon beside its title.

The script runs on YouTube and displays the button only on watch pages. It supports single-page navigation, checks the active video ID, and reports the clipboard operation's result.

## Title cleaning

| Original title | Copied title |
| --- | --- |
| Vök - Show Me (Official Music Video) | Vök - Show Me |
| Malcriada - Do Something! (Video Oficial) | Malcriada - Do Something! |
| Artist - Song (Official Movie) [4K] | Artist - Song |
| pinponpanpon - ban(ga) | pinponpanpon - ban(ga) |
| Artist - Song (feat. Another Artist) | Artist - Song (feat. Another Artist) |

Only recognized trailing suffixes are removed. Remixes, featuring credits, and parentheses that are part of the title are generally preserved. Unknown suffixes are left unchanged.

## Development history

| Version | Changes |
| --- | --- |
| 1.0 | Historical reconstruction of Claude's initial text-button script; the original source was unavailable. |
| 1.1 | Claude's original SVG button redesign. |
| 2.0.0 | ChatGPT rewrite with clipboard feedback, active-video detection and SPA navigation recovery; imported from the original saved script. |
| 2.1.0 | English title suffix cleaning, incorporating the patch originally provided in chat. |
| 2.2.0 | Multilingual trailing suffix cleaning (including Video Oficial), incorporating the subsequent patch. |

Versions 2.1.0 and 2.2.0 were assigned version numbers when importing the existing patches. Git history follows the chronological development order, not the original creation timestamps.

## Compatibility

Designed for desktop Firefox with Violentmonkey. JavaScript syntax and representative title-cleaning cases have been checked. The script has not been browser-tested as part of this repository import; YouTube DOM changes may affect its behavior.
