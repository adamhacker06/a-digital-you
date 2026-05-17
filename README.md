# A Digital You

_By Adam Hacker_

<!-- HERO IMAGE: Add a screenshot or photo of the piece here -->
<!-- ![A Digital You](images/hero.png) -->

> It's you, but digital!

---

## Showcase / Description of Finished Piece

<!-- Add screenshots or a screen recording of the piece in action here -->

**Full Demo Video:** TO BE ADDED<!-- [Link to video]() -->

"A Digital You" is an art piece that turns your live silhouette into a real-time pixelated imprint. At startup, the webcam takes a picture of a "clean" background frame. Then, anything that differs from the reference -- aka *you* -- gets drawn.

Your figure is rendered as a grid of cells, with most being in black. Sometimes, rare flecks of color pull from the actual video feed, showing an imprint of your clothes, skin, surroundings, etc.

The background dissolves into near-white, occasionally disturbed by random specks of pure-white.

The cell size itself also changes. By default, the grid scales the cell size up and down with Perlin noise, so that your imprint shifts between fine, 1:1 detail and a coarse, blocky reconstruction. Manual controls are available for tuning the resolution, sensitivity, and capture controls on the go.

**Key features:**

- Live webcam capture with background subtraction, so that only your presence is drawn
- Chunky, pixel-grid rendering with rare boosted-color flecks
- Auto cell-size mode that breathes between fine and coarse using Perlin noise
- Manual cell-size and threshold controls for tuning to the room
- Persistent white cells that slowly drift across the background
- Aspect-fit cover sampling so the imprint fills any screen size
- Fullscreen mode and a hideable HUD for installation/display use

---

## Process

### Ideation / Design Process

This project began with a question: "how can I connect myself with the life I live online?" At first, I was not sure how I wanted to tackle this question. I considered interacting with different APIs that I use in my daily life (like Google Calendar), but eventually settled on an abstract representation of myself using pixel mapping.

I was partially inspired by my recent studies in Machine Learning. I am currently taking Intro to Machine Learning (CS 189), and part of the course is learning about convolutional neural networks (CNN) and how images are sampled in small "patches". This aggregation of pixels inspired me to create somewhat of a visualiation of this process, with the adjustable cell sizes representing the patch size of the network.

![CNN inspiration](cnn-example.jpeg)

The image above is an example of a photo that has undergone a stage of CNN processing which reduced or "pixelated" the input image. This type of distortion was my inspiration for the end visual goal.


### Prototyping / Building Process

The project was built as a single self-contained HTML file using **p5.js** for rendering and the browser's native **getUserMedia / video capture** for the live camera feed. 

The core technique is **background subtraction**: when the page loads, the first clean frame of the webcam is stored as a reference. Every subsequent frame is compared cell-by-cell against that reference, and only cells whose color has changed beyond a threshold are treated as "foreground" — your body, your hands, anything new in the frame.

Warning: because of this rendering technique, some computers may have a hard time due to the immense computation required. Smaller/finer cell sizes require more computational power.

From there, the foreground cells are mostly drawn in solid black, but a small percentage (~3%) sample the live pixel's actual color and push it toward saturation, so the imprint isn't a flat silhouette. Rather, there are little punches of color where your shirt or skin pokes through. A separate small percentage of cells are dropped entirely each frame, which gives the edges a broken, paper-like quality instead of a clean outline.

![First prototype](first.png)

The snapshot above showcases an early stage of the project. I felt the cell size of this version was too large, and the end result was too abstract. In other words, it was sometimes hard to understand how the input video feed correlated to the result.

Addressing the concern with the cell size, I created a new version which had a "cell-size mode". The piece felt static at a fixed resolution, so I tied the cell size to a Perlin noise walk. This creates a slow, smooth drift between very fine and very coarse pixels. That single change made the imprint feel alive even when you're standing still.

![Second prototype](third.png)

As shown above, the newer version is much finer in texture. The "fineness" (cell size) can actually be determined on-the-go with the (-/+) keys. A full set of controls are listed at the bottom of the documentation.

---

## Conclusion / Reflection

Overall, this project was really fun! it taught me to truly consider all approaches, and to question if my approach is 1. the only approach and 2. if there is a better approach.

Because my inspiration was machine learning, my first instinct was to use some sort of object detection model to determine what is considered a "figure" in the live video feed. However, after researching other approaches, I learned that a simple subtraction method is also an acceptable approach and much easier to implement.

It was also very fun showcasing this project live.

<p align="center" width="100%">
<video src="https://github.com/user-attachments/assets/337c496e-1de2-4962-81c5-08294c3ee8ad" width="80%" controls></video>
</p>


This video shows a portion of the live demo. It was awesome seeing others interact with my work!

---

## Controls

- **f** — toggle fullscreen
- **b** — recapture background (step out of frame first)
- **a** — toggle auto / manual cell size
- **+ / −** — increase / decrease cell size (manual mode)
- **[ / ]** — decrease / increase foreground threshold
- **h** — hide / show the HUD and hint text
