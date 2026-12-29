# BIGGIFT company profile deck

| File | What it is |
|---|---|
| `biggift-profile.html` | The 30-page deck. One self-contained file, no scripts. |
| `build.py` | All page copy and layout. Edit here, then run `python3 build.py`. |
| `render.sh` | Makes a PDF with headless Chrome: `sh render.sh`. |
| `preview.html` | The three style options that were compared (A was chosen). |
| `concepts/`, `build_preview.py` | Sources for that comparison. |
| `assets/` | Images, client logos and the Poppins font. |

## PDF from the browser
Open `biggift-profile.html` in Chrome, press Cmd+P, choose Save as PDF, set Margins to None and turn on Background graphics.

## Image sources
- `assets/old/`: cropped from the previous BIGGIFT deck. Low resolution; replace with original product photos.
- `assets/stock-*`: Freepik free licence, which requires the credit on the last page.
- The rest: the website's own images and client logos.

To replace a photo, put the new file in `assets/`, change its name in `build.py` and rebuild.

## Check before sending to clients
- Occasion budget bands (page 20) and the sample timeline (page 23).
- Founder quote (page 3), taken from reconstructed interview notes.
- Testimonials (pages 27 and 28): staff names were removed and some text shortened.
