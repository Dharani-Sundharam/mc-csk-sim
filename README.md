<div align="center">

  <!-- Placeholder for an animated SVG or GIF banner/logo -->
  <img src="docs/assets/banner.gif" alt="MC-CSK Simulator Banner" width="600"/>

  <h1>MC-CSK Simulator</h1>

  <p>
    <strong>A high-performance, real-time Molecular Communication Simulator for Concentration Shift Keying (CSK).</strong>
  </p>

  <!-- Professional Badges -->
  <p>
    <img src="https://img.shields.io/badge/License-MIT-blue.svg?style=for-the-badge" alt="License"/>
    <img src="https://img.shields.io/github/last-commit/Dharani-Sundharam/mc-csk-sim?style=for-the-badge" alt="Last Commit"/>
    <img src="https://img.shields.io/badge/PRs-welcome-brightgreen.svg?style=for-the-badge" alt="PRs Welcome"/>
  </p>

  <h3>Built With</h3>

  <!-- Tech Stack Built With Section -->
  <p>
    <a href="https://nextjs.org/">
      <img src="https://img.shields.io/badge/next.js-000000?style=for-the-badge&logo=nextdotjs&logoColor=white" alt="Next.js" />
    </a>
    <a href="https://reactjs.org/">
      <img src="https://img.shields.io/badge/React-20232A?style=for-the-badge&logo=react&logoColor=61DAFB" alt="React" />
    </a>
    <a href="https://tailwindcss.com/">
      <img src="https://img.shields.io/badge/Tailwind_CSS-38B2AC?style=for-the-badge&logo=tailwind-css&logoColor=white" alt="Tailwind CSS" />
    </a>
    <a href="https://www.typescriptlang.org/">
      <img src="https://img.shields.io/badge/TypeScript-007ACC?style=for-the-badge&logo=typescript&logoColor=white" alt="TypeScript" />
    </a>
  </p>

</div>

---

> Explore the fascinating world of nanoscale molecular mechanics. This web application offers an educational, highly interactive window into simulating how data can be transmitted through fluidic channels using concentration shifts.

## 📑 Table of Contents

- [About The Project](#-about-the-project)
- [Features](#-features)
- [Sneak Peek](#-sneak-peek)
- [Getting Started](#-getting-started)
- [Advanced Details](#-advanced-details)
- [Contributing](#-contributing)
- [License](#-license)

## 🔬 About The Project

The **MC-CSK (Molecular Communication - Concentration Shift Keying) Simulator** is a highly efficient, client-side web application built to visualize data transmission via molecular diffusion. In environments where electromagnetic waves fail—such as inside the human body or specific underwater and industrial systems—nanomachines can communicate by releasing varying quantities of molecules.

This simulator accurately models the **2D Brownian motion** and **fluid drift** of molecules down a physical channel. It detects received signals against a dynamic threshold and calculates crucial communication metrics like the **Bit Error Rate (BER)** in real-time, helping researchers and students visualize the destructive effects of **Inter-Symbol Interference (ISI)**.

## ✨ Features

- **Real-Time Physics Engine:** Employs dual high-performance HTML5 canvases to render thousands of individual molecule particles simulating Brownian motion and drift.
- **Interactive Parameter Tuning:** Adjust critical channel properties instantly:
  - Molecules per '1' Bit ($N$)
  - Diffusion Coefficient ($D$)
  - Drift Velocity ($v$)
  - Receiver Detection Threshold ($\theta$)
- **Live Signal Analysis:** See a real-time waveform of the receiver's concentration, dynamically overlaid against the detection threshold and the ideal transmitted signal.
- **ISI Visualization:** Observe exactly how lingering molecules from prior transmission slots corrupt current detections.
- **Modern UI Architecture:** Features a premium, glassmorphism-inspired dark interface with custom color scales and dynamic glow effects carefully fine-tuned using Tailwind CSS.
- **Headless Simulation Hooks:** Clean architectural separation of logic and presentation using custom React Hooks (`useSimEngine`).

## 🎥 Sneak Peek

<img align="right" src="docs/assets/demo.gif" alt="MC-CSK Simulator Demo" width="45%" style="border-radius: 8px; margin-left: 20px; border: 1px solid rgba(99,140,255,0.18);">

The application showcases two primary visual panels:
1. **Physical Channel View:** A spatial representation of the emitter (TX), the receiver zone (RX), and the fluidic channel.
2. **Signal Waveform View:** An oscilloscope-like readout plotting the instantaneous molecule count at the receiver against simulation frames.


<br clear="all">

## 🚀 Getting Started

To get a local copy up and running, follow these simple steps.

<details>
<summary><strong>Prerequisites</strong></summary>

You will need Node.js (version 20 or newer is recommended) and your package manager of choice (`npm`, `yarn`, `pnpm`, or `bun`).

</details>

<details>
<summary><strong>Installation & Execution</strong></summary>

1. **Clone the repository:**
   ```bash
   git clone https://github.com/Dharani-Sundharam/mc-csk-sim.git
   cd mc-csk-sim
   ```

2. **Install dependencies:**
   ```bash
   npm install
   # or yarn install, pnpm install
   ```

3. **Start the development server:**
   ```bash
   npm run dev
   ```

4. **Open your browser:**
   Navigate to [http://localhost:3000](http://localhost:3000) to view the simulator.
</details>

## ⚙️ Advanced Details

The underlying mathematics driving the simulator rely on stochastic differential equations for particle movement:

- **Diffusion along X-axis:** $\Delta x = v \cdot \Delta t + \sqrt{2D\cdot\Delta t} \cdot \xi_x$
- **Diffusion along Y-axis:** $\Delta y = \sqrt{2D\cdot\Delta t} \cdot \xi_y$

Where $\xi$ is a standard normal random variable. The receiver decodes the signal by checking if $C(t) \geq \theta$ at the sampling instant.

## 🤝 Contributing

Contributions are what make the open source community such an amazing place to learn, inspire, and create. Any contributions you make are **greatly appreciated**.

1. Fork the Project
2. Create your Feature Branch (`git checkout -b feature/AmazingFeature`)
3. Commit your Changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to the Branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

## 📄 License

Distributed under the MIT License. See `LICENSE` for more information.

<p align="center">
  <br>
  Built with ❤️ for the intersection of nanoscale physics and software engineering.
</p>

<!-- MARKDOWN LINKS & IMAGES -->
[Next.js]: https://img.shields.io/badge/next.js-000000?style=for-the-badge&logo=nextdotjs&logoColor=white
[Next-url]: https://nextjs.org/
[React.js]: https://img.shields.io/badge/React-20232A?style=for-the-badge&logo=react&logoColor=61DAFB
[React-url]: https://reactjs.org/
[Tailwind.js]: https://img.shields.io/badge/Tailwind_CSS-38B2AC?style=for-the-badge&logo=tailwind-css&logoColor=white
[Tailwind-url]: https://tailwindcss.com/
[TypeScript.js]: https://img.shields.io/badge/TypeScript-007ACC?style=for-the-badge&logo=typescript&logoColor=white
[TypeScript-url]: https://www.typescriptlang.org/
