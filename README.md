# Velocity Motors Atelier — Luxury Hypercar Marketplace & Telemetry Portal

A production-grade, responsive automotive marketplace and technical telemetry portal built for ultra-high-net-worth collectors, purveyors of bespoke engineering, and automotive connoisseurs.

Designed according to the **Obsidian & Gilded Horizon** luxury design language (`obsidian_gilded_horizon/DESIGN.md`), pairing **Precision Luxury Dark Minimalism** with **Tactile Technical Glassmorphism**.

---

## 🏎️ Key Features & Capabilities

### 1. Unified Reactive Client-Side Router
- Seamless Single Page Application (SPA) navigation powered by URL hash routing (`#home`, `#inventory`, `#dossier?car=:id`, `#compare`, `#categories`, `#about`, `#contact`).
- Full browser history support (Back / Forward buttons work smoothly).
- Cross-linked with standalone subdirectories via `js/bridge.js`.

### 2. Live Curated Hypercar Inventory
- **10 Verified Allocations**:
  - **Ferrari 296 GTB Assetto Fiorano** (830 HP • 2.9s 0-100 • ₹ 5.40 Cr)
  - **Porsche 911 GT3 RS Weissach Package** (525 HP • 3.2s 0-100 • ₹ 4.85 Cr)
  - **Lamborghini Revuelto V12 HPEV** (1,015 HP • 2.5s 0-100 • ₹ 8.89 Cr)
  - **McLaren 750S MSO Super Series** (750 HP • 2.8s 0-100 • ₹ 5.90 Cr)
  - **Aston Martin DBS 770 Ultimate** (770 HP • 3.4s 0-100 • ₹ 4.60 Cr)
  - **Rolls-Royce Spectre Bespoke EV** (585 HP • 4.5s 0-100 • ₹ 7.50 Cr)
  - **Lamborghini Huracán STO Squadra Corse** (640 HP • 3.0s 0-100 • ₹ 5.10 Cr)
  - **Aston Martin DBX707 Super SUV** (707 HP • 3.3s 0-100 • ₹ 4.63 Cr)
  - **Maserati MC20 Cielo Spyder** (630 HP • 3.0s 0-100 • ₹ 4.50 Cr)
  - **Bentley Flying Spur Mulliner W12** (635 HP • 3.8s 0-100 • ₹ 5.95 Cr)
- **Multi-Faceted Filter Matrix**:
  - Live Capital Bracket Slider (₹ 75L to ₹ 12.0 Cr)
  - Curated Marque checkboxes (Ferrari, Porsche, Lamborghini, McLaren, Aston Martin, Rolls-Royce, Bentley, Maserati)
  - Silhouette / Architecture (Supercars & Track, Grand Tourers, Performance SUVs, Hyper-EV)
  - Powertrain (Combustion ICE, Hybrid PHEV, Electric BEV)
  - Instant text search across models, engines, and features
  - Grid View vs Technical List View layout toggle
  - Sort by Price, Horsepower, 0-100 Acceleration, and Newest Year

### 3. Dynamic Vehicle Dossier & 360° Studio
- Dynamically loads any vehicle in the atelier (`#dossier?car=lamborghini-revuelto` etc.).
- Multi-angle studio camera controls: **Studio 360° (Exterior)**, **Cockpit View**, **Aero Dynamics**, and gallery thumbnail carousel.
- **Interactive Bespoke Paint Swatch Customizer**: Real-time livery customizer (Rosso Corsa, Giallo Modena, Nero Daytona, Grigio Silverstone, Blu Tour de France).
- **Comprehensive Telemetry Specification Deck**: Engine architecture, displacement, power output, peak torque, 0-100 sprint, top speed, dry weight, downforce load at 250 km/h, braking distances, chassis VIN, and bonded suite location.

