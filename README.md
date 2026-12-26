# A portfolio you ride through

![A hand holds a keypad phone up to a monsoon sky. Its small green screen shows a bus and one bar of signal.](public/og.jpg)

**[vikastg.vercel.app](https://vikastg.vercel.app)**

My portfolio is one bus ride. It starts in the village I grew up in, with a keypad phone looking for network. You go in through the phone's screen, scroll to drive, and end at a road sign where you type your company's name.

You can take the code and tell your own story with it. Nearly everything you need is in one file.

## Run it

You need [Node.js](https://nodejs.org) 20 or newer.

```bash
git clone https://github.com/18vikastg/my-personal-3D-portfolio.git
cd my-personal-3D-portfolio
npm install
npm run dev
```

Then open the address it prints.

## Make it yours

**1. Change the words.** Open [`src/story.js`](src/story.js). The page and the 3D world both read from it, so when you change a shop's name there, its signboard is repainted too.

| In the file | What it changes |
| --- | --- |
| `me` | The big name, the side of the bus, the number plate, your links |
| `meta` | The browser tab, search results and link previews |
| `start` | The first screen, and what the phone says |
| `signs` | The school, the milestone, the stall, the plant, the hoarding, the cinema and the last road sign |
| `stops` | The boards you read on the way. Delete a stop and the bus drives past it |
| `shops` | Your projects, one shop each. One to seven fit on the street |
| `reels`, `captions` | Your videos, and the words in reel mode |
| `jobs`, `smaller`, `research`, `education`, `skills` | Only the plain page at `/facts` |

Every sign has room for a second language, in `local`. It is Kannada here. Leave it as `""` if you don't want one. For another script, swap the font in `src/fonts`.

**2. Swap the files.** Please don't publish my story as yours. Replace these:

- `public/Vikas_T_G_Resume.pdf` with your résumé, and its name in `me.resume`
- `public/work` and `public/film` with your screenshots and clips
- `public/silent-stories/antardrishti-poster.webp` with any upright picture. It hangs outside the cinema and fills the screen inside. A film of your own can play there instead, see `signs.cinema`
- `public/favicon.svg` with your icon

**3. Repaint the pictures.** People without 3D see a painting of every stop, and so does everyone else while the 3D loads. This draws them again from your version, with the link preview and the home screen icon:

```bash
npm install --no-save playwright && npx playwright install chromium
npm run stills
```

**4. Connect the form, if you like.** Copy `.env.example` to `.env` and fill in three keys from [EmailJS](https://www.emailjs.com). Without them, "Send message" opens the visitor's own mail app.

**5. Put it online.** Push your copy to GitHub and import it at [vercel.com/new](https://vercel.com/new). There is nothing to set up. Then put the address in `me.site`.

### Change the world itself

The school, the shops and the rest are built from code, not from 3D files, so you can change them in a text editor. While `npm run dev` runs, you see each change as you save.

| File | What is in it |
| --- | --- |
| `src/ride/camera.js` | The shot list: one line for each stop, with a second one for upright phones |
| `src/ride/scenes/village.js` | The house, the paddies, the repair table, the school |
| `src/ride/scenes/phone.js` | The phone and the hand |
| `src/ride/scenes/highway.js`, `street.js`, `stall.js`, `plant.js`, `night.js` | The rest of the road, in order. `night.js` has the hoarding, the cinema and the last sign |
| `src/ride/bus.js` | The bus |
| `src/ride/look.js` | The light and colours of each part of the day, and the ink lines |
| `src/ride/kit.js` | Boxes, balls, people. `MY_SHIRT` is the yellow shirt you see at most of the stops. That's me |

## Record it

Add these to the address:

- `?reel=1` hides every button and drives the whole ride in 30 seconds, in the shape of your window.
- `&long=1` takes 55 seconds instead and stays longer at every stop.
- `?reel=9:16` keeps an upright frame in the middle of a wide window. `16:9`, `1:1` and `4:5` work too.
- `&sound=1` adds the rain, the engine, the phone and the horn.
- `&q=high` asks for the best picture, whatever the device.

The first click fills the screen and starts the sound. Turn on your screen recorder, then click again: every click starts the ride from the beginning. The words are `captions` in `src/story.js`, and the driving is in `src/ui/drive.js`.

## Send it to a company

`https://your-site.com/?to=Bosch` puts Bosch on the front of the bus and on the last road sign. Use it in an application.

## How it works

- React 19 and Vite, with [three.js](https://threejs.org) for the world. No UI library and no 3D models.
- The words are in the HTML before any script runs. The 3D loads after them, so a slow phone shows the page first.
- Each scene is merged into a handful of meshes with colours painted on the corners, which keeps a whole street cheap to draw.
- The world has three levels of detail. If a device still can't keep up, it drops resolution, then shadows, then shows the paintings. People who ask for less motion get the paintings from the start.
- The phone's screen is the real village, drawn at 96 by 54 dots in four greens.
- Rain, engine and horn are made in the browser. Sound is off until you turn it on. Press H for the horn.
- `/facts` has the same story on one plain page, for people in a hurry.

## License

The code is under the [MIT license](LICENSE): use it, change it, ship it. My name, story, résumé, screenshots and the Antardrishti artwork are not part of that. The typefaces are [Anek](https://github.com/EkType/Anek) by Ek Type, under the [SIL Open Font License](src/fonts/OFL.txt).

If you make one, tag me at [@toolazy.tobuild](https://www.instagram.com/toolazy.tobuild/). I'd like to ride it.
