# Pop-Up Storybook Visual Style & Engineering Guide

This document defines the updated visual architecture, museum spotlighting rules, seamless folding kinematics, and Qur'anic storytelling guidelines for **«عیسی بن مریم علیه‌السلام»**.

## 1. Reference Style Architecture
- **Museum Void Backdrop**: Pure near-black studio void (`#050403`) fading smoothly from a subtle warm-umber pedestal glow directly beneath the circular folio base.
- **Circular / Oval Hardcover Pop-Up Folio**: Instead of floating disconnected islands, every chapter stages directly on a thick, beveled, clothbound circular cream folio with:
  - Stacked deckle-edged rag paper side rim
  - Central scored spine crease & antique gold clasp accents
  - Iconic scalloped die-cut paper apron fence wrapping the front rim
  - Subtle concentric scored contour walkways on the base sheet
- **Cardstock Palette**:
  - **75% Warm Ivory & Parchment**: `#F6EEDB`, `#EDE0C6`, `#E2D1B2`, `#CEB995`, `#8A6F50`
  - **12% Dusty Powder-Blue Accents**: `#A2C0CC`, `#7FA2B3`, `#4F6E7F` (rear silhouetted cypresses/pines, Mary's mantle, oasis spring water)
  - **10% Warm Coral-Terracotta Accents**: `#E5A183`, `#CE7455`, `#9D4C35` (pitched roofs, crossed-plane blossom trees, clay bird, amphoras)
  - **3% Antique Gold & Crisp Ink Lines**: `#C9A45C`, `#33261C`, `#2A2018` (window voids, ribbon bookmarks, hairline plaque borders)
- **Architectural & Botanical Craft**:
  - Punched multi-arch facades with **real extruded window holes** over dark recessed backing sheets
  - Multi-tiered pop-up towers with cornice collars, mid-eave skirts, and pleated conical/domed roofs
  - Towering lacy ivory filigree backdrop trees paired with dusty powder-blue cypress cutouts and coral-terracotta crossed-plane trees
  - Miniature standing paper figures lining the curved foreground paths to give museum-diorama scale

## 2. Seamless Pop-Up Book Folding & Page-Turn Engineering
- **Single-Leaf Deformable Arc**: During every chapter turn (`TURN_DURATION_SEC = 1.65s`), a segmented elliptical cardstock leaf physically lifts from the spine, curls naturally across the gutter (`leafCurl = sin(leafT * PI)`), and settles onto the opposite stack.
- **Zero-Clip Fold Coupling** (`src/papercraft/motion.ts`):
  1. Outgoing pop-up assemblies fold completely flat (`1 -> 0`) during `[0.02, 0.44]` before the turning leaf crosses the center crease.
  2. At `progress = 0.50`, the active spread swaps cleanly while completely masked by the sweeping leaf.
  3. Incoming pop-up assemblies cascade upright (`0 -> 1`) during `[0.50, 0.96]` using staggered `elementFoldFactor(globalFold, delay, span)` waves (background skyline first → midground halls & terraces → hero figures & calligraphy plaques).
- **Interactive Pop-Up Fold Slider**: The collapsible bottom dock includes a live **Pop-Up Fold** slider (`0%–100%`) so readers can inspect the folding mechanism continuously at any chapter.

## 3. Lighting & Material Discipline
- **100% Dead-Matte Tactile Cardstock**: Roughness `0.90–0.96`, metalness `0.0`, subtle procedural cotton-rag fiber bump map. No glossy plastic, neon glow, or magical laser effects.
- **Museum Three-Point + Pool Lighting**:
  - Warm directional key light (`#FFF0D4`, upper-left-front) carving crisp highlights and rich sepia fold shadows
  - Soft cool-slate fill light (`#7C9CAE`) echoing the powder-blue accent cypresses
  - Warm overhead spotlight pool isolating the circular ivory folio from the pitch-black void
  - Ground contact-shadow discs under every figure and prop (`depthWrite: false`)

## 4. Qur'anic Story Fidelity Rules (All 11 Chapters)
1. **No faces** on Jesus, Mary, or the angel — rendered cleanly from behind, deeply veiled, or as luminous folded ivory silhouettes.
2. **No direct depiction of God** (no hand, body, or face).
3. **No cross, nails, crown of thorns, torture, wounds, or crucifixion** (and no cross-like top-down framing of the Ma'ida table).
4. **No graves, coffins, or lifeless bodies** in the Chapter 7 resurrection wonder alcove.
5. **No fixed stated disciple count** in Chapter 8.
6. **No specific claimed food types** on the Chapter 9 Ma'ida table (simple plain ivory/terracotta vessels only).
7. **Editorial V15 Caption Style**: Restrained dark charcoal lower-third bar with warm antique gold Arabic key phrase and clear Persian RTL narration.
