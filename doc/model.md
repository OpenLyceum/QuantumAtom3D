# Quantum Atom 3D — Model

The five screens connect stationary states, interference and energy splitting.
See the [implementation notes](implementation-notes.md) for the rendering and numerical checks.

## Overview

**Orbitals** shows the density and phase of an electron bound to a point nucleus.
**Superposition** mixes these states and tracks mean position. **Angular Momentum**
compares quantized projections with and without spin. **Zeeman** resolves optical
lines in a magnetic field. **3D Oscillator** lets students switch bases within
a degenerate shell and compare its state count with hydrogen's.

## Quantities and units

Hydrogenic calculations use Hartree atomic units, with $\hbar=m_e=e=4\pi\epsilon_0=1$.

| Quantity | Range or conversion |
|---|---|
| Nuclear charge $Z$ | 1–6, initially 1 |
| Hydrogenic quantum numbers | $1\le n\le5$, $0\le l<n$, $-l\le m\le l$ |
| Length | $a_0\approx52.918$ pm, displayed in $a_0$ by default |
| Energy | $E_h\approx27.2114$ eV |
| Time | $\hbar/E_h\approx0.024189$ fs |
| Magnetic field | Displayed in T, with $\mu_B\approx5.78838\times10^{-5}$ eV/T |
| Oscillator length and energy | $\sqrt{\hbar/(m\omega)}$ and $\hbar\omega$ |

Switching to pm rescales lengths and radial tick labels. Squared lengths use the
square of the conversion factor. Radial density stays in atomic units.

## Orbitals

The initial state is $2p_z$ in the complex basis, $(n,l,m)=(2,1,0)$. For distance
$r$ in Bohr radii, the separated solution is

$$
\psi_{nlm}=R_{nl}(r)Y_{lm}(\theta,\phi),\qquad E_n=-Z^2/(2n^2),
$$
$$
R_{nl}=C\,\rho^l e^{-\rho/2}L_{n-l-1}^{(2l+1)}(\rho),\qquad
\rho=2Zr/n,\qquad \int_0^\infty |R_{nl}|^2 r^2\,dr=1.
$$

The harmonics use the Condon–Shortley phase. For $u=|m|>0$, positive and negative
labels in the real basis select cosine and sine combinations respectively,

$$
\frac{Y_{l,-u}+(-1)^uY_{lu}}{\sqrt2},\qquad
\frac{i[Y_{l,-u}-(-1)^uY_{lu}]}{\sqrt2}.
$$

These labels distinguish orientations. A real combination generally has no definite
$L_z$. There are $n-l-1$ radial nodal spheres and $l-|m|$ polar zeros (cones or the
equatorial plane). The real combinations add $|m|$ planes through the axis. A complex
harmonic instead winds in phase by $2\pi m$ around the axis and vanishes there for
nonzero $m$.

The probability in a thin shell is $P(r)\,dr=r^2|R_{nl}|^2\,dr$. The most probable
radius is found numerically. The moments are exact,

$$
\langle r\rangle=\frac{3n^2-l(l+1)}{2Z},\qquad
\langle r^2\rangle=\frac{n^2[5n^2+1-3l(l+1)]}{2Z^2}.
$$

The rms radius is $\sqrt{\langle r^2\rangle}$. At zero zoom the view fits the radius
containing 99% of the corresponding **hydrogen** state. Each zoom step magnifies by
$\sqrt2$. Increasing $Z$ therefore visibly shrinks the orbital.

The cross-section samples an xy, xz or yz plane, initially xz through the origin.
The angular plot uses azimuths $\phi$ and $\phi+\pi$ for opposite halves. Its radius
shows density per solid angle relative to the section maximum, without a $\sin\theta$
integration weight. A wholly nodal section collapses to the origin.

## Superposition

Mix 1–6 rows with magnitudes from 0 to 1 and phases from $-\pi$ to $\pi$.
Identical basis states combine before normalization. Complete cancellation leaves
no state. The initial mixture has equal amplitudes for 1s and $2p_z$.

$$
\psi(t)=\sum_k c_k\psi_k e^{-i(E_k-E_1)t/\hbar},\qquad \sum_k|c_k|^2=1,
$$

where $E_1$ denotes the first surviving term's energy. Removing a common phase
keeps the sp, sp² and sp³ hybrids stationary even in phase colour, since every
component has $n=2$. Playback advances 0.25–12 atomic time units per second,
initially 4.

The readout uses the first two surviving terms for the beat period $h/|\Delta E|$,
frequency and equivalent wavelength $hc/|\Delta E|$ when their energies differ.
Other pairs may beat even when that pair is degenerate. The electric-dipole
status distinguishes axial polarization ($\Delta l=\pm1$, $\Delta m=0$, where
$\langle z\rangle(t)$ oscillates) from transverse $xy$ polarization
($\Delta l=\pm1$, $|\Delta m|=1$, where the dipole rotates in the $xy$ plane and
$\langle z\rangle=0$). Only equal $l,m$ contribute to $\langle r\rangle$, so 1s
and 2s can produce radial breathing without a moving mean $z$ position.

