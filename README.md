# A portfolio you ride through

![Fourteen seconds of the ride: into a keypad phone, down a hill road, up through a college, along a street of shops, to a road sign that says Next stop, You?](docs/ride.webp)

**[vikastg.vercel.app](https://vikastg.vercel.app)**

My portfolio is one bus ride with 19 stops. It starts in the village I grew up in, with a keypad phone looking for network. You go in through the phone's screen, ride down the ghat to college, climb the four floors of an engineering degree, pass a street where every shop is a project of mine, and end at a road sign where you type your company's name.

Scroll to drive, use the arrow keys, pick a stop from the list, or press "Drive me" and the bus does it for you.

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
| `signs` | The two schools, the hill road, the college and what is written on its walls, the stall, the plant, the hoarding, the cinema and the last road sign |
| `stops` | The boards you read on the way, the names on the route at the bottom, and the parts it is divided into. Delete a stop and the bus drives past it |
| `shops` | Your projects, one shop each. One to seven fit on the street |
| `reels`, `captions` | Your videos, and the words in reel mode |
| `jobs`, `smaller`, `research`, `education`, `skills` | Only the plain page at `/facts` |

Every sign has room for a second language, in `local`. It is Kannada here. Leave it as `""` if you don't want one. For another script, swap the font in `src/fonts`.

**2. Swap the files.** Please don't publish my story as yours. Replace these:

- `public/Vikas_T_G_Resume.pdf` with your résumé, and its name in `me.resume`
- `public/film` with short recordings of your projects, 8 seconds or so, and a picture for each. They play one after the other on the board at that stop, inside the shops, next to the words at `/facts`, and on the big screens in the street. Those screens share one film, so make it again when a recording changes (this needs [ffmpeg](https://ffmpeg.org)):

```bash
npm run screens
```

- `public/silent-stories/antardrishti-poster.webp` with any upright picture. It hangs outside the cinema and is on the screen when you come in
- `public/film/antardrishti.mp4` with a film of your own, 20 seconds or so. It starts in the cinema once you are inside, and its light falls on the hall. Without one, set `signs.cinema.film` to `""`
- `signs.stall.film` with one of your reels, if you make any. It plays on the phone on the tripod. As long as it is `""`, that phone shows what it films: you, live
- `public/favicon.svg` with your icon
- `docs/ride.webp` with a recording of your ride. Only this page shows it

A shop with an `image` instead of a `video` shows that picture. With neither, it keeps its windows.

**3. Repaint the pictures.** Everyone sees a painting of the first stop while the 3D loads. People who ask for less motion see one of every stop. And devices that can't draw the world get a short film of the bus arriving at each stop. This makes all of them again from your version, with the link preview and the home screen icon:

```bash
npm install --no-save playwright && npx playwright install chromium
npm run stills
npm run loops
```

The films need [ffmpeg](https://ffmpeg.org) and about a quarter of an hour. `npm run loops home` makes those of one stop. Without the folder `public/loops`, the paintings take their place.

**4. Connect the form, if you like.** Copy `.env.example` to `.env` and fill in three keys from [EmailJS](https://www.emailjs.com). Without them, "Send message" opens the visitor's own mail app.

**5. Put it online.** Push your copy to GitHub and import it at [vercel.com/new](https://vercel.com/new). There is nothing to set up. Then put the address in `me.site`.

### Change the world itself

The school, the shops and the rest are built from code, not from 3D files, so you can change them in a text editor. While `npm run dev` runs, you see each change as you save.

| File | What is in it |
| --- | --- |
| `src/ride/route.js` | The stops in order, and how long the way to each one takes |
| `src/ride/camera.js` | The shot list: one line for each stop, with a second one for upright phones |
| `src/ride/scenes/phone.js` | The phone and the hand |
| `src/ride/scenes/village.js` | The house, the paddies, the repair table, the school |
| `src/ride/scenes/ghat.js` | The hill road with its hairpins, the waterfall and the college at the bottom |
| `src/ride/scenes/campus.js` | The engineering college: a floor for each year, the stairs, and the party on the roof |
| `src/ride/scenes/street.js`, `screens.js` | The shops, and the big screens above them |
| `src/ride/scenes/highway.js`, `stall.js`, `plant.js`, `night.js` | The rest of the road. `stall.js` has the phone that films, `night.js` the hoarding, the cinema and the last sign |
| `src/ride/bus.js` | The bus |
| `src/ride/people.js`, `body.js`, `moves.js` | Everybody you see: what they wear, how they are built, and how they walk, work, wave and cheer |
| `src/ride/look.js` | The light and colours of each part of the day, and the ink lines |
| `src/ride/kit.js` | Boxes, balls, signs. `MY_SHIRT` is the yellow shirt you see at most of the stops. That's me |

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
- The world has three levels of detail. If a device still can't keep up, it drops resolution, then shadows, and in the end plays films of the stops instead. People who ask for less motion get paintings from the start, and people who save data get the world without the films in it.
- The phone's screen is the real village, drawn at 96 by 54 dots in four greens.
- Everybody shares one body with sixteen bones. Walking, typing and waving are worked out in the browser, so there are no animation files.
- The seven films above the shops are one small video, and it only plays while you are on that street. No film is fetched before you are near it, and none has sound.
- The phone on the tripod at the stall really films: a second camera stands where its lens is.
- Rain, engine and horn are made in the browser. Sound is off until you turn it on. Press H for the horn.
- `/facts` has the same story on one plain page, for people in a hurry.

## License

The code is under the [MIT license](LICENSE): use it, change it, ship it. My name, story, résumé, screenshots and the Antardrishti artwork are not part of that. The typefaces are [Anek](https://github.com/EkType/Anek) by Ek Type, under the [SIL Open Font License](src/fonts/OFL.txt).

If you make one, tag me at [@toolazy.tobuild](https://www.instagram.com/toolazy.tobuild/). I'd like to ride it.
