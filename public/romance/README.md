# Love & Romance page artwork

Original 3D renders made for this site (no stock or third-party photographs; the people are built from
MakeHuman CC0 data). The same couple appears in the hero and the proposal. Films are silent H.264, 24 frames a second;
their end runs softly into their beginning, so they can repeat. To replace a file, keep its name, size and framing.

Hero (`src/components/occasion/LoveScene.jsx`):

| File | Notes |
| --- | --- |
| garden | the whole picture without the couple, 2:1 |
| couple.mp4 | he gives her the bouquet, she takes it; 10 seconds; the part 1024,304 to 1760,1000 of the garden picture |
| couple | its first frame, shown until the film plays |
| couple-still | the couple for visitors who prefer reduced motion |
| roses-front | roses near the camera, transparent, same size as the garden |

"Every Love Story Deserves a Beautiful Beginning" (`src/components/occasion/ProposalScene.jsx`):

| File | Notes |
| --- | --- |
| proposal.mp4 | the proposal in the rose pavilion, 2:1 |
| proposal-start, proposal | its first frame, and the moment she says yes for reduced motion |

"Love in Every Colour", the LGBTQ+ section (`src/components/occasion/ColourStory.jsx`):

| File | Notes |
| --- | --- |
| colour-bouquet.bin | 46 transparent frames, 1100 x 688, in one file: six roses, then one bouquet; layout described in `framePack.js` |
| colour-garden | the garden with the arch in green leaves, 2:1, 8.6 m wide |
| colour-arch | only the roses of the arch in the six colours, transparent; its place in the garden is set in `colour-story.css` |
| colour-her.mp4, colour-him.mp4 | the walk with the bouquet and the gift, one film for each couple; the colours are in the upper half, the transparency (grey) in the lower half; repeats from 7.333 s |
| colour-her, colour-him | the last moment of each film, for visitors who prefer reduced motion |

Shared by the scenes:

| File | Notes |
| --- | --- |
| butterfly | 8 x 2 sheet of 240 px frames, one wing beat |
| petal-red, petal-blush | 8 x 3 sheets of 112 px frames, one tumble |
