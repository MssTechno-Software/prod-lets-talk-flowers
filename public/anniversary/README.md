# Anniversary page artwork

Original 3D renders made for this site (no stock or third-party photographs; the people are built from
MakeHuman CC0 data). Shown while `occasions.anniversary` is on in `src/config/websiteConfig.js`.
To replace a file, keep its name, size and framing.

Hero, the dance in the bright ballroom (`src/components/occasion/WaltzScene.jsx`):

| File | Notes |
| --- | --- |
| ballroom | the room by day, 2:1, 7.6 m wide where the couple stands; they stand 67.1 % from the left, their feet at 80.5 % of the height |
| chandelier | the crystal chandelier, transparent, laid over the top of the room so that it can swing a little and twinkle |
| waltz.mp4 | the couple with their shadow and reflection in the oak, silent H.264, 4.95 m wide: they walk in from both sides and embrace, and from second 6.5 on they dance, which repeats; the colours are in the upper half, the transparency (grey) in the lower half |
| waltz | the couple dancing, 1.5 m wide, for visitors who prefer reduced motion and wherever the film cannot play |

"Every Turn, Another Year" (`src/components/occasion/YearsStory.jsx`):

| File | Notes |
| --- | --- |
| couple.bin | the dance as 125 transparent frames, 560 x 876, one for every 5 degrees of the turn, in one file; the couple grows older at 90, 270 and 450 degrees; layout described in `framePack.js` |
| couple | the couple after fifty years, for visitors who prefer reduced motion |

Numbers made of roses, also used by "Your Years, in Flowers" (`src/components/occasion/YourYears.jsx`) and
by the New Year homepage (`src/components/home/newyear/WishForTheYear.jsx`; `HeroScene.jsx` shows the golden
ones where WebGL is missing), so keep them even when the Anniversary page is off:

| File | Notes |
| --- | --- |
| blush-0 … 9, red-0 … 9, silver-0 … 9, gold-0 … 9 | one digit each, transparent, 640 x 832; every colour has its roses in the same places |
| roses.json | where every rose of a digit is (x, y, radius, as shares of the picture) and how wide the digit is, so the roses can fly in one by one (`roseNumber.js`) |

"Every Year, in Every Colour", the LGBTQ+ section (`src/components/occasion/GarlandStory.jsx`):

| File | Notes |
| --- | --- |
| garland-garden | the white colonnade in the garden, 2:1, 8.6 m wide where the couples stand; the floor is 83 % from the top there. It ends in the middle of a column on both sides, so the page can continue it with a mirrored strip |
| garland-roses | 7 x 7 pictures of 160 px, transparent: a column for each colour (red, orange, yellow, green, blue, violet) and one of leaves; the rows show the open rose turned away by 0, 28, 52, 74 and 96 degrees, then a half-open one twice. The page builds the whole garland from them (`garlandShape.js`) |
| garland-her.mp4, garland-him.mp4 | each couple dancing one whole turn, 12 seconds, 1.5 m wide, repeats without a seam; the colours are in the upper half, the transparency (grey) in the lower half |
| garland-her, garland-him | the first moment of each film, for visitors who prefer reduced motion and wherever the film cannot play |

The falling petals are those of the Love & Romance page (`public/romance`).
