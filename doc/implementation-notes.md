# Quantum Atom 3D — Implementation Notes

The [model](model.md) gives the physics conventions. The [functional review](review-2026-11-01.md)
records device checks and review findings.

## Architecture

`main.ts` calls `initializeGpuContext` before starting the sim. It passes shared
preferences to five screens with independent state. `OrbitalsModel` lives in
`src/common/model/orbital/` alongside the term and sampling code. The other models
live in their screen folders. Orbitals, Superposition and 3D Oscillator use the
same renderer. Angular Momentum and Zeeman draw diagrams with Scenery.

`OrbitalViewportNode` handles the Orbitals camera, slice and radial probe.
`InteractiveOrbitalCanvas` serves the other two 3D views. Each presents a canvas
through a Scenery image. Projection of axes, overlays and drag positions must
agree with `OrbitCamera`. A failed device, shader diagnostic or presentation check
selects the CPU implementation. `createOrbitalRenderer.ts` also handles a lost
device or render failure by replaying scene and camera state on the CPU.

## Key design decisions

- **One term representation.** `Wavefunction` evaluates spherical terms on the CPU.
  WGSL evaluates the same expansion with an angular recurrence and an interpolated
  radial table. Each row has 1,024 samples on a square-root radius axis. Charge
  rescales the hydrogenic lookup. Oscillator terms use `n` for the radial index
  and occupy nine rows after the 15 hydrogenic rows. Keep the explicit bindings
  and 720-byte uniform layout in `OrbitalScene.ts` synchronized with WGSL. The
  16 slots accommodate the nine nonzero terms of Cartesian (4,0,0).
- **Keep physical coordinates separate.** `AtomicUnits.ts` converts hydrogenic
  readouts. Length changes must also update plot labels, summaries and squared
  units. Keep history in atomic units. Orbitals computes its viewing radius at
  unit charge so a change in Z remains visible. Oscillator uses reduced coordinates.
- **Keep dependent ranges constrained.** `QuantumNumbersModel` and
  `AngularMomentumModel` own their projection limits. A change in orbital or
  total angular momentum can invalidate the previous projection. In coupled mode
  keep half-integer steps between allowed endpoints spaced by one.
- **Separate presentation from computation.** A stable 512-pixel display canvas
  surrounds the recoverable GPU renderer. Low, medium and high render at 128,
  256 and 512 pixels per side. Auto starts high, drops a level after six measured
  completions above 40 ms and rises after 48 below 18 ms. Measure queue completion
  latency so idle time cannot depress quality. CPU refinement starts at 32 and
  doubles to 64, 128 or 256, with auto allowing 256. Its 12 ms budget is checked
  between rows. CPU dots use a separate single-pass canvas painter.

## Volumes, sections and probability samples

The volume pass takes up to 128 ray steps. The isosurface renderer refines the
first threshold crossing. Radial spheres, half-cones, planes and the exact slice
intersection are separate ray events. GPU dot fragments composite foreground
events individually so translucent nodes remain visible. The radial probe is a
projected silhouette. Hover uses closest approach to the nucleus and is temporary:
it overrides the slider's radius until the pointer leaves.

Volume opacity is measured against `stateExtent`, the radius enclosing nearly all
of the state at the current charge, or the view radius when zoomed in further.
Measured against the view radius alone, states fade as they shrink with Z.
`opacityPerRadius` applies this for both renderers.

The 128 × 128 heatmap normalizes to the slice peak, while the embedded plane
uses the state's scale. `SliceNodalCurves` supplies analytic intersections.
Keep the phase wheels and density ramp consistent with the legend across profiles.
The angular tab uses the opposite azimuth on the left to preserve real orbitals'
orientation. Stationary presets cover 1s, 2s, real 2p_z and 3d_z², and opposite
complex 2p windings.

`ProbabilitySurfaceTask` uses 128 radial bins concentrated near the origin,
48 Gauss–Legendre polar nodes and 64 azimuths. Weighted bisection avoids sorting
the entire grid. Orbitals uses a 99.99% radial cutoff, Superposition takes the
largest component cutoff with a floor of one Bohr radius, and Oscillator uses
radius 6. `ProgressiveSurface` lets an animated request finish and waits at least
250 ms after completion before requesting another. A new paused state supersedes
unfinished work. Views advance tasks while their screen steps.