### 4. Synthetic Supercar Engine Acoustics & Exhaust Sound Simulator
- Pure **Web Audio API** engine sound synthesizer built from scratch (`js/soundEngine.js`) with zero external sound files required.
- Features:
  - Starter ignition crank & low-frequency engine idle rumble
  - Throttle rev blip up to 8,500 RPM with harmonic pitch sweeps and turbo whistle
  - Deceleration overrun pops and exhaust crackles
  - Tactile milled-switchgear click feedback

### 5. Interactive Comparison Matrix Bench
- Side-by-side technical comparison of 2 to 4 vehicles simultaneously.
- **"Highlight Deltas" Toggle**: Automatically illuminates the winning metrics (highest HP, lowest 0-100 time, highest V-Max, lightest kerb weight).
- Add/Remove vehicles dynamically into matrix slots.
- Real-time aggregate telemetry (Combined Output, Median Acceleration, Allocation benchmarks).
- Print & Export Technical Dossier PDF.
- Persistent portfolio bookmarking in Client Profile.

### 6. Interactive Atelier Capital & Financing Calculators
- Dynamic EMI / Monthly outlay calculator tailored to active vehicle prices.
- Interactive Down Payment slider and tenure selection (24, 36, 48, 60 months).
- Graphical visualization bar comparing Principal facility vs Finance interest charge.

### 7. Private Concierge & White-Glove Test Drive Booking
- Interactive booking modal with atelier suite selection (Mumbai BKC, Delhi Aerocity, Bengaluru Lavelle Road, Dubai DIFC).
- Generates an authenticated **Atelier Access Cipher & Booking Receipt** (e.g. `VM-MUM-9402`) with gold chime sound feedback.
- Chauffeur service option (Mercedes-Maybach airport / hangar dispatch).

### 8. Private Vault (Wishlist) Slide-Over Drawer
- Real-time vehicle saving with `localStorage` persistence.
- Header badge counter with live synchronization.
- Quick test drive and comparison triggers directly from the drawer.

### 9. Global Quick Search Palette (`Ctrl+K` or `/`)
- Instant keyboard-accessible spotlight palette for lightning-fast hypercar lookup.

---

## 📁 Project Architecture

```
stitch_velocity_motors_luxury_marketplace/
├── index.html                                        # Unified Atelier Portal (SPA entry point)
├── server.js                                         # Lightweight Node.js local preview server
├── package.json                                      # Node configuration & scripts
├── test_build.js                                     # Build & syntax verification suite
├── js/
│   ├── data.js                                       # Rich telemetry & vehicle database (10 cars)
│   ├── soundEngine.js                                # Web Audio API engine sound & acoustics synthesizer
│   ├── app.js                                        # Main router, state manager, and UI controller
│   └── bridge.js                                     # Cross-page navigation bridge for standalone prototypes
├── obsidian_gilded_horizon/
│   └── DESIGN.md                                     # Luxury design tokens, typography, and color system
├── velocity_motors_luxury_automotive_marketplace/    # Original Homepage prototype
├── explore_cars_velocity_motors_inventory/           # Original Inventory prototype
├── ferrari_296_gtb_vehicle_dossier_velocity_motors/ # Original Vehicle Dossier prototype
└── car_comparison_matrix_velocity_motors/           # Original Comparison Matrix prototype
```

---

## 🚀 How to Run & Preview

### Option 1: Direct Browser Launch
Simply double-click or open `index.html` in any modern web browser (Google Chrome, Microsoft Edge, Mozilla Firefox, Safari).

### Option 2: Local Node.js Server
Run the local server via terminal:
```bash
node server.js
```
Then navigate to `http://localhost:3000` in your browser.

---

## 🎨 Design System Compliance
- **Surfaces**: `#111317` Obsidian base, `#0c0e11` abyssal viewport, `#1e2023` floating carbon panels.
- **Accents**: `#D4AF37` / `#f2ca50` Champagne Gilt, `#9EABB8` Brushed Titanium.
- **Typography**: Architectural Display in `Syne`, Technical Readouts in `Plus Jakarta Sans`.
- **Corners**: Razor-sharp milled angularity (4px base, 8px master containers).