## Angular Momentum

Initially $l=1,m=0$ with spin off. For $l=0,\ldots,4$ the illustration has
length $\sqrt{l(l+1)}\hbar$, height $m\hbar$ and transverse length
$\sqrt{l(l+1)-m^2}\hbar$. The uncoupled uncertainty product is
$\Delta L_x\Delta L_y=[l(l+1)-m^2]\hbar^2/2\ge |m|\hbar^2/2$.

With $s=1/2$, $j=l+1/2$ or, for $l>0$, $l-1/2$. The triangle
$\mathbf L+\mathbf S=\mathbf J$ preserves
$\mathbf L\cdot\mathbf J=[j(j+1)+l(l+1)-s(s+1)]\hbar^2/2$.
The polar plot sums the densities for $m_l=m_j\mp1/2$ weighted by their
Clebsch–Gordan probabilities. The uncoupled uncertainty product no longer applies.

## Zeeman

Choose Hα ($3\to2$) or Lyman-α ($2\to1$). The initial view is Hα perpendicular
to the field in normal mode at half of its 1 T maximum. Normal mode ignores spin
and shifts each level by $\mu_B Bm_l$.

Anomalous mode uses Dirac–Coulomb binding energies. With $k=j+1/2$,
$d=k-\sqrt{k^2-(Z\alpha)^2}$ and $s=1/2$, the energy and Landé factor are

$$
E_{nj}=\frac{E_h}{\alpha^2}\left[\left(1+\frac{(Z\alpha)^2}{(n-d)^2}\right)^{-1/2}-1\right],
\qquad
g_j=1+\frac{j(j+1)+s(s+1)-l(l+1)}{2j(j+1)}.
$$

The shift is $g_j\mu_B Bm_j$. The field cap keeps the largest absolute shift at
or below 5% of the smallest fine-structure separation between different $j$ at the
same $n,l$ in either shell. It varies with series and approximately as $Z^4$.
The physical precession period follows $\omega_L=g\mu_B B/\hbar$ with $g=1$
in normal mode.

Allowed lines have $\Delta l=\pm1$ and, with spin, $\Delta j=0,\pm1$.
For emission $q=m_{\rm upper}-m_{\rm lower}=0,\pm1$ labels π and σ±.
Looking along the field removes π. The level diagram magnifies the splitting
within groups and follows the selected upper sublevel. The wavelength spectrum
includes all allowed lines for the viewing direction, without intensities. In
anomalous mode each fine-structure line has its own panel, centred on its
zero-field wavelength. All panels share one magnified scale, printed below them,
because the capped shifts are invisible on an axis spanning the fine structure.

## 3D Oscillator

The initial shell is $N=1$ in the Cartesian basis. For $N=0,\ldots,4$,

$$
E=(N+3/2)\hbar\omega,\qquad N=n_x+n_y+n_z=2n_r+l.
$$

Cartesian states are products of Hermite functions. In reduced coordinates the
spherical radial factor is
$\sqrt{2n_r!/\Gamma(n_r+l+3/2)}\,r^l L_{n_r}^{(l+1/2)}(r^2)e^{-r^2/2}$.
The allowed $l$ decrease from $N$ in steps of two. Both bases give
$(N+1)(N+2)/2$ states, compared with hydrogen's $n^2$, excluding spin.
Matrix cells show squared overlap magnitudes. The selected coefficient is
$\langle\mathrm{Cartesian}|\mathrm{spherical}\rangle$. Its complex conjugate
expands the Cartesian state in the spherical basis.

## Simplifications and assumptions

- The nucleus has infinite mass. The displayed orbitals are nonrelativistic.
  Only anomalous Zeeman energies include fine structure. Hyperfine structure,
  Lamb shifts, anomalous magnetic moments, quadratic shifts and the Paschen–Back
  regime are outside the model.
- Precession diagrams are schematic. Components cannot be read as simultaneous
  measurements. The closed superposition emits no radiation.
- Dots sample probability and do not trace trajectories. Surface thresholds
  approximate a fraction of probability on a finite grid, 90% by default and
  optionally 95% on Orbitals. During playback stochastic samples and surfaces
  can lag the current phase. Brightness is scaled for visibility.

## References

- Griffiths and Schroeter, *Introduction to Quantum Mechanics*, 3rd ed.
- Bransden and Joachain, *Physics of Atoms and Molecules*, 2nd ed.
- NIST, *Digital Library of Mathematical Functions*, chapters 14 and 18, and
  [Zeeman effect](https://www.nist.gov/pml/atomic-spectroscopy-compendium-basic-ideas-notation-data-and-formulas/atomic-spectroscopy-zeeman).
- [MIT hydrogen fine structure](https://ocw.mit.edu/courses/8-06-quantum-physics-iii-spring-2018/439fc15f7ed10dd76c69dc3f7fea600e_MIT8_06S18ch2.pdf)
  and [University of Virginia oscillator notes](https://galileo.phys.virginia.edu/classes/252/SHO/SHO.html).
- CODATA 2018 conversions as recorded in `AtomicUnits.ts`.