Orbitals draws 6,000 inverse-CDF samples. Superposition draws 3,000 points by
independence Metropolis–Hastings using the incoherent mixture as proposal, with
16 initial sweeps and two on subsequent updates. During playback requests are
spaced by at least 100 ms. Sampling and surface work each have a nominal 4 ms
budget. Splitting sweeps across frames must preserve the seeded random sequence.

## Screen-specific calculations

**Superposition.** `SuperpositionState.ts` combines duplicate rows, drops squared
magnitudes at or below 10⁻²⁴ and normalizes the rest. Empty output is valid.
Row edits restart physical time. Loading a preset also resets the playback timer.
Compute phases relative to the first term in double precision modulo 2π before
upload. `SuperpositionExpectations.ts` caches unit-charge radial matrix elements
using Simpson integration over 4,096 intervals for off-diagonal elements. Apply
angular selection rules and divide by Z. `ExpectationTimeSeriesNode` keeps the
last 600 samples. The pair readout uses insertion order after combination and
labels `z` (`Δm = 0`) versus `xy` (`|Δm| = 1`) dipole polarization. It states
`⟨z⟩ = 0` only for two-term states and says when other terms contribute.

**Angular Momentum.** `VectorModel.ts` constructs the transverse basis around J,
projects L onto J and obtains S by subtraction. The phase control, playback and
single-step animate a common construction. The polar plot sums spin-traced weights
and the uncertainty readout is restricted to uncoupled states.

**Zeeman.** `ZeemanLevels.ts` rationalizes small differences in the Dirac binding
energy. `weakFieldCap` returns 0.1 times the gap divided by the largest absolute
g m. The extra factor of one half in the atomic-unit energy shift makes the bound
5%. `ZeemanModel` stores a fraction of the cap and derives the field in atomic
units. The slider reports teslas. Series changes can briefly pair equal shells.
Transition filtering rejects these and the spectrum must tolerate an empty list.
`ZeemanSpectrumLayout.ts` gives each fine-structure line a panel scaled to the
largest shift at the cap. `distinctPhotonEnergies` compares shift coefficients,
not energies, so the count does not depend on the field strength.

**Oscillator.** `OscillatorStates.ts` caches expansions from five-point Gauss–Hermite
quadrature on each axis, sufficient for products through degree eight. Conjugate
the expansion coefficient for the selected matrix readout. Volume and isosurface
share the same expansion. Cartesian peak scaling uses separable maxima.

## Launch settings and accessibility

`?n=3&l=2&m=1&Z=2&basis=real` sets the Orbitals reset state. The schema validates
individual values and dependent projections are clamped. Reset retains display
preferences. `quality` accepts `auto`, `low`, `medium` and `high`. `lengthUnit`
accepts `a0` or `pm`, `phaseColormap` accepts `hsv` or `uniform`, and
`showFormulas` controls the angular tab equation. `?forceCpu=true&seed=173`
selects the fallback and the default reproducible dot seed.

All screens provide live summaries. Focus a viewport to orbit with arrows and
zoom with plus/minus. Sliders share the cutting-plane offset and probe radius
with pointer interactions. `ResponsiveScreenView` regroups existing nodes for
portrait layout, scrolls to focused controls and restores desktop transforms and
traversal order on rotation.

## Testing

- `tests/common/model/` covers hydrogenic moments, harmonics, nodal rays, the
  analytic 1s enclosed probability, seeded incremental sampling, dipole and
  breathing states, hybrid orthogonality, vector closure, Landé factors, field
  caps and oscillator unitarity against direct Hermite products.
- `tests/common/gpu/` checks CPU rendering and quality hysteresis.
  `tests/browser/volume.spec.ts` compares GPU pixels with the CPU reference
  (channel errors below 0.045), including overlays, and exercises startup
  failure and device loss. Use a fresh Vite instance to avoid duplicate modules
  from hot reload. `QUANTUM_CHROME` chooses Chrome. `QUANTUM_REQUIRE_GPU=1`
  makes unavailable GPU comparisons fail instead of skipping them.
- Browser specs also compare coherent phases and oscillator bases, exercise the
  angular and Zeeman controls and check permalink reset, summaries and portrait
  navigation. `tests/browser/final-review.spec.ts` checks supersession under CPU
  throttling. Capture displayed colours before reading the renderer bitmap.
