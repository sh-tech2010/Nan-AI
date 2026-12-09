/**
 * Nan AI Chapters, Formulas & Worked Illustrations Engine (100% Local)
 * Covers 61 core chapters across Physics, Mathematics, Chemistry, Biology,
 * Economics, Accountancy, Computer Science, and History & Geography.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.AIChaptersKnowledge = factory();
  }
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const CHAPTERS = [
    // ================= 1. PHYSICS: CLASS 10 (5 CHAPTERS) =================
    {
      id: 'phys_c10_light',
      classLevel: 'Class 10',
      subject: 'Physics',
      chapter: 'Light – Reflection and Refraction',
      keywords: ['light reflection and refraction', 'spherical mirrors', 'mirror formula', 'refraction', 'snells law', 'power of lens', 'concave convex'],
      overview: 'Class 10 Light – Reflection and Refraction covers laws of reflection, image formation by concave/convex mirrors, refraction through glass slabs, Snell’s law, lens formula, and dioptre power of lenses.',
      formulas: [
        { name: 'Mirror & Radius Relation', expr: 'f = R / 2', vars: 'f = focal length, R = radius of curvature' },
        { name: 'Mirror Formula', expr: '1/f = 1/v + 1/u', vars: 'u = object distance, v = image distance' },
        { name: 'Mirror Magnification', expr: 'm = hᵢ / hₒ = -v / u', vars: 'Negative m = real & inverted; Positive m = virtual & erect' },
        { name: 'Snell’s Law & Refractive Index', expr: 'n = c / v  |  n₁ sin i = n₂ sin r', vars: 'c = 3×10⁸ m/s' },
        { name: 'Lens Formula & Power', expr: '1/f = 1/v - 1/u  |  P = 1 / f (in meters)', vars: 'Power unit = Dioptre (D)' },
      ],
      illustrations: [
        {
          title: 'Concave Mirror Image Position & Magnification',
          given: 'An object is placed at u = -30 cm in front of a concave mirror of f = -15 cm. Find v and m.',
          steps: [
            '1/v = 1/f - 1/u = 1/(-15) - 1/(-30) = -1/15 + 1/30 = -1/30',
            'v = -30 cm; Magnification m = -v/u = -(-30)/(-30) = -1',
          ],
          answer: 'v = -30 cm (real, inverted, same size).',
        },
      ],
    },
    {
      id: 'phys_c10_human_eye',
      classLevel: 'Class 10',
      subject: 'Physics',
      chapter: 'The Human Eye and the Colourful World',
      keywords: ['human eye and colourful world', 'myopia', 'hypermetropia', 'presbyopia', 'dispersion', 'prism', 'atmospheric refraction', 'scattering of light'],
      overview: 'Class 10 The Human Eye and the Colourful World explains eye accommodation, vision defects (myopia, hypermetropia, presbyopia) and their lens corrections, prism dispersion, rainbows, twinkling of stars, and Rayleigh scattering.',
      formulas: [
        { name: 'Myopia Correction Power', expr: 'P = 1 / (-far point in meters)', vars: 'Corrected using concave (diverging) lens' },
        { name: 'Hypermetropia Correction', expr: '1/f = 1/v - 1/u (u = -0.25 m, v = -near point)', vars: 'Corrected using convex (converging) lens' },
        { name: 'Prism Deviation', expr: 'A + δ = i + e', vars: 'A = prism angle, δ = angle of deviation' },
      ],
      illustrations: [
        {
          title: 'Corrective Lens for a Myopic Eye',
          given: 'A student cannot see clearly beyond 2 m (far point = -2 m). Find lens power.',
          steps: [
            'Use concave lens with focal length f = -2 m',
            'Power P = 1 / f = 1 / (-2) = -0.5 D',
          ],
          answer: 'Concave lens of power -0.5 D.',
        },
      ],
    },
    {
      id: 'phys_c10_electricity',
      classLevel: 'Class 10',
      subject: 'Physics',
      chapter: 'Electricity',
      keywords: ['class 10 electricity', 'electricity chapter', 'electric current', 'ohms law', 'resistivity', 'joules law of heating', 'commercial unit kwh'],
      overview: 'Class 10 Electricity covers electric charge and current, potential difference, Ohm’s law, resistance and resistivity, series/parallel resistor networks, Joule’s heating effect, and electrical power/energy (kWh).',
      formulas: [
        { name: 'Current & Potential Difference', expr: 'I = Q / t  |  V = W / Q', vars: '1 A = 1 C/s, 1 V = 1 J/C' },
        { name: 'Ohm’s Law & Resistivity', expr: 'V = I R  |  R = ρ (L / A)', vars: 'ρ = resistivity (Ω·m)' },
        { name: 'Series & Parallel Resistors', expr: 'R_s = R₁ + R₂  |  1/R_p = 1/R₁ + 1/R₂', vars: 'Equivalent resistance' },
        { name: 'Joule Heating & Power', expr: 'H = I² R t = V I t  |  P = V I = I² R = V² / R', vars: '1 kWh = 3.6×10⁶ J' },
      ],
      illustrations: [
        {
          title: 'Electric Iron Power & Energy Cost',
          given: 'An iron rated 1000 W runs for 2 hours daily for 30 days. Find energy in kWh.',
          steps: [
            'Power P = 1000 W = 1 kW; Total time t = 2 × 30 = 60 hours',
            'Energy = P × t = 1 kW × 60 h = 60 kWh (units)',
          ],
          answer: '60 kWh (2.16×10⁸ J).',
        },
      ],
    },
    {
      id: 'phys_c10_magnetic_effects',
      classLevel: 'Class 10',
      subject: 'Physics',
      chapter: 'Magnetic Effects of Electric Current',
      keywords: ['magnetic effects of electric current', 'right hand thumb rule', 'solenoid', 'flemings left hand rule', 'domestic electric circuits', 'fuse'],
      overview: 'Class 10 Magnetic Effects of Electric Current covers magnetic field lines around straight conductors, circular loops, and solenoids, Fleming’s left-hand rule for force on a conductor, AC vs DC, and domestic circuit safety (earthing, fuse, MCB).',
      formulas: [
        { name: 'Force on Current-Carrying Conductor', expr: 'F = B I L sinθ', vars: 'Max force at θ = 90° (Fleming’s Left-Hand Rule)' },
        { name: 'Right-Hand Thumb Rule', expr: 'Thumb = Current (I), Curled Fingers = Magnetic Field (B)', vars: 'Direction of concentric field lines' },
      ],
      illustrations: [
        {
          title: 'Choosing Safe Fuse Rating',
          given: 'A 2.2 kW heater operates on a 220 V domestic line. Find current and suitable fuse.',
          steps: [
            'I = P / V = 2200 / 220 = 10 A',
            'Fuse rating should be slightly above 10 A (e.g., 15 A fuse).',
          ],
          answer: 'Current = 10 A; use a 15 A fuse.',
        },
      ],
    },
    {
      id: 'phys_c10_sources_of_energy',
      classLevel: 'Class 10',
      subject: 'Physics',
      chapter: 'Sources of Energy',
      keywords: ['sources of energy', 'conventional non conventional energy', 'solar energy', 'wind energy', 'biogas', 'geothermal', 'nuclear energy'],
      overview: 'Class 10 Sources of Energy (note: often excluded from main board exam weightage for 2026–27) compares conventional sources (fossil fuels, thermal/hydro power) with non-conventional renewables (solar, wind, tidal, geothermal, biomass) and nuclear energy.',
      formulas: [
        { name: 'Wind / Hydro Power Output', expr: 'P = (1/2) ρ A v³ (Wind)  |  P = η ρ g Q h (Hydro)', vars: 'Q = volume flow rate (m³/s), h = head' },
        { name: 'Nuclear Mass-Energy', expr: 'E = Δm c²', vars: 'Energy released from mass defect Δm' },
      ],
      illustrations: [
        {
          title: 'Solar Panel Energy Output',
          given: 'A 2 m² solar panel receives 500 W/m² sunlight at 20% efficiency for 5 hours.',
          steps: [
            'Input power = 2 × 500 = 1000 W; Useful power = 0.20 × 1000 = 200 W = 0.2 kW',
            'Energy in 5 h = 0.2 × 5 = 1 kWh',
          ],
          answer: '1 kWh of electrical energy.',
        },
      ],
    },

    // ================= 2. PHYSICS: CLASS 11 (14 CHAPTERS) =================
    {
      id: 'phys_c11_units',
      classLevel: 'Class 11',
      subject: 'Physics',
      chapter: 'Physical World and Measurement (Units & Measurements)',
      keywords: ['physical world and measurement', 'units and measurements', 'dimensional analysis', 'significant figures', 'si units', 'error analysis'],
      overview: 'Class 11 Physical World and Measurement establishes SI base/derived units, dimensional formulas to check equation homogeneity, significant figures, and propagation of measurement errors.',
      formulas: [
        { name: 'Percentage Error', expr: '% Error = (Δa / a) × 100', vars: 'Δa = absolute error, a = mean value' },
        { name: 'Power Error Rule (Z = AⁿBᵐ/Cᵖ)', expr: 'ΔZ/Z = n(ΔA/A) + m(ΔB/B) + p(ΔC/C)', vars: 'Maximum fractional error' },
        { name: 'Dimensions of Force & Energy', expr: '[F] = [M¹L¹T⁻²]  |  [E] = [M¹L²T⁻²]', vars: 'Dimensional homogeneity check' },
      ],
      illustrations: [
        {
          title: 'Error Propagation in Kinetic Energy',
          given: 'Mass error = 2%, Velocity error = 3%. Find max % error in KE = (1/2)mv².',
          steps: [
            '%ΔKE = 1(%Δm) + 2(%Δv) = 2% + 2(3%) = 8%',
          ],
          answer: '8% maximum error in KE.',
        },
      ],
    },
    {
      id: 'phys_c11_straight_line',
      classLevel: 'Class 11',
      subject: 'Physics',
      chapter: 'Motion in a Straight Line',
      keywords: ['motion in a straight line', '1d kinematics', 'instantaneous velocity', 'equations of motion', 'free fall', 'v-t graph'],
      overview: 'Class 11 Motion in a Straight Line analyzes 1D kinematics using position-time and velocity-time graphs, calculus definitions (v = dx/dt, a = dv/dt), uniformly accelerated motion, and relative velocity in 1D.',
      formulas: [
        { name: 'Instantaneous Velocity & Accel', expr: 'v = dx / dt  |  a = dv / dt = v (dv / dx)', vars: 'Slope of x-t and v-t graphs' },
        { name: 'Kinematic Equations', expr: 'v = u + at  |  s = ut + (1/2)at²  |  v² = u² + 2as', vars: 'Constant acceleration a' },
        { name: 'Distance in nth Second', expr: 'sₙ = u + (a/2)(2n - 1)', vars: 'Displacement during the nth second' },
      ],
      illustrations: [
        {
          title: 'Uniformly Accelerated Car',
          given: 'Starts from rest (u = 0) with a = 4 m/s² for t = 5 s. Find v and s.',
          steps: [
            'v = u + at = 0 + 4(5) = 20 m/s',
            's = ut + (1/2)at² = 0 + 0.5(4)(25) = 50 m',
          ],
          answer: 'v = 20 m/s, s = 50 m.',
        },
      ],
    },
    {
      id: 'phys_c11_plane',
      classLevel: 'Class 11',
      subject: 'Physics',
      chapter: 'Motion in a Plane',
      keywords: ['motion in a plane', '2d motion', 'projectile motion', 'uniform circular motion', 'vector addition', 'centripetal acceleration'],
      overview: 'Class 11 Motion in a Plane covers vector addition/resolution, relative velocity in 2D, parabolic projectile trajectories, and uniform circular motion.',
      formulas: [
        { name: 'Vector Resultant', expr: 'R = √(A² + B² + 2AB cosθ)', vars: 'tanα = (B sinθ)/(A + B cosθ)' },
        { name: 'Projectile Time & Height', expr: 'T = 2u sinθ / g  |  H = u² sin²θ / (2g)', vars: 'θ = launch angle' },
        { name: 'Projectile Range', expr: 'R = u² sin(2θ) / g', vars: 'Max range at θ = 45°' },
        { name: 'Centripetal Acceleration', expr: 'a_c = v² / r = ω² r', vars: 'Directed toward center' },
      ],
      illustrations: [
        {
          title: 'Projectile Range at 45°',
          given: 'Ball thrown at u = 20 m/s at θ = 45° (g = 10 m/s²). Find range R.',
          steps: [
            'R = (20² × sin 90°) / 10 = 400 / 10 = 40 m',
          ],
          answer: 'R = 40 m.',
        },
      ],
    },
    {
      id: 'phys_c11_laws_of_motion',
      classLevel: 'Class 11',
      subject: 'Physics',
      chapter: 'Laws of Motion',
      keywords: ['laws of motion', 'newton laws', 'impulse momentum', 'friction', 'banking of roads', 'free body diagram'],
      overview: 'Class 11 Laws of Motion covers Newton’s three laws, impulse, conservation of linear momentum, static/kinetic friction, and dynamics of circular motion including banked roads.',
      formulas: [
        { name: 'Newton’s Second Law', expr: 'F = m a = dp / dt', vars: 'Impulse J = F Δt = Δp' },
        { name: 'Limiting & Kinetic Friction', expr: 'f_s(max) = μₛ N  |  f_k = μ_k N', vars: 'N = normal reaction' },
        { name: 'Banking of Roads', expr: 'v_max = √(r g (μ + tanθ) / (1 - μ tanθ))', vars: 'Without friction: v = √(rg tanθ)' },
      ],
      illustrations: [
        {
          title: 'Block on Rough Floor',
          given: '10 kg block with μₛ = 0.4, g = 10 m/s². Find minimum horizontal force to move.',
          steps: [
            'N = mg = 100 N → f_max = μₛ N = 0.4 × 100 = 40 N',
          ],
          answer: '40 N.',
        },
      ],
    },
    {
      id: 'phys_c11_work_energy_power',
      classLevel: 'Class 11',
      subject: 'Physics',
      chapter: 'Work, Energy and Power',
      keywords: ['work energy and power', 'work energy theorem', 'spring potential energy', 'collisions', 'elastic inelastic'],
      overview: 'Class 11 Work, Energy and Power covers work by constant/variable forces, Work-Energy theorem, conservative vs non-conservative forces, spring potential energy, power, and 1D/2D collisions.',
      formulas: [
        { name: 'Work & Work-Energy Theorem', expr: 'W = F · d = F d cosθ  |  W_net = ΔKE', vars: 'Variable force: W = ∫ F dx' },
        { name: 'KE & Potential Energy', expr: 'KE = (1/2)mv²  |  PE = mgh  |  U_s = (1/2)kx²', vars: 'Mechanical energy E = KE + PE' },
        { name: 'Power & Collisions', expr: 'P = F · v  |  e = (v₂ - v₁)/(u₁ - u₂)', vars: 'e = 1 elastic, e = 0 perfectly inelastic' },
      ],
      illustrations: [
        {
          title: 'Speed of Falling Stone via Energy Conservation',
          given: '2 kg stone falls from h = 20 m (g = 10 m/s²). Find impact speed.',
          steps: [
            'mgh = (1/2)mv² → v = √(2gh) = √(2 × 10 × 20) = 20 m/s',
          ],
          answer: 'v = 20 m/s (KE = 400 J).',
        },
      ],
    },
    {
      id: 'phys_c11_rotational',
      classLevel: 'Class 11',
      subject: 'Physics',
      chapter: 'System of Particles and Rotational Motion',
      keywords: ['system of particles and rotational motion', 'center of mass', 'torque', 'moment of inertia', 'angular momentum', 'parallel axis theorem'],
      overview: 'Class 11 System of Particles and Rotational Motion covers center of mass, rotational kinematics, torque, moment of inertia (parallel/perpendicular axis theorems), angular momentum conservation, and rolling motion.',
      formulas: [
        { name: 'Center of Mass', expr: 'R_cm = (Σ mᵢ rᵢ) / (Σ mᵢ)', vars: 'Moves as if all mass & external force act there' },
        { name: 'Torque & Angular Momentum', expr: 'τ = r × F = I α  |  L = I ω = r × p', vars: 'Rotational KE = (1/2) I ω²' },
        { name: 'Parallel & Perpendicular Axes', expr: 'I = I_cm + M d²  |  I_z = I_x + I_y', vars: 'Moments of inertia theorems' },
      ],
      illustrations: [
        {
          title: 'Torque on a Wrench',
          given: '50 N force applied perpendicularly at r = 0.3 m. Find torque.',
          steps: [
            'τ = r F sin 90° = 0.3 × 50 = 15 N·m',
          ],
          answer: '15 N·m.',
        },
      ],
    },
    {
      id: 'phys_c11_gravitation',
      classLevel: 'Class 11',
      subject: 'Physics',
      chapter: 'Gravitation',
      keywords: ['gravitation chapter', 'keplers laws', 'universal law of gravitation', 'acceleration due to gravity', 'orbital velocity', 'escape velocity'],
      overview: 'Class 11 Gravitation covers Kepler’s laws of planetary motion, Newton’s universal gravitation, variation of g with altitude/depth, gravitational potential energy, orbital velocity, and escape speed.',
      formulas: [
        { name: 'Universal Gravitation', expr: 'F = G m₁ m₂ / r²', vars: 'G = 6.674×10⁻¹¹ N·m²/kg²' },
        { name: 'Variation of g', expr: 'g_h ≈ g(1 - 2h/R)  |  g_d = g(1 - d/R)', vars: 'h = height, d = depth' },
        { name: 'Orbital & Escape Velocity', expr: 'v_o = √(GM/r)  |  v_e = √(2GM/R) = √2 v_o', vars: 'Earth v_e ≈ 11.2 km/s' },
      ],
      illustrations: [
        {
          title: 'Acceleration Due to Gravity at Depth',
          given: 'Find g at depth d = R/2 (halfway to Earth’s center) if surface g = 9.8 m/s².',
          steps: [
            'g_d = g(1 - d/R) = 9.8(1 - 0.5) = 4.9 m/s²',
          ],
          answer: 'g_d = 4.9 m/s².',
        },
      ],
    },
    {
      id: 'phys_c11_solids',
      classLevel: 'Class 11',
      subject: 'Physics',
      chapter: 'Mechanical Properties of Solids',
      keywords: ['mechanical properties of solids', 'stress strain', 'hookes law', 'youngs modulus', 'bulk modulus', 'poissons ratio'],
      overview: 'Class 11 Mechanical Properties of Solids explains elastic behavior, stress-strain curves, Hooke’s law, Young’s/Shear/Bulk moduli, Poisson’s ratio, and elastic potential energy in a stretched wire.',
      formulas: [
        { name: 'Stress & Strain', expr: 'Stress = F / A  |  Strain = ΔL / L', vars: 'Unit of stress = N/m² (Pa)' },
        { name: 'Young’s Modulus', expr: 'Y = (F / A) / (ΔL / L) = (F L) / (A ΔL)', vars: 'Measures tensile stiffness' },
        { name: 'Elastic Energy Density', expr: 'u = (1/2) × Stress × Strain = (1/2) Y (Strain)²', vars: 'Energy per unit volume' },
      ],
      illustrations: [
        {
          title: 'Elongation of a Steel Wire',
          given: 'L = 2 m, A = 10⁻⁶ m², F = 100 N, Y = 2×10¹¹ N/m². Find ΔL.',
          steps: [
            'ΔL = (F L) / (A Y) = (100 × 2) / (10⁻⁶ × 2×10¹¹) = 200 / 2×10⁵ = 10⁻³ m',
          ],
          answer: 'ΔL = 1 mm.',
        },
      ],
    },
    {
      id: 'phys_c11_fluids',
      classLevel: 'Class 11',
      subject: 'Physics',
      chapter: 'Mechanical Properties of Fluids',
      keywords: ['mechanical properties of fluids', 'pascals law', 'bernoullis principle', 'viscosity', 'stokes law', 'surface tension', 'capillary rise'],
      overview: 'Class 11 Mechanical Properties of Fluids covers hydrostatic pressure, Pascal’s law, Archimedes’ buoyancy, equation of continuity, Bernoulli’s theorem, viscosity/Stokes’ law, and surface tension/capillarity.',
      formulas: [
        { name: 'Fluid Pressure & Continuity', expr: 'P = P₀ + ρ g h  |  A₁ v₁ = A₂ v₂', vars: 'Incompressible steady flow' },
        { name: 'Bernoulli’s Equation', expr: 'P + (1/2)ρv² + ρgh = constant', vars: 'Conservation of energy in fluid flow' },
        { name: 'Terminal Velocity & Capillary Rise', expr: 'v_t = 2r²(ρ - σ)g / (9η)  |  h = 2T cosθ / (r ρ g)', vars: 'η = viscosity, T = surface tension' },
      ],
      illustrations: [
        {
          title: 'Continuity Equation in a Pipe',
          given: 'Water flows at 2 m/s through area A₁ = 4 cm² into narrower A₂ = 1 cm². Find v₂.',
          steps: [
            'A₁ v₁ = A₂ v₂ → 4 × 2 = 1 × v₂ → v₂ = 8 m/s',
          ],
          answer: 'v₂ = 8 m/s.',
        },
      ],
    },
    {
      id: 'phys_c11_thermal',
      classLevel: 'Class 11',
      subject: 'Physics',
      chapter: 'Thermal Properties of Matter',
      keywords: ['thermal properties of matter', 'thermal expansion', 'calorimetry', 'latent heat', 'conduction', 'stefans law', 'newtons law of cooling'],
      overview: 'Class 11 Thermal Properties of Matter covers temperature scales, linear/area/volume thermal expansion, specific & latent heat, calorimetry, and heat transfer (conduction, convection, Stefan’s radiation, Newton’s cooling).',
      formulas: [
        { name: 'Thermal Expansion', expr: 'ΔL = α L ΔT  |  γ = 3α, β = 2α', vars: 'α = linear expansion coefficient' },
        { name: 'Calorimetry & Latent Heat', expr: 'Q = m c ΔT  |  Q = m L', vars: 'L = latent heat of fusion/vaporization' },
        { name: 'Conduction & Stefan’s Law', expr: 'dQ/dt = k A ΔT / L  |  E = e σ T⁴', vars: 'σ = 5.67×10⁻⁸ W/(m²·K⁴)' },
      ],
      illustrations: [
        {
          title: 'Heat Needed to Warm Water',
          given: '2 kg water (c = 4186 J/kg·K) heated from 20°C to 70°C. Find Q.',
          steps: [
            'Q = m c ΔT = 2 × 4186 × (70 - 20) = 2 × 4186 × 50 = 418,600 J',
          ],
          answer: '418.6 kJ.',
        },
      ],
    },
    {
      id: 'phys_c11_thermodynamics',
      classLevel: 'Class 11',
      subject: 'Physics',
      chapter: 'Thermodynamics',
      keywords: ['class 11 thermodynamics', 'first law of thermodynamics', 'isothermal adiabatic', 'mayers relation', 'carnot engine', 'second law'],
      overview: 'Class 11 Thermodynamics covers thermal equilibrium (Zeroth law), First law (ΔQ = ΔU + ΔW), isothermal/adiabatic/isobaric/isochoric processes, Cp - Cv = R, and Second law / Carnot heat engines.',
      formulas: [
        { name: 'First Law & Work', expr: 'ΔQ = ΔU + P ΔV', vars: 'Isothermal: ΔU = 0, W = nRT ln(V₂/V₁)' },
        { name: 'Adiabatic & Mayer’s Relation', expr: 'PV^γ = const  |  C_p - C_v = R', vars: 'γ = C_p / C_v' },
        { name: 'Carnot Efficiency', expr: 'η = 1 - (T₂ / T₁)', vars: 'T₁ = source (K), T₂ = sink (K)' },
      ],
      illustrations: [
        {
          title: 'Carnot Engine Efficiency',
          given: 'Source T₁ = 600 K, Sink T₂ = 300 K. Find max efficiency.',
          steps: [
            'η = 1 - (300 / 600) = 0.5 = 50%',
          ],
          answer: '50%.',
        },
      ],
    },
    {
      id: 'phys_c11_kinetic_theory',
      classLevel: 'Class 11',
      subject: 'Physics',
      chapter: 'Kinetic Theory',
      keywords: ['kinetic theory of gases', 'ideal gas pressure', 'rms speed', 'degrees of freedom', 'equipartition of energy', 'mean free path'],
      overview: 'Class 11 Kinetic Theory derives ideal gas pressure from molecular collisions, relates temperature to average kinetic energy, and computes RMS speed, degrees of freedom, and mean free path.',
      formulas: [
        { name: 'Kinetic Gas Pressure', expr: 'P = (1/3) ρ v_rms²', vars: 'PV = (1/3) N m v_rms²' },
        { name: 'RMS Speed & Avg KE', expr: 'v_rms = √(3RT / M)  |  KE_avg = (3/2) k_B T', vars: 'k_B = 1.38×10⁻²³ J/K' },
        { name: 'Equipartition & Mean Free Path', expr: 'U = (f/2) n R T  |  λ = 1 / (√2 π d² n)', vars: 'f = degrees of freedom (3 mono, 5 diatomic)' },
      ],
      illustrations: [
        {
          title: 'Effect of Quadrupling Temperature on v_rms',
          given: 'An ideal gas is heated from 300 K to 1200 K. How does v_rms change?',
          steps: [
            'v_rms ∝ √T → v₂ / v₁ = √(1200 / 300) = √4 = 2',
          ],
          answer: 'v_rms doubles.',
        },
      ],
    },
    {
      id: 'phys_c11_oscillations',
      classLevel: 'Class 11',
      subject: 'Physics',
      chapter: 'Oscillations',
      keywords: ['oscillations chapter', 'simple harmonic motion', 'shm', 'simple pendulum', 'spring oscillations', 'shm energy'],
      overview: 'Class 11 Oscillations studies periodic restoring motion (SHM: a = -ω²x), velocity/acceleration phase relations, total mechanical energy in SHM, spring-mass systems, and the simple pendulum.',
      formulas: [
        { name: 'SHM Displacement & Velocity', expr: 'x = A sin(ωt + φ)  |  v = ω √(A² - x²)', vars: 'a = -ω² x' },
        { name: 'SHM Total Energy', expr: 'E = (1/2) m ω² A² = (1/2) k A²', vars: 'Constant in undamped SHM' },
        { name: 'Pendulum & Spring Periods', expr: 'T = 2π √(L / g)  |  T = 2π √(m / k)', vars: 'Independent of small amplitude' },
      ],
      illustrations: [
        {
          title: 'Max Speed in SHM',
          given: 'Amplitude A = 0.1 m, angular frequency ω = 10 rad/s. Find v_max.',
          steps: [
            'v_max = ω A = 10 × 0.1 = 1 m/s',
          ],
          answer: 'v_max = 1 m/s.',
        },
      ],
    },
    {
      id: 'phys_c11_waves',
      classLevel: 'Class 11',
      subject: 'Physics',
      chapter: 'Waves',
      keywords: ['waves chapter', 'transverse longitudinal waves', 'standing waves', 'organ pipes', 'beats', 'doppler effect'],
      overview: 'Class 11 Waves covers progressive wave equations, speed of transverse waves on a string and sound in gases (Laplace correction), standing waves in strings/organ pipes, and beats.',
      formulas: [
        { name: 'Progressive Wave & Speed', expr: 'y = A sin(kx - ωt)  |  v = f λ = √(T / μ)', vars: 'k = 2π/λ, μ = mass/length' },
        { name: 'Speed of Sound (Laplace)', expr: 'v = √(γ P / ρ) = √(γ R T / M)', vars: 'γ = Cp / Cv' },
        { name: 'Organ Pipes & Beats', expr: 'f_closed = v/(4L)  |  f_open = v/(2L)  |  f_beat = |f₁ - f₂|', vars: 'Fundamental frequencies' },
      ],
      illustrations: [
        {
          title: 'Beat Frequency of Two Tuning Forks',
          given: 'Two forks have frequencies f₁ = 256 Hz and f₂ = 260 Hz. Find beat frequency.',
          steps: [
            'f_beat = |f₁ - f₂| = |256 - 260| = 4 Hz',
          ],
          answer: '4 beats per second.',
        },
      ],
    },

    // ================= 3. PHYSICS: CLASS 12 (14 CHAPTERS) =================
    {
      id: 'phys_c12_charges_fields',
      classLevel: 'Class 12',
      subject: 'Physics',
      chapter: 'Electric Charges and Fields',
      keywords: ['electric charges and fields', 'coulombs law', 'electric field', 'electric dipole', 'gauss law', 'electric flux'],
      overview: 'Class 12 Electric Charges and Fields covers charge quantization, Coulomb’s law, electric field lines, electric dipole torque/field, electric flux, and Gauss’s law applications.',
      formulas: [
        { name: 'Quantization & Coulomb’s Law', expr: 'q = ±n e  |  F = (1 / 4πε₀) (q₁q₂ / r²)', vars: '1/(4πε₀) = 9×10⁹ N·m²/C²' },
        { name: 'Electric Field & Dipole', expr: 'E = F / q = kq / r²  |  τ = p × E = pE sinθ', vars: 'Dipole p = q × 2a' },
        { name: 'Gauss’s Law', expr: 'Φ_E = ∮ E · dA = q_enclosed / ε₀', vars: 'ε₀ = 8.854×10⁻¹² C²/(N·m²)' },
      ],
      illustrations: [
        {
          title: 'Force Between Two 1 μC Charges',
          given: 'q₁ = q₂ = 1 μC = 10⁻⁶ C separated by r = 0.3 m in air.',
          steps: [
            'F = (9×10⁹ × 10⁻⁶ × 10⁻⁶) / (0.3)² = 9×10⁻³ / 0.09 = 0.1 N',
          ],
          answer: 'F = 0.1 N (repulsive).',
        },
      ],
    },
    {
      id: 'phys_c12_potential_capacitance',
      classLevel: 'Class 12',
      subject: 'Physics',
      chapter: 'Electrostatic Potential and Capacitance',
      keywords: ['electrostatic potential and capacitance', 'electric potential', 'equipotential', 'capacitor', 'parallel plate capacitor', 'dielectric'],
      overview: 'Class 12 Electrostatic Potential and Capacitance defines electric potential (V), potential energy of charge systems, equipotential surfaces, parallel-plate capacitors, dielectrics, and series/parallel combinations.',
      formulas: [
        { name: 'Electric Potential & Field', expr: 'V = kq / r  |  E = -dV / dr', vars: 'Work W = q ΔV' },
        { name: 'Parallel-Plate Capacitor', expr: 'C = K ε₀ A / d', vars: 'K = dielectric constant' },
        { name: 'Capacitor Combinations & Energy', expr: 'C_p = C₁ + C₂  |  1/C_s = 1/C₁ + 1/C₂  |  U = (1/2) C V²', vars: 'Energy stored in E-field' },
      ],
      illustrations: [
        {
          title: 'Energy Stored in a Capacitor',
          given: 'A 10 μF capacitor is charged to V = 100 V. Find stored energy U.',
          steps: [
            'U = (1/2) C V² = 0.5 × (10×10⁻⁶) × 100² = 0.05 J',
          ],
          answer: 'U = 0.05 J.',
        },
      ],
    },
    {
      id: 'phys_c12_current_electricity',
      classLevel: 'Class 12',
      subject: 'Physics',
      chapter: 'Current Electricity',
      keywords: ['current electricity', 'drift velocity', 'mobility', 'kirchhoffs laws', 'wheatstone bridge', 'internal resistance', 'emf'],
      overview: 'Class 12 Current Electricity connects microscopic drift velocity to Ohm’s law, temperature dependence of resistivity, cell EMF & internal resistance, Kirchhoff’s junction/loop rules, and Wheatstone bridge.',
      formulas: [
        { name: 'Drift Velocity & Current', expr: 'I = n e A v_d  |  v_d = (e E / m) τ', vars: 'n = electron density, τ = relaxation time' },
        { name: 'Cell EMF & Terminal Voltage', expr: 'V = ε - I r  |  I = ε / (R + r)', vars: 'r = internal resistance' },
        { name: 'Balanced Wheatstone Bridge', expr: 'R₁ / R₂ = R₃ / R₄', vars: 'Zero current through galvanometer' },
      ],
      illustrations: [
        {
          title: 'Terminal Voltage of a Cell',
          given: 'Cell EMF ε = 12 V, internal resistance r = 1 Ω, connected to R = 5 Ω.',
          steps: [
            'I = ε / (R + r) = 12 / (5 + 1) = 2 A',
            'Terminal voltage V = ε - Ir = 12 - 2(1) = 10 V',
          ],
          answer: 'I = 2 A, V = 10 V.',
        },
      ],
    },
    {
      id: 'phys_c12_moving_charges',
      classLevel: 'Class 12',
      subject: 'Physics',
      chapter: 'Moving Charges and Magnetism',
      keywords: ['moving charges and magnetism', 'biot savart law', 'amperes circuital law', 'lorentz force', 'cyclotron', 'galvanometer ammeter voltmeter'],
      overview: 'Class 12 Moving Charges and Magnetism covers Lorentz force, circular/helical paths in magnetic fields, Biot–Savart law, Ampere’s circuital law (wire, solenoid), force between parallel currents, and moving-coil galvanometer conversions.',
      formulas: [
        { name: 'Lorentz & Magnetic Force', expr: 'F = q(E + v × B)  |  r = mv / (qB)', vars: 'Cyclotron freq f = qB / (2πm)' },
        { name: 'Biot–Savart & Solenoid Field', expr: 'B_wire = μ₀I / (2πr)  |  B_solenoid = μ₀ n I', vars: 'μ₀ = 4π×10⁻⁷ T·m/A' },
        { name: 'Force Between Parallel Wires', expr: 'F / L = (μ₀ I₁ I₂) / (2π d)', vars: 'Attract if same direction' },
      ],
      illustrations: [
        {
          title: 'Magnetic Field Inside a Solenoid',
          given: 'Solenoid has n = 1000 turns/m carrying I = 2 A. Find B.',
          steps: [
            'B = μ₀ n I = (4π×10⁻⁷) × 1000 × 2 = 8π×10⁻⁴ T ≈ 2.51×10⁻³ T',
          ],
          answer: 'B ≈ 2.51 mT.',
        },
      ],
    },
    {
      id: 'phys_c12_magnetism_matter',
      classLevel: 'Class 12',
      subject: 'Physics',
      chapter: 'Magnetism and Matter',
      keywords: ['magnetism and matter', 'bar magnet', 'magnetic dipole', 'gauss law for magnetism', 'diamagnetic paramagnetic ferromagnetic', 'curies law'],
      overview: 'Class 12 Magnetism and Matter studies bar magnets as magnetic dipoles, Gauss’s law for magnetism (no monopoles), magnetization/susceptibility, and diamagnetic, paramagnetic, and ferromagnetic materials.',
      formulas: [
        { name: 'Magnetic Dipole Torque & Energy', expr: 'τ = m B sinθ  |  U = -m B cosθ', vars: 'm = magnetic dipole moment (A·m²)' },
        { name: 'Gauss’s Law for Magnetism', expr: '∮ B · dA = 0', vars: 'Net magnetic flux through closed surface is zero' },
        { name: 'Susceptibility & Permeability', expr: 'μ_r = 1 + χ  |  B = μ₀(H + M)', vars: 'χ < 0 dia, χ > 0 para, χ >> 1 ferro' },
      ],
      illustrations: [
        {
          title: 'Torque on a Bar Magnet in Uniform Field',
          given: 'Magnetic moment m = 2 A·m² at 30° to B = 0.5 T. Find torque.',
          steps: [
            'τ = m B sin 30° = 2 × 0.5 × 0.5 = 0.5 N·m',
          ],
          answer: 'τ = 0.5 N·m.',
        },
      ],
    },
    {
      id: 'phys_c12_emi',
      classLevel: 'Class 12',
      subject: 'Physics',
      chapter: 'Electromagnetic Induction',
      keywords: ['electromagnetic induction', 'faradays law', 'lenzs law', 'motional emf', 'self inductance', 'mutual inductance'],
      overview: 'Class 12 Electromagnetic Induction explains how changing magnetic flux induces EMF (Faraday’s & Lenz’s laws), motional EMF in moving rods, eddy currents, and self/mutual inductance.',
      formulas: [
        { name: 'Faraday’s & Lenz’s Law', expr: 'ε = -N (dΦ_B / dt)', vars: 'Φ_B = B A cosθ' },
        { name: 'Motional EMF', expr: 'ε = B l v', vars: 'Conductor of length l moving at v ⊥ B' },
        { name: 'Self-Inductance & Energy', expr: 'ε = -L (dI/dt)  |  U = (1/2) L I²', vars: 'L measured in Henry (H)' },
      ],
      illustrations: [
        {
          title: 'Energy Stored in an Inductor',
          given: 'A 4 H inductor carries I = 3 A. Find stored magnetic energy.',
          steps: [
            'U = (1/2) L I² = 0.5 × 4 × 3² = 18 J',
          ],
          answer: 'U = 18 J.',
        },
      ],
    },
    {
      id: 'phys_c12_ac',
      classLevel: 'Class 12',
      subject: 'Physics',
      chapter: 'Alternating Current',
      keywords: ['alternating current', 'ac circuits', 'rms current', 'lcr circuit', 'impedance', 'resonance', 'power factor', 'transformer'],
      overview: 'Class 12 Alternating Current analyzes sinusoidal voltage/current (RMS values), inductive/capacitive reactance, series LCR impedance, resonance, AC power factor, and transformers.',
      formulas: [
        { name: 'RMS Values', expr: 'V_rms = V₀ / √2  |  I_rms = I₀ / √2', vars: 'Domestic 220 V is RMS (V₀ ≈ 311 V)' },
        { name: 'Reactances & LCR Impedance', expr: 'X_L = ωL  |  X_C = 1/(ωC)  |  Z = √(R² + (X_L - X_C)²)', vars: 'Resonance when X_L = X_C → f₀ = 1/(2π√(LC))' },
        { name: 'AC Power & Transformer', expr: 'P = V_rms I_rms cosφ (cosφ = R/Z)  |  V_s/V_p = N_s/N_p', vars: 'cosφ = power factor' },
      ],
      illustrations: [
        {
          title: 'Series LCR Impedance & Current',
          given: 'R = 30 Ω, X_L = 80 Ω, X_C = 40 Ω across 100 V AC. Find Z and I.',
          steps: [
            'Z = √(30² + (80 - 40)²) = √(900 + 1600) = √2500 = 50 Ω',
            'I = V / Z = 100 / 50 = 2 A',
          ],
          answer: 'Z = 50 Ω, I = 2 A.',
        },
      ],
    },
    {
      id: 'phys_c12_em_waves',
      classLevel: 'Class 12',
      subject: 'Physics',
      chapter: 'Electromagnetic Waves',
      keywords: ['electromagnetic waves', 'displacement current', 'maxwell equations', 'em spectrum', 'speed of light'],
      overview: 'Class 12 Electromagnetic Waves introduces Maxwell’s displacement current, transverse oscillating E and B fields, speed c = 1/√(μ₀ε₀), and the EM spectrum (radio to gamma rays).',
      formulas: [
        { name: 'Displacement Current', expr: 'I_d = ε₀ (dΦ_E / dt)', vars: 'Completes Ampere-Maxwell law' },
        { name: 'EM Wave Speed & Field Ratio', expr: 'c = 1 / √(μ₀ ε₀) = E₀ / B₀ = f λ', vars: 'c ≈ 3×10⁸ m/s in vacuum' },
      ],
      illustrations: [
        {
          title: 'Magnetic Field Amplitude from Electric Field',
          given: 'An EM wave has E₀ = 60 V/m. Find B₀.',
          steps: [
            'B₀ = E₀ / c = 60 / (3×10⁸) = 2×10⁻⁷ T',
          ],
          answer: 'B₀ = 2×10⁻⁷ T.',
        },
      ],
    },
    {
      id: 'phys_c12_ray_optics',
      classLevel: 'Class 12',
      subject: 'Physics',
      chapter: 'Ray Optics and Optical Instruments',
      keywords: ['ray optics', 'optical instruments', 'total internal reflection', 'lensmakers formula', 'prism', 'microscope', 'telescope'],
      overview: 'Class 12 Ray Optics and Optical Instruments covers mirror/lens equations, total internal reflection, refraction at spherical surfaces, the lensmaker’s formula, prisms, compound microscopes, and astronomical telescopes.',
      formulas: [
        { name: 'Total Internal Reflection', expr: 'sin(i_c) = 1 / n', vars: 'i_c = critical angle (denser to rarer)' },
        { name: 'Lensmaker’s Formula', expr: '1/f = (n - 1)(1/R₁ - 1/R₂)', vars: 'Relates focal length to radii of curvature' },
        { name: 'Prism & Telescope', expr: 'n = sin((A + δ_m)/2) / sin(A/2)  |  M_tel = f_o / f_e', vars: 'δ_m = minimum deviation' },
      ],
      illustrations: [
        {
          title: 'Lensmaker’s Formula for Equiconvex Glass Lens',
          given: 'n = 1.5, R₁ = +20 cm, R₂ = -20 cm. Find focal length f.',
          steps: [
            '1/f = (1.5 - 1)(1/20 - 1/(-20)) = 0.5 × (2/20) = 0.05 cm⁻¹',
            'f = +20 cm',
          ],
          answer: 'f = +20 cm.',
        },
      ],
    },
    {
      id: 'phys_c12_wave_optics',
      classLevel: 'Class 12',
      subject: 'Physics',
      chapter: 'Wave Optics',
      keywords: ['wave optics', 'huygens principle', 'youngs double slit', 'ydse', 'interference', 'diffraction', 'polarization', 'malus law'],
      overview: 'Class 12 Wave Optics treats light as a wave using Huygens’ principle, Young’s double-slit interference (fringe width), single-slit diffraction, and polarization (Malus’ & Brewster’s laws).',
      formulas: [
        { name: 'YDSE Fringe Width', expr: 'β = λ D / d', vars: 'D = screen distance, d = slit separation' },
        { name: 'Diffraction First Minimum', expr: 'a sinθ = λ', vars: 'Central maximum angular width = 2λ/a' },
        { name: 'Malus’ & Brewster’s Law', expr: 'I = I₀ cos²θ  |  n = tan(i_p)', vars: 'Polarization laws' },
      ],
      illustrations: [
        {
          title: 'Young’s Double-Slit Fringe Width',
          given: 'λ = 600 nm = 6×10⁻⁷ m, D = 1 m, d = 1 mm = 10⁻³ m. Find fringe width β.',
          steps: [
            'β = (6×10⁻⁷ × 1) / 10⁻³ = 6×10⁻⁴ m = 0.6 mm',
          ],
          answer: 'β = 0.6 mm.',
        },
      ],
    },
    {
      id: 'phys_c12_dual_nature',
      classLevel: 'Class 12',
      subject: 'Physics',
      chapter: 'Dual Nature of Radiation and Matter',
      keywords: ['dual nature of radiation and matter', 'photoelectric effect', 'einsteins photoelectric equation', 'stopping potential', 'de broglie wavelength', 'work function'],
      overview: 'Class 12 Dual Nature of Radiation and Matter covers photon energy, Einstein’s photoelectric equation, threshold frequency and stopping potential, and de Broglie matter-wave wavelength.',
      formulas: [
        { name: 'Photon Energy & Momentum', expr: 'E = h f = h c / λ  |  p = h / λ', vars: 'h = 6.626×10⁻³⁴ J·s' },
        { name: 'Einstein’s Photoelectric Equation', expr: 'KE_max = e V₀ = h f - φ₀', vars: 'φ₀ = h f₀ (work function), V₀ = stopping potential' },
        { name: 'de Broglie Wavelength', expr: 'λ = h / (m v) = 1.227 / √V  nm (for e⁻)', vars: 'Electron accelerated through V volts' },
      ],
      illustrations: [
        {
          title: 'Maximum Kinetic Energy of Photoelectrons',
          given: 'Incident photon energy E = 5 eV, metal work function φ₀ = 2.2 eV. Find KE_max and stopping potential.',
          steps: [
            'KE_max = E - φ₀ = 5 - 2.2 = 2.8 eV',
            'Stopping potential V₀ = 2.8 V',
          ],
          answer: 'KE_max = 2.8 eV, V₀ = 2.8 V.',
        },
      ],
    },
    {
      id: 'phys_c12_atoms',
      classLevel: 'Class 12',
      subject: 'Physics',
      chapter: 'Atoms',
      keywords: ['atoms chapter', 'rutherford model', 'bohr model', 'hydrogen spectrum', 'lyman balmer', 'bohr radius'],
      overview: 'Class 12 Atoms covers Rutherford’s alpha-scattering experiment, Bohr’s quantized angular momentum postulates, hydrogen orbit radii/energies, and spectral series (Lyman, Balmer, Paschen).',
      formulas: [
        { name: 'Bohr Quantization & Radius', expr: 'm v r = n h / (2π)  |  rₙ = 0.529 n² Å', vars: 'For Hydrogen (Z = 1)' },
        { name: 'Bohr Energy Levels', expr: 'Eₙ = -13.6 / n²  eV', vars: 'Ground state E₁ = -13.6 eV' },
        { name: 'Hydrogen Spectrum', expr: '1/λ = R (1/n₁² - 1/n₂²)', vars: 'R = 1.097×10⁷ m⁻¹' },
      ],
      illustrations: [
        {
          title: 'Photon Energy in n = 3 to n = 2 Transition',
          given: 'Hydrogen electron jumps from n = 3 to n = 2 (Balmer H-alpha). Find ΔE.',
          steps: [
            'E₃ = -13.6/9 = -1.51 eV; E₂ = -13.6/4 = -3.40 eV',
            'ΔE = E₃ - E₂ = -1.51 - (-3.40) = 1.89 eV',
          ],
          answer: 'ΔE = 1.89 eV (red light).',
        },
      ],
    },
    {
      id: 'phys_c12_nuclei',
      classLevel: 'Class 12',
      subject: 'Physics',
      chapter: 'Nuclei',
      keywords: ['nuclei chapter', 'nuclear radius', 'mass defect', 'binding energy', 'nuclear fission fusion', 'q value'],
      overview: 'Class 12 Nuclei covers nuclear size (R = R₀ A¹/³), nuclear density, mass defect, Einstein’s mass-energy equivalence, binding energy per nucleon, and nuclear fission vs. fusion.',
      formulas: [
        { name: 'Nuclear Radius', expr: 'R = R₀ A^(1/3)', vars: 'R₀ ≈ 1.2×10⁻¹⁵ m, A = mass number' },
        { name: 'Mass Defect & Binding Energy', expr: 'Δm = [Z m_p + (A-Z)m_n] - M  |  BE = Δm c²', vars: '1 u ≈ 931.5 MeV' },
      ],
      illustrations: [
        {
          title: 'Binding Energy from Mass Defect',
          given: 'Mass defect of a nucleus is Δm = 0.03 u. Find Binding Energy in MeV.',
          steps: [
            'BE = 0.03 × 931.5 MeV = 27.945 MeV',
          ],
          answer: '27.95 MeV.',
        },
      ],
    },
    {
      id: 'phys_c12_semiconductors',
      classLevel: 'Class 12',
      subject: 'Physics',
      chapter: 'Semiconductor Electronics: Materials, Devices and Simple Circuits',
      keywords: ['semiconductor electronics', 'p-n junction', 'diode', 'rectifier', 'n-type p-type', 'energy bands', 'intrinsic extrinsic'],
      overview: 'Class 12 Semiconductor Electronics explains energy bands (conductors, insulators, semiconductors), intrinsic vs extrinsic (n-type, p-type) doping, p-n junction diodes, forward/reverse bias, and half/full-wave rectifiers.',
      formulas: [
        { name: 'Mass-Action Law', expr: 'n_e · n_h = n_i²', vars: 'n_e = electron conc., n_h = hole conc., n_i = intrinsic' },
        { name: 'Conductivity of Semiconductor', expr: 'σ = e (n_e μ_e + n_h μ_h)', vars: 'μ = carrier mobility' },
      ],
      illustrations: [
        {
          title: 'Hole Concentration in Doped Silicon',
          given: 'Pure Si has n_i = 1.5×10¹⁶ m⁻³, doped with donor n_e = 5×10²² m⁻³. Find hole conc. n_h.',
          steps: [
            'n_h = n_i² / n_e = (1.5×10¹⁶)² / (5×10²²) = 2.25×10³² / 5×10²² = 4.5×10⁹ m⁻³',
          ],
          answer: 'n_h = 4.5×10⁹ m⁻³ (n-type semiconductor).',
        },
      ],
    },

    // ================= 2. MATHEMATICS (11 CHAPTERS) =================
    {
      id: 'math_sets_relations',
      subject: 'Mathematics',
      chapter: 'Sets, Relations & Functions',
      keywords: ['sets and relations', 'venn diagram', 'functions', 'domain and range', 'de morgans law'],
      overview: 'Sets, Relations & Functions formalizes collections of objects, set operations (union, intersection, complement), and mappings between inputs (domain) and outputs (range).',
      formulas: [
        { name: 'Inclusion-Exclusion (2 sets)', expr: 'n(A ∪ B) = n(A) + n(B) - n(A ∩ B)', vars: 'Counts elements in either A or B' },
        { name: 'De Morgan’s Laws', expr: '(A ∪ B)’ = A’ ∩ B’  |  (A ∩ B)’ = A’ ∪ B’', vars: 'Complement distributes by flipping ∪/∩' },
        { name: 'Number of Subsets', expr: 'Total subsets = 2ⁿ', vars: 'n = number of elements in set' },
      ],
      illustrations: [
        {
          title: 'Students Studying Math or Physics',
          given: 'In a class, 30 study Math, 25 study Physics, and 10 study both. How many study at least one?',
          steps: [
            'n(M ∪ P) = n(M) + n(P) - n(M ∩ P)',
            'n(M ∪ P) = 30 + 25 - 10 = 45',
          ],
          answer: '45 students.',
        },
      ],
    },
    {
      id: 'math_quadratic',
      subject: 'Mathematics',
      chapter: 'Quadratic Equations & Complex Numbers',
      keywords: ['quadratic equations', 'discriminant', 'sum of roots', 'product of roots', 'complex numbers'],
      overview: 'Quadratic Equations & Complex Numbers analyzes degree-2 polynomials ax² + bx + c = 0, root nature via the discriminant, and complex numbers a + bi where i² = -1.',
      formulas: [
        { name: 'Quadratic Formula', expr: 'x = (-b ± √(b² - 4ac)) / (2a)', vars: 'Discriminant D = b² - 4ac' },
        { name: 'Vieta’s Formulas', expr: 'α + β = -b / a  |  αβ = c / a', vars: 'Sum and product of roots α, β' },
        { name: 'Complex Modulus', expr: '|a + bi| = √(a² + b²)', vars: 'Euler: e^(iθ) = cosθ + i sinθ' },
      ],
      illustrations: [
        {
          title: 'Solving x² - 5x + 6 = 0',
          given: 'a = 1, b = -5, c = 6. Find roots and verify sum/product.',
          steps: [
            'D = (-5)² - 4(1)(6) = 25 - 24 = 1',
            'x = (5 ± 1) / 2 → x₁ = 3, x₂ = 2',
            'Check: α + β = 5 = -b/a, αβ = 6 = c/a',
          ],
          answer: 'Roots are x = 3 and x = 2.',
        },
      ],
    },
    {
      id: 'math_sequences_series',
      subject: 'Mathematics',
      chapter: 'Sequences & Series (AP, GP, HP)',
      keywords: ['sequences and series', 'arithmetic progression', 'geometric progression', 'ap gp'],
      overview: 'Sequences & Series covers ordered number patterns—Arithmetic (constant difference), Geometric (constant ratio), and special sums of powers.',
      formulas: [
        { name: 'AP nth Term & Sum', expr: 'aₙ = a + (n-1)d  |  Sₙ = (n/2)[2a + (n-1)d]', vars: 'd = common difference' },
        { name: 'GP nth Term & Sum', expr: 'aₙ = a rⁿ⁻¹  |  Sₙ = a(rⁿ - 1)/(r - 1)', vars: 'Infinite GP (|r|<1): S∞ = a/(1-r)' },
        { name: 'Sum of First n Naturals', expr: 'Σk = n(n+1)/2  |  Σk² = n(n+1)(2n+1)/6', vars: 'For k = 1 to n' },
      ],
      illustrations: [
        {
          title: 'Sum of First 10 Terms of an AP',
          given: 'AP: 3, 7, 11, ... (a = 3, d = 4, n = 10). Find S₁₀.',
          steps: [
            'S₁₀ = (10/2)[2(3) + (10 - 1)(4)] = 5[6 + 36]',
            'S₁₀ = 5 × 42 = 210',
          ],
          answer: 'S₁₀ = 210.',
        },
      ],
    },
    {
      id: 'math_pnc_binomial',
      subject: 'Mathematics',
      chapter: 'Permutations, Combinations & Binomial Theorem',
      keywords: ['permutations and combinations', 'binomial theorem', 'factorial', 'npr ncr'],
      overview: 'Permutations, Combinations & Binomial Theorem provides counting principles (ordered arrangements vs. unordered selections) and polynomial expansion of (a + b)ⁿ.',
      formulas: [
        { name: 'Permutations (Order Matters)', expr: 'nPr = n! / (n - r)!', vars: 'Arranging r items from n' },
        { name: 'Combinations (Order Ignored)', expr: 'nCr = n! / (r! (n - r)!)', vars: 'Choosing r items from n' },
        { name: 'Binomial General Term', expr: 'T_{r+1} = nCr · aⁿ⁻ʳ · bʳ', vars: 'In expansion of (a + b)ⁿ' },
      ],
      illustrations: [
        {
          title: 'Choosing a 3-Person Committee',
          given: 'Select 3 members from 6 candidates. How many combinations?',
          steps: [
            '6C3 = 6! / (3! × 3!) = (6 × 5 × 4) / (3 × 2 × 1) = 20',
          ],
          answer: '20 ways.',
        },
      ],
    },
    {
      id: 'math_trigonometry',
      subject: 'Mathematics',
      chapter: 'Trigonometry',
      keywords: ['trigonometry chapter', 'trig ratios', 'double angle', 'sine rule', 'cosine rule'],
      overview: 'Trigonometry links angles and side lengths in triangles and models periodic waves through sine, cosine, and tangent identities.',
      formulas: [
        { name: 'Pythagorean Identities', expr: 'sin²θ + cos²θ = 1  |  1 + tan²θ = sec²θ', vars: 'True for all θ' },
        { name: 'Double Angle', expr: 'sin(2θ) = 2 sinθ cosθ  |  cos(2θ) = cos²θ - sin²θ', vars: 'Key for calculus & physics' },
        { name: 'Law of Sines & Cosines', expr: 'a/sinA = b/sinB = c/sinC  |  c² = a² + b² - 2ab cosC', vars: 'Any triangle ABC' },
      ],
      illustrations: [
        {
          title: 'Finding Missing Side with Law of Cosines',
          given: 'a = 5, b = 6, included angle C = 60°. Find side c.',
          steps: [
            'c² = 5² + 6² - 2(5)(6)cos(60°) = 25 + 36 - 60(0.5) = 31',
            'c = √31 ≈ 5.57',
          ],
          answer: 'c = √31 ≈ 5.57.',
        },
      ],
    },
    {
      id: 'math_coordinate_conics',
      subject: 'Mathematics',
      chapter: 'Straight Lines & Conic Sections',
      keywords: ['straight lines', 'conic sections', 'parabola', 'ellipse', 'hyperbola', 'circle equation'],
      overview: 'Straight Lines & Conic Sections studies 2D analytic geometry: line slopes, perpendicular distances, circles, parabolas, ellipses, and hyperbolas.',
      formulas: [
        { name: 'Line Equation & Distance', expr: 'y = mx + c  |  d = |Ax₁ + By₁ + C| / √(A² + B²)', vars: 'm = slope' },
        { name: 'Circle Standard Form', expr: '(x - h)² + (y - k)² = r²', vars: 'Center (h, k), radius r' },
        { name: 'Parabola & Ellipse', expr: 'y² = 4ax  |  x²/a² + y²/b² = 1', vars: 'Eccentricity e < 1 for ellipse' },
      ],
      illustrations: [
        {
          title: 'Slope & Equation Through Two Points',
          given: 'Points (1, 2) and (3, 8). Find slope and line equation.',
          steps: [
            'm = (8 - 2) / (3 - 1) = 6 / 2 = 3',
            'y - 2 = 3(x - 1) → y = 3x - 1',
          ],
          answer: 'y = 3x - 1 (slope = 3).',
        },
      ],
    },
    {
      id: 'math_limits_derivatives',
      subject: 'Mathematics',
      chapter: 'Limits & Derivatives (Differential Calculus)',
      keywords: ['limits and derivatives', 'differential calculus', 'product rule', 'quotient rule', 'chain rule', 'maxima minima'],
      overview: 'Limits & Derivatives defines instantaneous rates of change, tangent slopes, optimization (maxima/minima), and differentiation rules.',
      formulas: [
        { name: 'Power & Trig Derivatives', expr: 'd/dx(xⁿ) = nxⁿ⁻¹  |  d/dx(sin x) = cos x  |  d/dx(eˣ) = eˣ', vars: 'Basic derivatives' },
        { name: 'Product & Quotient Rules', expr: '(uv)’ = u’v + uv’  |  (u/v)’ = (u’v - uv’) / v²', vars: 'Composite differentiation' },
        { name: 'Chain Rule', expr: 'dy/dx = (dy/du) · (du/dx)', vars: 'Derivative of f(g(x)) = f’(g(x))g’(x)' },
      ],
      illustrations: [
        {
          title: 'Derivative & Local Minimum',
          given: 'f(x) = x² - 6x + 10. Find f’(x) and the minimum value of f(x).',
          steps: [
            'f’(x) = 2x - 6. Set f’(x) = 0 → x = 3',
            'f”(x) = 2 > 0 (minimum). f(3) = 9 - 18 + 10 = 1',
          ],
          answer: 'Minimum is 1 at x = 3.',
        },
      ],
    },
    {
      id: 'math_integrals_de',
      subject: 'Mathematics',
      chapter: 'Integrals & Differential Equations',
      keywords: ['integrals', 'integration', 'differential equations', 'area under curve', 'integration by parts'],
      overview: 'Integrals & Differential Equations reverses differentiation to compute accumulated totals, areas under curves, and equations involving rates of change.',
      formulas: [
        { name: 'Power Integral', expr: '∫ xⁿ dx = xⁿ⁺¹ / (n + 1) + C  (n ≠ -1)', vars: '∫(1/x)dx = ln|x| + C' },
        { name: 'Integration by Parts', expr: '∫ u dv = u v - ∫ v du', vars: 'ILATE rule for choosing u' },
        { name: 'Definite Integral Area', expr: 'Area = ∫ₐᵇ f(x) dx = F(b) - F(a)', vars: 'Fundamental Theorem of Calculus' },
      ],
      illustrations: [
        {
          title: 'Area Under y = 3x² from 0 to 2',
          given: 'Evaluate ∫₀² 3x² dx.',
          steps: [
            'Antiderivative of 3x² is x³',
            'Evaluate from 0 to 2: 2³ - 0³ = 8',
          ],
          answer: 'Area = 8 square units.',
        },
      ],
    },
    {
      id: 'math_vectors_3d',
      subject: 'Mathematics',
      chapter: 'Vectors & 3D Geometry',
      keywords: ['vectors and 3d', 'dot product', 'cross product', 'direction cosines', 'plane equation'],
      overview: 'Vectors & 3D Geometry operates on directed quantities in 3D space using dot products (projections/angles) and cross products (perpendicular vectors/areas).',
      formulas: [
        { name: 'Dot Product', expr: 'a · b = |a||b| cosθ = a₁b₁ + a₂b₂ + a₃b₃', vars: 'Zero when vectors are perpendicular' },
        { name: 'Cross Product Magnitude', expr: '|a × b| = |a||b| sinθ', vars: 'Gives area of parallelogram' },
        { name: '3D Line & Plane', expr: 'r = a + λb  |  Ax + By + Cz = D', vars: 'Normal vector = (A, B, C)' },
      ],
      illustrations: [
        {
          title: 'Angle Between Two Vectors',
          given: 'a = (1, 0, 1) and b = (0, 1, 1). Find a · b and cosθ.',
          steps: [
            'a · b = 1(0) + 0(1) + 1(1) = 1',
            '|a| = √2, |b| = √2 → cosθ = 1 / (√2 × √2) = 1/2 → θ = 60°',
          ],
          answer: 'a · b = 1, θ = 60°.',
        },
      ],
    },
    {
      id: 'math_matrices',
      subject: 'Mathematics',
      chapter: 'Matrices & Determinants',
      keywords: ['matrices and determinants', 'matrix inverse', 'determinant', 'cramers rule', 'eigenvalue'],
      overview: 'Matrices & Determinants represents linear transformations and systems of linear equations compactly in rectangular arrays.',
      formulas: [
        { name: '2×2 Determinant', expr: 'det([[a,b],[c,d]]) = ad - bc', vars: 'Invertible iff det ≠ 0' },
        { name: '2×2 Matrix Inverse', expr: 'A⁻¹ = (1 / det(A)) [[d,-b],[-c,a]]', vars: 'Solves AX = B as X = A⁻¹B' },
      ],
      illustrations: [
        {
          title: 'Determinant & Inverse of 2×2 Matrix',
          given: 'A = [[4, 7], [2, 6]]. Find det(A) and A⁻¹.',
          steps: [
            'det(A) = (4)(6) - (7)(2) = 24 - 14 = 10',
            'A⁻¹ = (1/10) [[6, -7], [-2, 4]] = [[0.6, -0.7], [-0.2, 0.4]]',
          ],
          answer: 'det(A) = 10, A⁻¹ = [[0.6, -0.7], [-0.2, 0.4]].',
        },
      ],
    },
    {
      id: 'math_prob_stats',
      subject: 'Mathematics',
      chapter: 'Probability & Statistics',
      keywords: ['probability and statistics', 'bayes theorem', 'variance', 'standard deviation', 'binomial distribution'],
      overview: 'Probability & Statistics quantifies uncertainty, conditional probability (Bayes’ theorem), and data spread (mean, variance, standard deviation).',
      formulas: [
        { name: 'Conditional Probability', expr: 'P(A|B) = P(A ∩ B) / P(B)', vars: 'Bayes: P(A|B) = P(B|A)P(A)/P(B)' },
        { name: 'Mean & Variance', expr: 'μ = (Σxᵢ)/n  |  σ² = Σ(xᵢ - μ)² / n', vars: 'Standard deviation σ = √(σ²)' },
        { name: 'Binomial Distribution', expr: 'P(X = k) = nCk · pᵏ · (1-p)ⁿ⁻ᵏ', vars: 'Mean = np, Variance = np(1-p)' },
      ],
      illustrations: [
        {
          title: 'Mean & Standard Deviation',
          given: 'Data: 2, 4, 6, 8. Find mean and population standard deviation.',
          steps: [
            'μ = (2 + 4 + 6 + 8) / 4 = 5',
            'σ² = [(2-5)² + (4-5)² + (6-5)² + (8-5)²] / 4 = (9+1+1+9)/4 = 5',
            'σ = √5 ≈ 2.236',
          ],
          answer: 'Mean = 5, Variance = 5, SD ≈ 2.24.',
        },
      ],
    },

    // ================= 3. CHEMISTRY: CLASS 10 (5 CHAPTERS) =================
    {
      id: 'chem_c10_reactions',
      classLevel: 'Class 10',
      subject: 'Chemistry',
      chapter: 'Chemical Reactions and Equations',
      keywords: ['chemical reactions and equations', 'balancing equations', 'combination decomposition', 'displacement reaction', 'oxidation reduction', 'corrosion rancidity'],
      overview: 'Class 10 Chemical Reactions and Equations covers writing and balancing chemical equations (conservation of mass), types of reactions (combination, decomposition, displacement, double displacement, redox), and corrosion/rancidity.',
      formulas: [
        { name: 'Law of Conservation of Mass', expr: 'Total Mass of Reactants = Total Mass of Products', vars: 'Atoms of each element are equal on both sides' },
        { name: 'Combustion of Methane', expr: 'CH₄ + 2O₂ → CO₂ + 2H₂O + Heat', vars: 'Exothermic oxidation reaction' },
      ],
      illustrations: [
        {
          title: 'Balancing Iron + Steam Reaction',
          given: 'Unbalanced: Fe + H₂O → Fe₃O₄ + H₂.',
          steps: [
            'Balance Fe (3 on right) → 3Fe; Balance O (4 on right) → 4H₂O',
            'Balance H (8 on left) → 4H₂: 3Fe + 4H₂O → Fe₃O₄ + 4H₂',
          ],
          answer: '3Fe + 4H₂O → Fe₃O₄ + 4H₂.',
        },
      ],
    },
    {
      id: 'chem_c10_acids_bases',
      classLevel: 'Class 10',
      subject: 'Chemistry',
      chapter: 'Acids, Bases and Salts',
      keywords: ['acids bases and salts', 'ph scale', 'neutralization', 'chlor alkali', 'baking soda washing soda', 'plaster of paris'],
      overview: 'Class 10 Acids, Bases and Salts covers indicators (litmus, phenolphthalein, olfactory), reactions with metals/carbonates, neutralization, the pH scale (0–14), and industrial salts (NaOH, bleaching powder, baking soda, washing soda, Plaster of Paris).',
      formulas: [
        { name: 'Neutralization Reaction', expr: 'Acid + Base → Salt + H₂O', vars: 'H⁺(aq) + OH⁻(aq) → H₂O(l)' },
        { name: 'pH Scale', expr: 'pH = -log₁₀[H⁺]', vars: 'pH < 7 acidic, pH = 7 neutral, pH > 7 basic' },
        { name: 'Plaster of Paris', expr: 'CaSO₄·2H₂O (Gypsum) —(373 K)→ CaSO₄·½H₂O (POP) + 1½H₂O', vars: 'Sets back to gypsum on adding water' },
      ],
      illustrations: [
        {
          title: 'Neutralization & pH Identification',
          given: 'Solutions A, B, C have pH 2, 7, and 12. Which is strongly basic and which is neutral?',
          steps: [
            'pH 2 < 7 → strongly acidic (high [H⁺])',
            'pH 7 → neutral (pure water); pH 12 > 7 → strongly basic (high [OH⁻])',
          ],
          answer: 'A is acidic, B is neutral, C is strongly basic.',
        },
      ],
    },
    {
      id: 'chem_c10_metals_nonmetals',
      classLevel: 'Class 10',
      subject: 'Chemistry',
      chapter: 'Metals and Non-Metals',
      keywords: ['metals and non metals', 'reactivity series', 'ionic bond', 'roasting calcination', 'thermite reaction', 'alloys corrosion'],
      overview: 'Class 10 Metals and Non-Metals compares physical/chemical properties, the reactivity series, ionic compound formation, metallurgy (roasting, calcination, electrolytic refining), and corrosion prevention (galvanization, alloys).',
      formulas: [
        { name: 'Thermite Welding Reaction', expr: 'Fe₂O₃(s) + 2Al(s) → 2Fe(l) + Al₂O₃(s) + Heat', vars: 'Exothermic displacement used to join railway tracks' },
        { name: 'Metal + Acid Reaction', expr: 'Metal + Dilute Acid → Salt + H₂(g)', vars: 'Metals above H in reactivity series displace H₂' },
      ],
      illustrations: [
        {
          title: 'Roasting vs Calcination of Ores',
          given: 'How are sulphide ores (ZnS) and carbonate ores (ZnCO₃) converted to oxides?',
          steps: [
            'Roasting (excess air): 2ZnS + 3O₂ → 2ZnO + 2SO₂',
            'Calcination (limited air): ZnCO₃ → ZnO + CO₂',
          ],
          answer: 'Sulphides undergo roasting; carbonates undergo calcination.',
        },
      ],
    },
    {
      id: 'chem_c10_carbon',
      classLevel: 'Class 10',
      subject: 'Chemistry',
      chapter: 'Carbon and its Compounds',
      keywords: ['carbon and its compounds', 'catenation', 'homologous series', 'alkane alkene alkyne', 'esterification saponification', 'ethanol ethanoic acid', 'soaps micelles'],
      overview: 'Class 10 Carbon and its Compounds explains covalent bonding, catenation, tetravalency, saturated/unsaturated hydrocarbons, functional groups, homologous series, ethanol/ethanoic acid reactions (esterification, saponification), and micelle cleansing action.',
      formulas: [
        { name: 'Alkane / Alkene / Alkyne', expr: 'Alkane: CₙH₂ₙ₊₂  |  Alkene: CₙH₂ₙ  |  Alkyne: CₙH₂ₙ₋₂', vars: 'Differ by -CH₂- (14 u) in homologous series' },
        { name: 'Esterification', expr: 'CH₃COOH + C₂H₅OH ⇌ CH₃COOC₂H₅ + H₂O', vars: 'Acid + Alcohol → Ester (sweet smell) + Water' },
      ],
      illustrations: [
        {
          title: 'Identifying Hydrocarbon Series',
          given: 'Classify C₃H₈, C₃H₆, and C₃H₄.',
          steps: [
            'C₃H₈ fits CₙH₂ₙ₊₂ (2×3+2 = 8) → Propane (Alkane)',
            'C₃H₆ fits CₙH₂ₙ (Alkene, Propene); C₃H₄ fits CₙH₂ₙ₋₂ (Alkyne, Propyne)',
          ],
          answer: 'Propane (alkane), Propene (alkene), Propyne (alkyne).',
        },
      ],
    },
    {
      id: 'chem_c10_periodic',
      classLevel: 'Class 10',
      subject: 'Chemistry',
      chapter: 'Periodic Classification of Elements',
      keywords: ['periodic classification of elements', 'dobereiner triads', 'newlands octaves', 'mendeleev periodic table', 'modern periodic law', 'valency atomic size'],
      overview: 'Class 10 Periodic Classification of Elements traces Dobereiner’s triads, Newlands’ octaves, Mendeleev’s atomic-mass table, and Moseley’s Modern Periodic Table based on atomic number, explaining trends in valency, atomic size, and metallic character.',
      formulas: [
        { name: 'Modern Periodic Law', expr: 'Properties of elements are periodic functions of their Atomic Number (Z)', vars: '18 groups (columns) and 7 periods (rows)' },
        { name: 'Periodic Trends', expr: 'Across Period (L→R): Atomic size ↓, Metallic character ↓  |  Down Group: Atomic size ↑, Metallic character ↑', vars: 'Due to nuclear charge vs shell count' },
      ],
      illustrations: [
        {
          title: 'Finding Group and Period from Electronic Configuration',
          given: 'Element X has atomic number Z = 17 (Chlorine).',
          steps: [
            'Configuration = 2, 8, 7 (3 shells → Period 3)',
            '7 valence electrons → Group 17 (Halogens), Valency = 8 - 7 = 1',
          ],
          answer: 'Period 3, Group 17, Valency 1.',
        },
      ],
    },

    // ================= 3B. CHEMISTRY: CLASS 11 (10 CHAPTERS) =================
    {
      id: 'chem_c11_mole_concept',
      classLevel: 'Class 11',
      subject: 'Chemistry',
      chapter: 'Some Basic Concepts of Chemistry (Mole Concept & Stoichiometry)',
      keywords: ['some basic concepts of chemistry', 'mole concept', 'stoichiometry', 'avogadro', 'molarity molality', 'limiting reagent', 'empirical formula'],
      overview: 'Class 11 Some Basic Concepts of Chemistry covers laws of chemical combination, atomic/molecular mass, the mole concept (6.022×10²³), empirical/molecular formulas, limiting reagents, and concentration units (molarity, molality, mole fraction).',
      formulas: [
        { name: 'Moles from Mass & Particles', expr: 'n = m / M = N / N_A', vars: 'N_A = 6.022×10²³ mol⁻¹' },
        { name: 'Molarity & Molality', expr: 'M = n_solute / V_L  |  m = n_solute / W_solvent(kg)', vars: 'Dilution: M₁V₁ = M₂V₂' },
        { name: 'Gas Volume at STP', expr: 'n = V / 22.4 L', vars: '1 mol ideal gas = 22.4 L at 0°C, 1 atm' },
      ],
      illustrations: [
        {
          title: 'Moles & Molecules in 36 g of Water',
          given: 'Water (H₂O) has molar mass M = 18 g/mol. Find moles in 36 g.',
          steps: [
            'n = 36 / 18 = 2 mol',
            'Molecules = 2 × 6.022×10²³ = 1.204×10²⁴',
          ],
          answer: '2 moles (1.204×10²⁴ molecules).',
        },
      ],
    },
    {
      id: 'chem_c11_atomic_structure',
      classLevel: 'Class 11',
      subject: 'Chemistry',
      chapter: 'Structure of Atom',
      keywords: ['structure of atom', 'atomic structure', 'bohr model', 'quantum numbers', 'heisenberg uncertainty', 'aufbau pauli hund', 'de broglie'],
      overview: 'Class 11 Structure of Atom covers subatomic discoveries, Planck/photoelectric quantization, Bohr’s model of hydrogen, de Broglie/Heisenberg wave mechanics, quantum numbers (n, l, m, s), and Aufbau/Pauli/Hund orbital filling rules.',
      formulas: [
        { name: 'Bohr Energy & Radius (H)', expr: 'Eₙ = -13.6 / n² eV  |  rₙ = 0.529 n² Å', vars: 'n = principal quantum number' },
        { name: 'Rydberg & Uncertainty', expr: '1/λ = R_H(1/n₁² - 1/n₂²)  |  Δx · Δp ≥ h / (4π)', vars: 'R_H = 1.097×10⁷ m⁻¹' },
        { name: 'Orbital Capacity', expr: 'Max e⁻ in shell = 2n²  |  Subshell = 2(2l + 1)', vars: 's(2), p(6), d(10), f(14)' },
      ],
      illustrations: [
        {
          title: 'Energy of 2nd Orbit in Hydrogen',
          given: 'n = 2 for Hydrogen atom. Find E₂.',
          steps: [
            'E₂ = -13.6 / 2² = -13.6 / 4 = -3.4 eV',
          ],
          answer: 'E₂ = -3.4 eV.',
        },
      ],
    },
    {
      id: 'chem_c11_periodicity',
      classLevel: 'Class 11',
      subject: 'Chemistry',
      chapter: 'Classification of Elements and Periodicity in Properties',
      keywords: ['classification of elements and periodicity in properties', 'ionization enthalpy', 'electron gain enthalpy', 'electronegativity', 'atomic radius', 's p d f block'],
      overview: 'Class 11 Classification of Elements and Periodicity in Properties classifies s, p, d, f blocks and explains quantitative periodic trends in atomic/ionic radii, ionization enthalpy, electron gain enthalpy, electronegativity, and diagonal relationships.',
      formulas: [
        { name: 'Effective Nuclear Charge', expr: 'Z_eff = Z - σ', vars: 'σ = shielding/screening constant' },
        { name: 'Periodic Trend Summary', expr: 'Across Period: Z_eff ↑, Radius ↓, IE ↑, EN ↑  |  Down Group: Shells ↑, Radius ↑, IE ↓', vars: 'Half/full-filled subshells give extra IE stability' },
      ],
      illustrations: [
        {
          title: 'Why Nitrogen Has Higher Ionization Enthalpy Than Oxygen',
          given: 'Compare N (Z=7: 1s² 2s² 2p³) and O (Z=8: 1s² 2s² 2p⁴).',
          steps: [
            'N has an exactly half-filled, symmetric 2p³ configuration with extra exchange stability.',
            'Removing an electron from O relieves electron-electron repulsion in 2p⁴.',
          ],
          answer: 'IE₁(Nitrogen) > IE₁(Oxygen).',
        },
      ],
    },
    {
      id: 'chem_c11_bonding',
      classLevel: 'Class 11',
      subject: 'Chemistry',
      chapter: 'Chemical Bonding and Molecular Structure',
      keywords: ['chemical bonding and molecular structure', 'vsepr theory', 'hybridization', 'molecular orbital theory', 'bond order', 'dipole moment', 'hydrogen bonding'],
      overview: 'Class 11 Chemical Bonding and Molecular Structure covers Kossel-Lewis octet rule, Born-Haber lattice enthalpy, Fajans’ rules, VSEPR geometries, Valence Bond hybridization (sp, sp², sp³, sp³d), Molecular Orbital Theory, and hydrogen bonding.',
      formulas: [
        { name: 'Formal Charge', expr: 'FC = V - N - (B / 2)', vars: 'V = valence e⁻, N = lone e⁻, B = bonding e⁻' },
        { name: 'MO Bond Order', expr: 'Bond Order = (N_b - N_a) / 2', vars: 'Higher bond order = shorter & stronger bond' },
        { name: 'Dipole Moment', expr: 'μ = q × d', vars: 'Measured in Debye (D)' },
      ],
      illustrations: [
        {
          title: 'Bond Order & Magnetism of O₂',
          given: 'O₂ has 16 electrons: 10 bonding and 6 antibonding (2 unpaired in π*2p).',
          steps: [
            'Bond Order = (10 - 6) / 2 = 2 (double bond)',
            '2 unpaired electrons in π*2p orbitals → Paramagnetic',
          ],
          answer: 'Bond order = 2, Paramagnetic.',
        },
      ],
    },
    {
      id: 'chem_c11_thermodynamics',
      classLevel: 'Class 11',
      subject: 'Chemistry',
      chapter: 'Chemical Thermodynamics',
      keywords: ['class 11 chemical thermodynamics', 'thermodynamics chemistry', 'enthalpy', 'hess law', 'entropy', 'gibbs free energy'],
      overview: 'Class 11 Chemical Thermodynamics covers system/surroundings, First Law (ΔU = q + w), enthalpy (ΔH), Hess’s law of constant heat summation, bond/combustion enthalpies, entropy (ΔS), and Gibbs free energy (ΔG) spontaneity.',
      formulas: [
        { name: 'First Law & Enthalpy', expr: 'ΔU = q + w  |  ΔH = ΔU + Δn_g R T', vars: 'Δn_g = gaseous product moles - reactant moles' },
        { name: 'Gibbs Free Energy', expr: 'ΔG = ΔH - T ΔS  |  ΔG° = -R T ln K', vars: 'Spontaneous when ΔG < 0' },
      ],
      illustrations: [
        {
          title: 'Spontaneity Check via ΔG',
          given: 'ΔH = -40 kJ/mol, ΔS = -0.1 kJ/(mol·K), T = 300 K. Find ΔG.',
          steps: [
            'ΔG = -40 - (300)(-0.1) = -40 + 30 = -10 kJ/mol (< 0, spontaneous)',
          ],
          answer: 'ΔG = -10 kJ/mol (spontaneous).',
        },
      ],
    },
    {
      id: 'chem_c11_equilibrium',
      classLevel: 'Class 11',
      subject: 'Chemistry',
      chapter: 'Equilibrium (Chemical & Ionic Equilibrium)',
      keywords: ['chemical equilibrium', 'ionic equilibrium', 'le chateliers principle', 'kp kc', 'ph calculation', 'buffer henderson hasselbalch', 'solubility product ksp'],
      overview: 'Class 11 Equilibrium covers dynamic equilibrium constants (Kc, Kp), Le Chatelier’s principle, Arrhenius/Brønsted/Lewis acids & bases, pH/pOH, Ostwald dilution, buffer solutions (Henderson–Hasselbalch), and solubility product (Ksp).',
      formulas: [
        { name: 'Kp and Kc Relation', expr: 'K_p = K_c (R T)^Δn_g', vars: 'Δn_g = moles gas products - reactants' },
        { name: 'pH & Henderson–Hasselbalch', expr: 'pH = -log₁₀[H⁺]  |  pH = pKₐ + log₁₀([Salt]/[Acid])', vars: 'pH + pOH = 14 at 25°C' },
        { name: 'Solubility Product (AB₂)', expr: 'K_sp = 4 s³', vars: 'For AB salt: K_sp = s²' },
      ],
      illustrations: [
        {
          title: 'pH of 0.001 M HCl',
          given: 'Strong acid HCl dissociates completely: [H⁺] = 10⁻³ M.',
          steps: [
            'pH = -log₁₀(10⁻³) = 3',
          ],
          answer: 'pH = 3.',
        },
      ],
    },
    {
      id: 'chem_c11_redox',
      classLevel: 'Class 11',
      subject: 'Chemistry',
      chapter: 'Redox Reactions',
      keywords: ['redox reactions', 'oxidation number', 'oxidizing reducing agent', 'disproportionation', 'balancing redox'],
      overview: 'Class 11 Redox Reactions defines oxidation/reduction via electron transfer and oxidation numbers, disproportionation reactions, and balancing redox equations by oxidation-number and half-reaction methods.',
      formulas: [
        { name: 'Oxidation State Rules', expr: 'Sum of oxidation numbers = 0 (neutral) or Net Charge (ion)', vars: 'O = -2 (except peroxides -1), H = +1 (hydrides -1)' },
      ],
      illustrations: [
        {
          title: 'Finding Oxidation Number of Mn in KMnO₄',
          given: 'K = +1, O = -2 in neutral KMnO₄.',
          steps: [
            '+1 + x + 4(-2) = 0 → x - 7 = 0 → x = +7',
          ],
          answer: 'Oxidation state of Mn is +7.',
        },
      ],
    },
    {
      id: 'chem_c11_metallurgy',
      classLevel: 'Class 11',
      subject: 'Chemistry',
      chapter: 'General Principles and Processes of Isolation of Elements',
      keywords: ['general principles and processes of isolation of elements', 'metallurgy', 'froth flotation', 'ellingham diagram', 'zone refining', 'mond process'],
      overview: 'General Principles and Processes of Isolation of Elements (Metallurgy) covers ore concentration (froth flotation, magnetic/hydraulic separation), Ellingham diagrams for oxide reduction, Hall-Héroult aluminium extraction, and refining (distillation, electrolytic, zone refining, vapour-phase Mond/van Arkel).',
      formulas: [
        { name: 'Thermodynamic Reduction', expr: 'ΔG° = ΔH° - TΔS° < 0', vars: 'On Ellingham diagram, a metal below reduces an oxide above it' },
        { name: 'Mond Process (Ni Refining)', expr: 'Ni + 4CO —(330 K)→ Ni(CO)₄ —(450 K)→ Ni + 4CO', vars: 'Vapour-phase refining' },
      ],
      illustrations: [
        {
          title: 'Why Coke Reduces ZnO Above 1273 K',
          given: 'In an Ellingham diagram, C → CO line slopes downward and crosses Zn → ZnO.',
          steps: [
            'Above 1273 K, ΔG°(C→CO) becomes more negative than ΔG°(Zn→ZnO).',
            'Combined reaction ZnO + C → Zn + CO has ΔG° < 0.',
          ],
          answer: 'Carbon reduces ZnO spontaneously above 1273 K.',
        },
      ],
    },
    {
      id: 'chem_c11_organic_basics',
      classLevel: 'Class 11',
      subject: 'Chemistry',
      chapter: 'Organic Chemistry: Some Basic Principles and Techniques',
      keywords: ['organic chemistry some basic principles', 'iupac nomenclature', 'isomerism', 'inductive resonance hyperconjugation', 'carbocation stability', 'chromatography'],
      overview: 'Class 11 Organic Chemistry: Some Basic Principles and Techniques covers IUPAC naming, structural/stereoisomerism, homolytic/heterolytic cleavage, nucleophiles/electrophiles, inductive/resonance/hyperconjugation effects, and purification/qualitative analysis.',
      formulas: [
        { name: 'Degree of Unsaturation (DBE)', expr: 'DBE = C + 1 - (H + X - N)/2', vars: 'Counts rings + π bonds' },
        { name: 'Carbocation Stability', expr: '3° > 2° > 1° > CH₃⁺', vars: 'Stabilized by hyperconjugation & +I effect' },
      ],
      illustrations: [
        {
          title: 'Degree of Unsaturation of Benzene (C₆H₆)',
          given: 'C = 6, H = 6.',
          steps: [
            'DBE = 6 + 1 - 6/2 = 7 - 3 = 4 (1 ring + 3 double bonds)',
          ],
          answer: 'DBE = 4.',
        },
      ],
    },
    {
      id: 'chem_c11_hydrocarbons',
      classLevel: 'Class 11',
      subject: 'Chemistry',
      chapter: 'Hydrocarbons',
      keywords: ['hydrocarbons', 'alkanes alkenes alkynes', 'wurtz reaction', 'markovnikov rule', 'ozonolysis', 'aromaticity huckel rule', 'friedel crafts'],
      overview: 'Class 11 Hydrocarbons covers alkanes (Wurtz reaction, conformations, free-radical halogenation), alkenes (Markovnikov & peroxide anti-Markovnikov addition, ozonolysis), alkynes (acidic terminal H), and benzene aromaticity (Hückel 4n+2 π rule, electrophilic substitution).',
      formulas: [
        { name: 'Hückel Aromaticity Rule', expr: 'π electrons = 4n + 2  (n = 0, 1, 2, ...)', vars: 'Planar, cyclic, conjugated (Benzene: 6 π e⁻, n=1)' },
        { name: 'Wurtz Alkane Synthesis', expr: '2 R-X + 2 Na —(dry ether)→ R-R + 2 NaX', vars: 'Forms symmetrical alkanes' },
      ],
      illustrations: [
        {
          title: 'Markovnikov Addition of HBr to Propene',
          given: 'CH₃-CH=CH₂ + HBr → ?',
          steps: [
            'H⁺ adds to =CH₂ (more H) to form the more stable 2° carbocation CH₃-CH⁺-CH₃.',
            'Br⁻ attacks C-2 → 2-bromopropane (major product).',
          ],
          answer: '2-bromopropane (CH₃-CHBr-CH₃).',
        },
      ],
    },

    // ================= 3C. CHEMISTRY: CLASS 12 (10 CHAPTERS) =================
    {
      id: 'chem_c12_solutions',
      classLevel: 'Class 12',
      subject: 'Chemistry',
      chapter: 'Solutions',
      keywords: ['class 12 solutions', 'solutions chapter', 'henrys law', 'raoults law', 'colligative properties', 'osmotic pressure', 'vant hoff factor'],
      overview: 'Class 12 Solutions covers concentration units, Henry’s law for gas solubility, Raoult’s law (ideal vs. positive/negative deviations, azeotropes), colligative properties (ΔP/P°, ΔTb, ΔTf, osmotic pressure π), and van ’t Hoff factor (i).',
      formulas: [
        { name: 'Henry’s & Raoult’s Law', expr: 'p = K_H x  |  P_total = P₁° x₁ + P₂° x₂', vars: 'x = mole fraction' },
        { name: 'Colligative Properties', expr: 'ΔT_b = i K_b m  |  ΔT_f = i K_f m  |  π = i C R T', vars: 'i = van ’t Hoff factor' },
      ],
      illustrations: [
        {
          title: 'Freezing Point Depression with NaCl',
          given: '0.1 m NaCl (i = 2) in water (K_f = 1.86 K·kg/mol). Find ΔT_f.',
          steps: [
            'ΔT_f = i K_f m = 2 × 1.86 × 0.1 = 0.372 K',
            'Freezing point = 0 - 0.372 = -0.372°C',
          ],
          answer: 'ΔT_f = 0.372 K (Freezing point = -0.372°C).',
        },
      ],
    },
    {
      id: 'chem_c12_electrochemistry',
      classLevel: 'Class 12',
      subject: 'Chemistry',
      chapter: 'Electrochemistry',
      keywords: ['electrochemistry', 'nernst equation', 'kohlrausch law', 'molar conductivity', 'faradays laws of electrolysis', 'galvanic cell', 'fuel cell'],
      overview: 'Class 12 Electrochemistry covers galvanic cells, standard electrode potentials, Nernst equation, ΔG° = -nFE°, conductance & Kohlrausch’s law of independent ion migration, Faraday’s electrolysis laws, and batteries/fuel cells.',
      formulas: [
        { name: 'Nernst Equation (298 K)', expr: 'E = E° - (0.0591 / n) log₁₀ Q', vars: 'ΔG° = -n F E°_cell (F = 96,487 C/mol)' },
        { name: 'Molar Conductivity & Kohlrausch', expr: 'Λ_m = (κ × 1000) / M  |  Λ°_m = ν₊ λ°₊ + ν₋ λ°₋', vars: 'Degree of dissociation α = Λ_m / Λ°_m' },
        { name: 'Faraday’s First Law', expr: 'w = (M I t) / (n F)', vars: 'Mass deposited during electrolysis' },
      ],
      illustrations: [
        {
          title: 'Standard EMF of Daniell Cell',
          given: 'E°(Cu²⁺/Cu) = +0.34 V, E°(Zn²⁺/Zn) = -0.76 V.',
          steps: [
            'E°_cell = E°_cathode - E°_anode = 0.34 - (-0.76) = +1.10 V',
          ],
          answer: 'E°_cell = 1.10 V.',
        },
      ],
    },
    {
      id: 'chem_c12_kinetics',
      classLevel: 'Class 12',
      subject: 'Chemistry',
      chapter: 'Chemical Kinetics',
      keywords: ['chemical kinetics', 'rate law', 'order molecularity', 'integrated rate equation', 'half life', 'arrhenius equation', 'collision theory'],
      overview: 'Class 12 Chemical Kinetics studies reaction rates, rate laws, order vs. molecularity, zero/first-order integrated rate equations and half-lives, pseudo-first-order reactions, activation energy (Arrhenius equation), and collision theory.',
      formulas: [
        { name: 'Zero-Order Rate & Half-Life', expr: 'k = ([R]₀ - [R]) / t  |  t₁/₂ = [R]₀ / (2k)', vars: 'Units of k = mol L⁻¹ s⁻¹' },
        { name: 'First-Order Rate & Half-Life', expr: 'k = (2.303 / t) log₁₀([R]₀ / [R])  |  t₁/₂ = 0.693 / k', vars: 't₁/₂ is independent of [R]₀' },
        { name: 'Arrhenius Equation', expr: 'k = A e^(-Eₐ / RT)  |  log₁₀(k₂/k₁) = (Eₐ / 2.303R)(1/T₁ - 1/T₂)', vars: 'Eₐ = activation energy' },
      ],
      illustrations: [
        {
          title: 'First-Order Half-Life',
          given: 'k = 0.0693 min⁻¹. Find t₁/₂.',
          steps: [
            't₁/₂ = 0.693 / 0.0693 = 10 minutes',
          ],
          answer: 't₁/₂ = 10 minutes.',
        },
      ],
    },
    {
      id: 'chem_c12_d_f_block',
      classLevel: 'Class 12',
      subject: 'Chemistry',
      chapter: 'd and f Block Elements',
      keywords: ['d and f block elements', 'transition elements', 'spin only magnetic moment', 'lanthanoid contraction', 'kmno4 k2cr2o7', 'actinoids'],
      overview: 'Class 12 d and f Block Elements explains transition metal properties (variable oxidation states, colored ions, catalytic activity, alloy formation, spin-only magnetic moment), K₂Cr₂O₇/KMnO₄ oxidizers, and lanthanoid/actinoid contraction.',
      formulas: [
        { name: 'Spin-Only Magnetic Moment', expr: 'μ = √(n(n + 2))  BM', vars: 'n = number of unpaired d-electrons; BM = Bohr Magneton' },
      ],
      illustrations: [
        {
          title: 'Magnetic Moment of Fe²⁺ (Z = 26)',
          given: 'Fe²⁺ has configuration [Ar] 3d⁶.',
          steps: [
            'In 3d⁶ (high spin), 5 orbitals hold 6 electrons → 4 unpaired electrons (n = 4)',
            'μ = √(4(4 + 2)) = √24 ≈ 4.90 BM',
          ],
          answer: 'μ ≈ 4.90 BM.',
        },
      ],
    },
    {
      id: 'chem_c12_coordination',
      classLevel: 'Class 12',
      subject: 'Chemistry',
      chapter: 'Coordination Compounds',
      keywords: ['coordination compounds', 'werner theory', 'iupac coordination', 'crystal field theory', 'cfse', 'spectrochemical series', 'chelate'],
      overview: 'Class 12 Coordination Compounds covers Werner’s primary/secondary valency, ligands & chelation, IUPAC naming, structural/stereoisomerism, Valence Bond Theory, Crystal Field Splitting (Δ₀, Δt, CFSE), and metal carbonyls.',
      formulas: [
        { name: 'Octahedral CFSE', expr: 'CFSE = (-0.4 n_{t2g} + 0.6 n_{eg}) Δ₀ + P', vars: 'Strong-field ligands (CN⁻, CO) give Δ₀ > P (low spin)' },
        { name: 'Tetrahedral vs Octahedral Splitting', expr: 'Δ_t = (4 / 9) Δ₀', vars: 'Tetrahedral complexes are almost always high spin' },
      ],
      illustrations: [
        {
          title: 'Oxidation State & Coordination Number of [Fe(CN)₆]⁴⁻',
          given: 'Complex ion [Fe(CN)₆]⁴⁻.',
          steps: [
            'CN⁻ has -1 charge: x + 6(-1) = -4 → Fe oxidation state = +2',
            '6 monodentate CN⁻ ligands → Coordination Number = 6 (Octahedral, d²sp³, diamagnetic)',
          ],
          answer: 'Fe(+2), Coordination Number = 6.',
        },
      ],
    },
    {
      id: 'chem_c12_haloalkanes',
      classLevel: 'Class 12',
      subject: 'Chemistry',
      chapter: 'Haloalkanes and Haloarenes',
      keywords: ['haloalkanes and haloarenes', 'sn1 sn2', 'chiral enantiomers', 'wurtz fittig', 'sandmeyer', 'zaitsev rule'],
      overview: 'Class 12 Haloalkanes and Haloarenes covers C-X bond polarity, SN1 (carbocation, racemization) vs SN2 (bimolecular, Walden inversion) mechanisms, β-elimination (Zaitsev’s rule), optical chirality, and haloarene nucleophilic/electrophilic reactions.',
      formulas: [
        { name: 'SN1 vs SN2 Reactivity', expr: 'SN1: 3° > 2° > 1° (Rate = k[R-X])  |  SN2: 1° > 2° > 3° (Rate = k[R-X][Nu⁻])', vars: 'SN1 = two steps; SN2 = single concerted inversion' },
      ],
      illustrations: [
        {
          title: 'SN2 Inversion with (CH₃)Br + OH⁻',
          given: 'Primary bromomethane reacts with aqueous KOH.',
          steps: [
            'Backside attack by OH⁻ forms a pentacoordinate transition state.',
            'Br⁻ leaves with 100% inversion of configuration (SN2).',
          ],
          answer: 'Methanol via concerted SN2 inversion.',
        },
      ],
    },
    {
      id: 'chem_c12_alcohols_phenols',
      classLevel: 'Class 12',
      subject: 'Chemistry',
      chapter: 'Alcohols, Phenols and Ethers',
      keywords: ['alcohols phenols and ethers', 'lucas test', 'kolbe reaction', 'reimer tiemann', 'williamson synthesis', 'acidic phenol'],
      overview: 'Class 12 Alcohols, Phenols and Ethers covers preparation (hydroboration-oxidation, Grignard), Lucas test (1°/2°/3° alcohols), phenol acidity & named reactions (Kolbe’s, Reimer–Tiemann), and Williamson ether synthesis.',
      formulas: [
        { name: 'Williamson Ether Synthesis', expr: 'R-O⁻Na⁺ + R’-X → R-O-R’ + NaX', vars: 'Alkyl halide R’-X must be 1° to avoid elimination' },
        { name: 'Phenol Acidity Order', expr: 'Nitrophenol > Phenol > H₂O > Alcohol', vars: 'Phenoxide ion is resonance-stabilized' },
      ],
      illustrations: [
        {
          title: 'Preparing tert-Butyl Methyl Ether',
          given: 'Choose reactants for Williamson synthesis of (CH₃)₃C-O-CH₃.',
          steps: [
            'Use 1° halide (CH₃Br) + bulky alkoxide ((CH₃)₃C-O⁻Na⁺) to ensure SN2.',
            'Reversing them (using tert-butyl bromide) would yield an alkene instead.',
          ],
          answer: '(CH₃)₃C-ONa + CH₃Br → (CH₃)₃C-O-CH₃.',
        },
      ],
    },
    {
      id: 'chem_c12_aldehydes_ketones',
      classLevel: 'Class 12',
      subject: 'Chemistry',
      chapter: 'Aldehydes, Ketones and Carboxylic Acids',
      keywords: ['aldehydes ketones and carboxylic acids', 'tollens fehling test', 'aldol condensation', 'cannizzaro reaction', 'clemmensen wolff kishner', 'hvz reaction'],
      overview: 'Class 12 Aldehydes, Ketones and Carboxylic Acids covers nucleophilic addition, Tollens’ & Fehling’s tests, Aldol condensation (α-H present), Cannizzaro disproportionation (no α-H), Clemmensen/Wolff-Kishner reductions, and carboxylic acid acidity.',
      formulas: [
        { name: 'Aldol vs Cannizzaro Rule', expr: 'α-H present → Aldol Condensation  |  No α-H (HCHO, C₆H₅CHO) → Cannizzaro', vars: 'In dilute vs concentrated alkali' },
      ],
      illustrations: [
        {
          title: 'Distinguishing Propanal and Propanone',
          given: 'Propanal (aldehyde) vs Propanone (ketone).',
          steps: [
            'Warm both with Tollens’ reagent ([Ag(NH₃)₂]⁺).',
            'Propanal reduces Ag⁺ to a shiny silver mirror; Propanone gives no silver mirror.',
          ],
          answer: 'Propanal gives positive Tollens’ silver mirror test.',
        },
      ],
    },
    {
      id: 'chem_c12_amines',
      classLevel: 'Class 12',
      subject: 'Chemistry',
      chapter: 'Amines',
      keywords: ['amines chapter', 'gabriel phthalimide', 'hoffmann bromamide', 'hinsberg test', 'carbylamine', 'diazonium salts', 'basicity of amines'],
      overview: 'Class 12 Amines covers 1°/2°/3° amine basicity in gas vs. aqueous phase, Gabriel phthalimide & Hoffmann bromamide degradation, Hinsberg & carbylamine identification tests, and benzene diazonium salt coupling reactions.',
      formulas: [
        { name: 'Aqueous Basicity (Methyl vs Ethyl)', expr: 'Methyl: 2° > 1° > 3° > NH₃  |  Ethyl: 2° > 3° > 1° > NH₃', vars: 'Balance of +I effect, solvation, and steric hindrance' },
        { name: 'Hoffmann Bromamide', expr: 'R-CONH₂ + Br₂ + 4NaOH → R-NH₂ + Na₂CO₃ + 2NaBr + 2H₂O', vars: 'Amine has 1 fewer carbon than amide' },
      ],
      illustrations: [
        {
          title: 'Step-Down Synthesis via Hoffmann Bromamide',
          given: 'Convert Propanamide (CH₃CH₂CONH₂) to Ethanamine.',
          steps: [
            'Treat propanamide with Br₂ + 4NaOH → loses carbonyl carbon as Na₂CO₃.',
            'Product = CH₃CH₂NH₂ (Ethanamine).',
          ],
          answer: 'Ethanamine (1 carbon shorter).',
        },
      ],
    },
    {
      id: 'chem_c12_biomolecules',
      classLevel: 'Class 12',
      subject: 'Chemistry',
      chapter: 'Biomolecules',
      keywords: ['chemistry biomolecules', 'biomolecules chemistry', 'carbohydrates glucose fructose', 'zwitterion amino acids', 'peptide bond', 'denaturation of proteins', 'vitamins nucleic acids'],
      overview: 'Class 12 Chemistry Biomolecules covers carbohydrate classification (monosaccharides/glucose/fructose, glycosidic linkage, sucrose/starch/cellulose), amino acids (zwitterions) & protein 1°–4° structures/denaturation, vitamins (fat vs water soluble), and DNA/RNA nucleotides.',
      formulas: [
        { name: 'Peptide Linkage', expr: '-COOH + H₂N- → -CO-NH- (Amide/Peptide bond) + H₂O', vars: 'n amino acids form (n - 1) peptide bonds' },
        { name: 'Sucrose Inversion', expr: 'C₁₂H₂₂O₁₁ (Dextro) + H₂O → C₆H₁₂O₆ (Glucose) + C₆H₁₂O₆ (Fructose) (Net Laevo)', vars: 'Invert sugar' },
      ],
      illustrations: [
        {
          title: 'Zwitterion Form of Glycine',
          given: 'Glycine (H₂N-CH₂-COOH) in neutral aqueous solution.',
          steps: [
            'Basic -NH₂ accepts H⁺ and acidic -COOH donates H⁺.',
            'Forms dipolar ion ⁺H₃N-CH₂-COO⁻ (amphoteric behavior).',
          ],
          answer: '⁺H₃N-CH₂-COO⁻ (Zwitterion).',
        },
      ],
    },

    // ================= 4. BIOLOGY: CLASS 10 (5 CHAPTERS) =================
    {
      id: 'bio_c10_life_processes',
      classLevel: 'Class 10',
      subject: 'Biology',
      chapter: 'Life Processes',
      keywords: ['life processes', 'autotrophic heterotrophic nutrition', 'aerobic anaerobic respiration', 'human heart double circulation', 'nephron excretion', 'xylem phloem'],
      overview: 'Class 10 Life Processes covers the four essential maintenance systems in living organisms: Nutrition (photosynthesis & human digestion), Respiration (aerobic vs. anaerobic ATP release), Transportation (human double circulation, xylem/phloem), and Excretion (nephron filtration).',
      formulas: [
        { name: 'Photosynthesis Equation', expr: '6CO₂ + 6H₂O + Sunlight → C₆H₁₂O₆ + 6O₂', vars: 'Occurs in chlorophyll-containing chloroplasts' },
        { name: 'Aerobic Respiration', expr: 'C₆H₁₂O₆ + 6O₂ → 6CO₂ + 6H₂O + 38 ATP', vars: 'Pyruvate breakdown in mitochondria' },
      ],
      illustrations: [
        {
          title: 'Aerobic vs. Anaerobic Energy Yield',
          given: 'Compare ATP generated from 1 glucose molecule in muscle cells with and without sufficient oxygen.',
          steps: [
            'With O₂ (mitochondria): Glucose → Pyruvate → CO₂ + H₂O + ~38 ATP',
            'Without O₂ (vigorous exercise): Pyruvate → Lactic Acid + 2 ATP (causes cramps)',
          ],
          answer: 'Aerobic yields ~38 ATP vs. 2 ATP in anaerobic lactic acid fermentation.',
        },
      ],
    },
    {
      id: 'bio_c10_control_coordination',
      classLevel: 'Class 10',
      subject: 'Biology',
      chapter: 'Control and Coordination',
      keywords: ['class 10 control and coordination', 'control and coordination', 'reflex arc', 'synapse', 'plant tropism', 'auxin', 'endocrine hormones'],
      overview: 'Class 10 Control and Coordination explains electrical-chemical signaling in animals (neurons, synapse, reflex arc, fore/mid/hindbrain), plant tropic movements (phototropism via auxin), and endocrine hormones (insulin, adrenaline, thyroxine).',
      formulas: [
        { name: 'Reflex Arc Pathway', expr: 'Receptor → Sensory Neuron → Spinal Cord → Motor Neuron → Effector', vars: 'Fast involuntary protective response' },
      ],
      illustrations: [
        {
          title: 'How Auxin Bends a Shoot Toward Light',
          given: 'Sunlight shines from the right side of a growing plant stem.',
          steps: [
            'Auxin diffuses toward the shaded (left) side of the shoot tip.',
            'Higher auxin stimulates faster cell elongation on the shaded left side, bending the shoot right toward light.',
          ],
          answer: 'Positive phototropism caused by unequal auxin distribution.',
        },
      ],
    },
    {
      id: 'bio_c10_reproduce',
      classLevel: 'Class 10',
      subject: 'Biology',
      chapter: 'How do Organisms Reproduce?',
      keywords: ['how do organisms reproduce', 'binary fission', 'budding regeneration', 'vegetative propagation', 'flower pollination', 'puberty menstruation'],
      overview: 'Class 10 How do Organisms Reproduce? compares asexual modes (binary/multiple fission, budding, fragmentation, spore formation, vegetative propagation) with sexual reproduction in flowering plants and humans, plus reproductive health.',
      formulas: [
        { name: 'Binary Fission Growth', expr: 'N = N₀ × 2ⁿ', vars: 'N₀ = initial cells, n = number of division generations' },
      ],
      illustrations: [
        {
          title: 'Amoeba vs. Leishmania Binary Fission',
          given: 'Compare cell division planes in Amoeba and Leishmania.',
          steps: [
            'Amoeba has an irregular shape and splits along any plane.',
            'Leishmania has a whip-like flagellum at one end, so binary fission occurs in a definite longitudinal plane.',
          ],
          answer: 'Amoeba divides in any plane; Leishmania divides longitudinally.',
        },
      ],
    },
    {
      id: 'bio_c10_heredity',
      classLevel: 'Class 10',
      subject: 'Biology',
      chapter: 'Heredity',
      keywords: ['class 10 heredity', 'heredity chapter', 'mendels laws', 'monohybrid dihybrid', 'sex determination', 'xx xy'],
      overview: 'Class 10 Heredity explains variation accumulation during reproduction, Mendel’s laws of dominance, segregation, and independent assortment (3:1 and 9:3:3:1 ratios), and human XX/XY sex determination.',
      formulas: [
        { name: 'Monohybrid F₂ Ratios', expr: 'Phenotypic = 3 : 1  |  Genotypic = 1 : 2 : 1', vars: 'Cross Tt × Tt → TT, 2Tt, tt' },
        { name: 'Dihybrid F₂ Ratio', expr: 'Phenotypic = 9 : 3 : 3 : 1', vars: 'Cross RrYy × RrYy' },
      ],
      illustrations: [
        {
          title: 'Human Sex Determination Probability',
          given: 'Mother (XX) and Father (XY) have a child.',
          steps: [
            'Mother always contributes an X chromosome.',
            'Father contributes X (50% → XX girl) or Y (50% → XY boy).',
          ],
          answer: '50% probability of a boy (XY) or girl (XX), determined by father’s sperm.',
        },
      ],
    },
    {
      id: 'bio_c10_environment',
      classLevel: 'Class 10',
      subject: 'Biology',
      chapter: 'Our Environment',
      keywords: ['our environment', '10 percent energy law', 'food chain food web', 'biological magnification', 'ozone depletion', 'biodegradable'],
      overview: 'Class 10 Our Environment covers biotic/abiotic ecosystem components, unidirectional 10% energy flow across trophic levels, biological magnification of pesticides, ozone layer protection (CFCs), and waste management.',
      formulas: [
        { name: '10% Energy Transfer Law', expr: 'E_next = 0.10 × E_current', vars: '90% of energy is lost as heat/metabolism at each step' },
      ],
      illustrations: [
        {
          title: '10% Law in a 4-Step Food Chain',
          given: 'Plants capture 10,000 J of solar energy in a Grass → Grasshopper → Frog → Snake chain.',
          steps: [
            'Grasshopper = 10% of 10,000 = 1,000 J',
            'Frog = 10% of 1,000 = 100 J → Snake = 10% of 100 = 10 J',
          ],
          answer: '10 J reaches the Snake.',
        },
      ],
    },

    // ================= 4B. BIOLOGY: CLASS 11 (20 CHAPTERS) =================
    {
      id: 'bio_c11_living_world',
      classLevel: 'Class 11',
      subject: 'Biology',
      chapter: 'The Living World',
      keywords: ['the living world', 'binomial nomenclature', 'taxonomy', 'taxonomic hierarchy', 'icbn iczn'],
      overview: 'Class 11 The Living World defines biodiversity, Linnaeus’s binomial nomenclature rules, and the 7-rank taxonomic hierarchy (Kingdom, Phylum/Division, Class, Order, Family, Genus, Species).',
      formulas: [
        { name: 'Taxonomic Hierarchy', expr: 'Kingdom → Phylum → Class → Order → Family → Genus → Species', vars: 'Specificity increases from Kingdom to Species' },
      ],
      illustrations: [
        {
          title: 'Writing a Scientific Name Correctly',
          given: 'Mango has genus Mangifera and species indica.',
          steps: [
            'Capitalize Genus (Mangifera), lowercase species (indica).',
            'Italicize in print or underline separately when handwritten: Mangifera indica Linn.',
          ],
          answer: 'Mangifera indica.',
        },
      ],
    },
    {
      id: 'bio_c11_classification',
      classLevel: 'Class 11',
      subject: 'Biology',
      chapter: 'Biological Classification',
      keywords: ['biological classification', 'five kingdom classification', 'monera', 'protista', 'fungi', 'viruses viroids lichens'],
      overview: 'Class 11 Biological Classification covers Whittaker’s Five-Kingdom system (Monera, Protista, Fungi, Plantae, Animalia), archaebacteria/eubacteria, fungal classes, and acellular viruses, viroids, prions, and lichens.',
      formulas: [
        { name: 'Bacterial Exponential Growth', expr: 'N = N₀ × 2^(t / g)', vars: 'g = generation time (e.g., 20 min for E. coli)' },
      ],
      illustrations: [
        {
          title: 'E. coli Division in 1 Hour',
          given: '1 bacterium divides every 20 minutes for 60 minutes.',
          steps: [
            'Number of generations n = 60 / 20 = 3',
            'N = 1 × 2³ = 8 bacteria',
          ],
          answer: '8 bacterial cells.',
        },
      ],
    },
    {
      id: 'bio_c11_plant_kingdom',
      classLevel: 'Class 11',
      subject: 'Biology',
      chapter: 'Plant Kingdom',
      keywords: ['plant kingdom', 'algae', 'bryophytes', 'pteridophytes', 'gymnosperms', 'angiosperms', 'alternation of generations'],
      overview: 'Class 11 Plant Kingdom classifies Algae (Chlorophyceae, Phaeophyceae, Rhodophyceae), Bryophytes (amphibians of plant kingdom), Pteridophytes, Gymnosperms (naked seeds), and Angiosperms (flowering plants).',
      formulas: [
        { name: 'Ploidy in Angiosperm Endosperm', expr: 'PEN = 3n (Triploid)', vars: 'Fusion of male gamete (n) + 2 polar nuclei (n+n)' },
      ],
      illustrations: [
        {
          title: 'Ploidy of Gametophyte vs Sporophyte',
          given: 'An angiosperm leaf cell (2n) has 24 chromosomes. Find chromosome count in pollen grain and endosperm.',
          steps: [
            'Pollen grain (gametophyte) is haploid (n) = 24 / 2 = 12',
            'Endosperm (PEN) is triploid (3n) = 3 × 12 = 36',
          ],
          answer: 'Pollen = 12, Endosperm = 36 chromosomes.',
        },
      ],
    },
    {
      id: 'bio_c11_animal_kingdom',
      classLevel: 'Class 11',
      subject: 'Biology',
      chapter: 'Animal Kingdom',
      keywords: ['animal kingdom', 'coelom', 'symmetry', 'porifera cnidaria', 'arthropoda mollusca', 'chordata'],
      overview: 'Class 11 Animal Kingdom classifies animals by symmetry, germ layers, coelom, and segmentation across phyla from Porifera, Cnidaria, Platyhelminthes, Annelida, Arthropoda, Mollusca, and Echinodermata to Chordata.',
      formulas: [
        { name: 'Body Plan Criteria', expr: 'Symmetry + Germ Layers (Diplo/Triploblastic) + Coelom + Notochord', vars: 'Defines phylum placement' },
      ],
      illustrations: [
        {
          title: 'Identifying Chordate Features',
          given: 'List the 4 diagnostic traits shared by all Chordates.',
          steps: [
            '1. Dorsal hollow nerve cord; 2. Notochord',
            '3. Paired pharyngeal gill slits; 4. Post-anal tail',
          ],
          answer: 'All four traits appear at least in the embryonic stage of every chordate.',
        },
      ],
    },
    {
      id: 'bio_c11_morphology_plants',
      classLevel: 'Class 11',
      subject: 'Biology',
      chapter: 'Morphology of Flowering Plants',
      keywords: ['morphology of flowering plants', 'root stem leaf', 'placentation', 'aestivation', 'floral formula', 'solanaceae'],
      overview: 'Class 11 Morphology of Flowering Plants examines external adaptations of roots, stems, leaves, inflorescences, flower parts, aestivation, placentation, fruits, seeds, and floral formulas.',
      formulas: [
        { name: 'Solanaceae Floral Formula', expr: '⊕ ⚥ K(5) C(5) A5 G(2)', vars: 'Actinomorphic, bisexual, 5 fused sepals/petals, epipetalous stamens, bicarpellary' },
      ],
      illustrations: [
        {
          title: 'Reading a Floral Formula',
          given: 'Interpret ⊕ ⚥ K(5) C(5) A5 G(2).',
          steps: [
            '⊕ = radial symmetry; ⚥ = bisexual flower',
            'K(5) = 5 fused sepals; C(5) = 5 fused petals; A5 = 5 free stamens; G(2) = superior bicarpellary syncarpous ovary',
          ],
          answer: 'Represents family Solanaceae (e.g., potato, tomato).',
        },
      ],
    },
    {
      id: 'bio_c11_anatomy_plants',
      classLevel: 'Class 11',
      subject: 'Biology',
      chapter: 'Anatomy of Flowering Plants',
      keywords: ['anatomy of flowering plants', 'meristematic tissue', 'parenchyma collenchyma sclerenchyma', 'vascular bundles', 'dicot monocot stem root'],
      overview: 'Class 11 Anatomy of Flowering Plants studies internal plant tissues (meristems, simple/complex tissues, epidermal/ground/vascular systems) and anatomical differences between dicot and monocot roots, stems, and leaves.',
      formulas: [
        { name: 'Vascular Bundle Types', expr: 'Radial (Roots)  |  Conjoint Open (Dicot Stem)  |  Conjoint Closed (Monocot Stem)', vars: 'Open = cambium present for secondary growth' },
      ],
      illustrations: [
        {
          title: 'Distinguishing Dicot vs Monocot Stem',
          given: 'A stem cross-section shows vascular bundles arranged in a ring with cambium.',
          steps: [
            'Ring arrangement + open bundles (cambium present) → Dicot stem.',
            'Scattered closed bundles without cambium → Monocot stem.',
          ],
          answer: 'Dicot stem.',
        },
      ],
    },
    {
      id: 'bio_c11_structural_animals',
      classLevel: 'Class 11',
      subject: 'Biology',
      chapter: 'Structural Organisation in Animals',
      keywords: ['structural organisation in animals', 'epithelial connective muscular neural tissue', 'frog anatomy'],
      overview: 'Class 11 Structural Organisation in Animals covers the four primary animal tissues (epithelial, connective, muscular, neural) and organ-system morphology/anatomy of the frog (Rana tigrina).',
      formulas: [
        { name: 'Frog Heart Chambers', expr: '3 Chambers (2 Atria + 1 Ventricle)', vars: 'Mixed oxygenated and deoxygenated blood' },
      ],
      illustrations: [
        {
          title: 'Classifying Animal Tissues by Function',
          given: 'Match lining, binding, movement, and rapid signaling to the 4 tissues.',
          steps: [
            'Lining/protection → Epithelial; Support/binding (blood, bone) → Connective',
            'Movement → Muscular; Rapid electrical signaling → Neural',
          ],
          answer: 'Epithelial, Connective, Muscular, Neural.',
        },
      ],
    },
    {
      id: 'bio_c11_cell_unit',
      classLevel: 'Class 11',
      subject: 'Biology',
      chapter: 'Cell - The Unit of Life',
      keywords: ['cell the unit of life', 'fluid mosaic model', 'prokaryotic eukaryotic', 'mitochondria chloroplast', 'endomembrane system', 'ribosomes'],
      overview: 'Class 11 Cell - The Unit of Life details cell theory, prokaryotic vs. eukaryotic cells, the fluid mosaic plasma membrane, endomembrane organelles (ER, Golgi, lysosomes, vacuoles), mitochondria, plastids, and cytoskeleton.',
      formulas: [
        { name: 'Microscope Magnification', expr: 'Magnification = Image Size / Actual Size', vars: 'Ribosomes: 70S (prokaryotes) vs 80S (eukaryotes)' },
        { name: 'Surface Area to Volume (Cube)', expr: 'SA : V = 6 / s', vars: 'Smaller cells exchange materials faster' },
      ],
      illustrations: [
        {
          title: 'Calculating Actual Cell Diameter',
          given: 'A cell image measures 20 mm (20,000 μm) under 400× magnification.',
          steps: [
            'Actual Size = 20,000 μm / 400 = 50 μm',
          ],
          answer: '50 μm.',
        },
      ],
    },
    {
      id: 'bio_c11_biomolecules',
      classLevel: 'Class 11',
      subject: 'Biology',
      chapter: 'Biomolecules',
      keywords: ['biomolecules', 'amino acids proteins', 'polysaccharides lipids', 'nucleic acids', 'enzymes km vmax', 'michaelis menten'],
      overview: 'Class 11 Biomolecules examines primary/secondary metabolites, carbohydrates, proteins (peptide bonds, 1°–4° structure), lipids, nucleic acids, and enzyme kinetics (activation energy, Km, competitive inhibition).',
      formulas: [
        { name: 'Michaelis–Menten Enzyme Rate', expr: 'v = (V_max [S]) / (K_m + [S])', vars: 'K_m = substrate conc. at half V_max' },
        { name: 'Peptide Bonds in Chain', expr: 'Peptide Bonds = n - 1', vars: 'n = number of amino acids' },
      ],
      illustrations: [
        {
          title: 'Competitive Inhibition Effect on Km and Vmax',
          given: 'Malonate competes with succinate for succinate dehydrogenase.',
          steps: [
            'High substrate [S] can outcompete malonate, so V_max stays unchanged.',
            'More substrate is needed to reach half V_max, so apparent K_m increases.',
          ],
          answer: 'V_max unchanged, apparent K_m increases.',
        },
      ],
    },
    {
      id: 'bio_c11_cell_cycle',
      classLevel: 'Class 11',
      subject: 'Biology',
      chapter: 'Cell Cycle and Cell Division',
      keywords: ['cell cycle and cell division', 'interphase g1 s g2', 'mitosis', 'meiosis', 'crossing over', 'chiasmata'],
      overview: 'Class 11 Cell Cycle and Cell Division explains Interphase (G1, S DNA replication, G2), equational Mitosis (prophase, metaphase, anaphase, telophase), and reductional Meiosis I & II with pachytene crossing over.',
      formulas: [
        { name: 'Mitotic Generations for N Cells', expr: 'Cells = 2ⁿ  |  Divisions needed = N - 1', vars: 'Each mitosis doubles cell count' },
        { name: 'DNA Content After S-Phase', expr: '2C → 4C (chromosome number 2n stays 2n)', vars: 'Sister chromatids double' },
      ],
      illustrations: [
        {
          title: 'Chromosome & DNA Count in S and Anaphase',
          given: 'A diploid cell has 2n = 16 chromosomes and 2C DNA in G1.',
          steps: [
            'After S-phase (G2): chromosomes = 16, DNA = 4C.',
            'After Meiosis I: chromosomes = 8 (n), DNA = 2C; After Meiosis II: chromosomes = 8, DNA = 1C.',
          ],
          answer: 'G2: (16, 4C); End of Meiosis II: (8, 1C).',
        },
      ],
    },
    {
      id: 'bio_c11_photosynthesis',
      classLevel: 'Class 11',
      subject: 'Biology',
      chapter: 'Photosynthesis in Higher Plants',
      keywords: ['photosynthesis in higher plants', 'light reaction', 'z scheme', 'calvin cycle', 'c3 c4 plants', 'photorespiration', 'rubisco'],
      overview: 'Class 11 Photosynthesis in Higher Plants covers chloroplast pigments, Photosystems I & II (Z-scheme, photolysis, chemiosmotic ATP synthesis), Calvin (C3) cycle, Hatch-Slack (C4/Kranz anatomy) pathway, and Blackman’s limiting factors.',
      formulas: [
        { name: 'Calvin Cycle Cost (per Glucose)', expr: '6CO₂ + 18 ATP + 12 NADPH → 1 C₆H₁₂O₆', vars: '3 ATP & 2 NADPH per CO₂ fixed in C3' },
        { name: 'C4 Pathway Cost (per Glucose)', expr: '6CO₂ + 30 ATP + 12 NADPH → 1 C₆H₁₂O₆', vars: 'Avoids photorespiration losses' },
      ],
      illustrations: [
        {
          title: 'ATP & NADPH Needed for 3 Glucose Molecules in C3',
          given: '1 glucose in C3 cycle requires 18 ATP and 12 NADPH.',
          steps: [
            'For 3 glucose: ATP = 3 × 18 = 54 ATP; NADPH = 3 × 12 = 36 NADPH',
          ],
          answer: '54 ATP and 36 NADPH.',
        },
      ],
    },
    {
      id: 'bio_c11_respiration_plants',
      classLevel: 'Class 11',
      subject: 'Biology',
      chapter: 'Respiration in Plants',
      keywords: ['respiration in plants', 'glycolysis', 'krebs cycle', 'electron transport system', 'oxidative phosphorylation', 'respiratory quotient'],
      overview: 'Class 11 Respiration in Plants details glycolysis (EMP pathway in cytoplasm), link reaction, Krebs (TCA) cycle in mitochondrial matrix, Electron Transport System (ETS), and Respiratory Quotient (RQ).',
      formulas: [
        { name: 'Respiratory Quotient (RQ)', expr: 'RQ = Volume of CO₂ evolved / Volume of O₂ consumed', vars: 'Carbs = 1.0, Fats ≈ 0.7, Proteins ≈ 0.9' },
        { name: 'Net Glycolysis Yield', expr: 'Glucose → 2 Pyruvate + 2 ATP + 2 NADH', vars: 'Universal in all living cells' },
      ],
      illustrations: [
        {
          title: 'Computing Respiratory Quotient of Glucose',
          given: 'C₆H₁₂O₆ + 6O₂ → 6CO₂ + 6H₂O + Energy.',
          steps: [
            'RQ = 6 CO₂ / 6 O₂ = 1.0',
          ],
          answer: 'RQ = 1.0 for carbohydrates.',
        },
      ],
    },
    {
      id: 'bio_c11_plant_growth',
      classLevel: 'Class 11',
      subject: 'Biology',
      chapter: 'Plant Growth and Development',
      keywords: ['plant growth and development', 'arithmetic geometric growth', 'auxin gibberellin cytokinin', 'ethylene aba', 'photoperiodism', 'vernalization'],
      overview: 'Class 11 Plant Growth and Development analyzes arithmetic vs. geometric (sigmoid) growth, dedifferentiation/redifferentiation, the five PGRs (Auxin, Gibberellin, Cytokinin, Ethylene, ABA), photoperiodism, and vernalization.',
      formulas: [
        { name: 'Arithmetic Growth', expr: 'L_t = L₀ + r t', vars: 'Linear growth (e.g., root elongation)' },
        { name: 'Geometric (Exponential) Growth', expr: 'W₁ = W₀ e^(r t)', vars: 'r = relative growth rate' },
      ],
      illustrations: [
        {
          title: 'Absolute vs Relative Growth Rate',
          given: 'Leaf A grows from 5 cm² to 10 cm²; Leaf B grows from 50 cm² to 55 cm² in 1 day.',
          steps: [
            'Absolute growth = +5 cm² for both.',
            'Relative growth: Leaf A = 5/5 = 100%, Leaf B = 5/50 = 10%.',
          ],
          answer: 'Same absolute growth (5 cm²), higher relative growth in Leaf A (100%).',
        },
      ],
    },
    {
      id: 'bio_c11_digestion',
      classLevel: 'Class 11',
      subject: 'Biology',
      chapter: 'Digestion and Absorption',
      keywords: ['digestion and absorption', 'alimentary canal', 'dental formula', 'salivary amylase pepsin trypsin', 'bile', 'villi'],
      overview: 'Class 11 Digestion and Absorption covers the human alimentary canal, dental formula, digestive glands (salivary, gastric, liver/bile, pancreas, intestinal), enzymatic hydrolysis, and villi/lacteal nutrient absorption.',
      formulas: [
        { name: 'Adult Human Dental Formula', expr: '2123 / 2123 (× 2 = 32 teeth)', vars: 'Incisors 2, Canines 1, Premolars 2, Molars 3 per quadrant' },
      ],
      illustrations: [
        {
          title: 'Role of Bile Without Enzymes',
          given: 'Bile contains no digestive enzymes yet is essential for fat digestion.',
          steps: [
            'Bile salts emulsify large fat globules into tiny micelles, increasing surface area.',
            'Bile also creates alkaline pH (~7.8) for pancreatic lipase to act.',
          ],
          answer: 'Emulsifies fats and activates pancreatic lipase.',
        },
      ],
    },
    {
      id: 'bio_c11_breathing',
      classLevel: 'Class 11',
      subject: 'Biology',
      chapter: 'Breathing and Exchange of Gases',
      keywords: ['breathing and exchange of gases', 'tidal volume', 'vital capacity', 'oxygen dissociation curve', 'bohr effect', 'alveoli'],
      overview: 'Class 11 Breathing and Exchange of Gases covers respiratory mechanics, lung volumes/capacities (TV, IRV, ERV, RV, VC), alveolar partial-pressure gas exchange, O₂-hemoglobin sigmoid curve, and CO₂ transport as bicarbonate.',
      formulas: [
        { name: 'Vital Capacity & Total Lung Capacity', expr: 'VC = IRV + TV + ERV  |  TLC = VC + RV', vars: 'TV ≈ 500 mL, VC ≈ 3.5–4.5 L' },
        { name: 'Alveolar Ventilation', expr: 'VA = (TV - Dead Space) × Resp. Rate', vars: 'Dead space ≈ 150 mL' },
      ],
      illustrations: [
        {
          title: 'Calculating Vital Capacity',
          given: 'TV = 500 mL, IRV = 2500 mL, ERV = 1000 mL. Find Vital Capacity.',
          steps: [
            'VC = IRV + TV + ERV = 2500 + 500 + 1000 = 4,000 mL',
          ],
          answer: 'VC = 4,000 mL (4.0 L).',
        },
      ],
    },
    {
      id: 'bio_c11_body_fluids',
      classLevel: 'Class 11',
      subject: 'Biology',
      chapter: 'Body Fluids and Circulation',
      keywords: ['body fluids and circulation', 'blood groups abo rh', 'cardiac cycle', 'cardiac output', 'ecg', 'double circulation'],
      overview: 'Class 11 Body Fluids and Circulation covers plasma, formed elements (RBC, WBC, platelets), ABO/Rh blood grouping, coagulation, double circulation, cardiac cycle (0.8 s), ECG waves (P, QRS, T), and blood pressure.',
      formulas: [
        { name: 'Cardiac Output', expr: 'CO = Stroke Volume (SV) × Heart Rate (HR)', vars: 'Resting SV ≈ 70 mL, HR ≈ 72 bpm → CO ≈ 5 L/min' },
        { name: 'Cardiac Cycle Duration', expr: 'T = 60 / HR (seconds)', vars: '0.8 s at 75 bpm' },
      ],
      illustrations: [
        {
          title: 'Cardiac Output During Exercise',
          given: 'Heart rate rises to 140 bpm and stroke volume rises to 100 mL. Find Cardiac Output.',
          steps: [
            'CO = 140 × 100 = 14,000 mL/min = 14 L/min',
          ],
          answer: '14 L/min.',
        },
      ],
    },
    {
      id: 'bio_c11_excretion',
      classLevel: 'Class 11',
      subject: 'Biology',
      chapter: 'Excretory Products and their Elimination',
      keywords: ['excretory products and their elimination', 'ammonotelic ureotelic uricotelic', 'nephron', 'gfr', 'counter current mechanism', 'raas'],
      overview: 'Class 11 Excretory Products and their Elimination classifies nitrogenous wastes (ammonia, urea, uric acid), nephron ultrafiltration (GFR), selective reabsorption, Henle’s loop counter-current concentration, and RAAS/ADH regulation.',
      formulas: [
        { name: 'Glomerular Filtration Rate (GFR)', expr: 'GFR ≈ 125 mL/min (≈ 180 L/day)', vars: '99% of filtrate is reabsorbed' },
        { name: 'Net Filtration Pressure', expr: 'NFP = P_G - (P_B + P_C)', vars: 'Glomerular hydrostatic minus capsular & colloid osmotic pressures' },
      ],
      illustrations: [
        {
          title: 'Daily Urine Volume vs Filtrate',
          given: 'GFR = 180 L/day, and 99% of filtrate is reabsorbed.',
          steps: [
            'Excreted fraction = 1% of 180 L = 0.01 × 180 = 1.8 L/day',
          ],
          answer: '~1.8 Liters of urine per day.',
        },
      ],
    },
    {
      id: 'bio_c11_locomotion',
      classLevel: 'Class 11',
      subject: 'Biology',
      chapter: 'Locomotion and Movement',
      keywords: ['locomotion and movement', 'sarcomere', 'actin myosin', 'sliding filament theory', 'skeletal system', 'synovial joints'],
      overview: 'Class 11 Locomotion and Movement explains muscle types, sarcomere ultrastructure (actin/myosin, Z-lines, A/I/H bands), sliding filament contraction triggered by Ca²⁺, human axial/appendicular skeleton (206 bones), and joints.',
      formulas: [
        { name: 'Human Adult Bone Count', expr: 'Total = 206 (Axial 80 + Appendicular 126)', vars: 'Vertebral formula: C7 T12 L5 S1 C1' },
      ],
      illustrations: [
        {
          title: 'What Happens to Sarcomere Bands During Contraction?',
          given: 'Myosin heads pull actin filaments inward toward the M-line.',
          steps: [
            'I-band and H-zone shorten as thin filaments slide over thick filaments.',
            'A-band length remains unchanged.',
          ],
          answer: 'Sarcomere, I-band, and H-zone shorten; A-band stays constant.',
        },
      ],
    },
    {
      id: 'bio_c11_neural_control',
      classLevel: 'Class 11',
      subject: 'Biology',
      chapter: 'Neural Control and Coordination',
      keywords: ['neural control and coordination', 'resting membrane potential', 'action potential', 'depolarization', 'synapse', 'human brain', 'eye ear'],
      overview: 'Class 11 Neural Control and Coordination covers neuron structure, resting potential (-70 mV via Na⁺/K⁺ pump), action potential propagation, chemical/electrical synapses, central nervous system (fore/mid/hindbrain), and sensory organs.',
      formulas: [
        { name: 'Na⁺/K⁺ ATPase Ratio', expr: '3 Na⁺ out : 2 K⁺ in per ATP', vars: 'Maintains resting potential ≈ -70 mV' },
      ],
      illustrations: [
        {
          title: 'Depolarization vs Repolarization',
          given: 'A threshold stimulus arrives at an axon membrane.',
          steps: [
            'Voltage-gated Na⁺ channels open → Na⁺ rushes in → membrane depolarizes (+30 mV).',
            'Na⁺ channels close and K⁺ channels open → K⁺ exits → repolarization back to -70 mV.',
          ],
          answer: 'Na⁺ influx causes depolarization; K⁺ efflux causes repolarization.',
        },
      ],
    },
    {
      id: 'bio_c11_chemical_coordination',
      classLevel: 'Class 11',
      subject: 'Biology',
      chapter: 'Chemical Coordination and Integration',
      keywords: ['chemical coordination and integration', 'endocrine glands', 'hypothalamus pituitary', 'thyroid insulin', 'adrenal', 'second messenger camp'],
      overview: 'Class 11 Chemical Coordination and Integration details human endocrine glands (hypothalamus, pituitary, pineal, thyroid, parathyroid, thymus, adrenal, pancreas, gonads) and hormone mechanisms (membrane receptors/cAMP vs intracellular nuclear receptors).',
      formulas: [
        { name: 'Hormone Action Modes', expr: 'Peptide Hormones → Second Messenger (cAMP/IP₃/Ca²⁺)  |  Steroids → Nuclear DNA', vars: 'Feedback loops maintain homeostasis' },
      ],
      illustrations: [
        {
          title: 'Insulin vs Glucagon Blood Sugar Balance',
          given: 'Blood glucose rises sharply after a meal.',
          steps: [
            'Pancreatic β-cells secrete Insulin → liver/muscles absorb glucose and store glycogen (glycogenesis).',
            'During fasting, α-cells secrete Glucagon → glycogen breaks down to glucose (glycogenolysis).',
          ],
          answer: 'Insulin lowers blood glucose; Glucagon raises it.',
        },
      ],
    },

    // ================= 4C. BIOLOGY: CLASS 12 (14 CHAPTERS) =================
    {
      id: 'bio_c12_plant_repro',
      classLevel: 'Class 12',
      subject: 'Biology',
      chapter: 'Sexual Reproduction in Flowering Plants',
      keywords: ['sexual reproduction in flowering plants', 'microsporogenesis', 'megasporogenesis', 'double fertilization', 'triple fusion', 'apomixis polyembryony'],
      overview: 'Class 12 Sexual Reproduction in Flowering Plants covers stamen/pollen development, ovule/7-celled 8-nucleate embryo sac, pollination agents, outbreeding devices, double fertilization (syngamy + triple fusion), endosperm, and apomixis.',
      formulas: [
        { name: 'Double Fertilization', expr: 'Syngamy (n + n → 2n Zygote) + Triple Fusion (n + 2n → 3n PEN)', vars: 'Unique to Angiosperms' },
        { name: 'Meiotic Divisions for Seeds', expr: '100 Seeds require 100 + 100/4 = 125 Meiotic Divisions', vars: '100 megaspore mother cells + 25 microspore mother cells' },
      ],
      illustrations: [
        {
          title: 'Meiotic Divisions to Produce 200 Seeds',
          given: 'Find minimum meiotic divisions to form 200 wheat grains.',
          steps: [
            'For 200 eggs: 200 meioses (1 functional egg per meiosis).',
            'For 200 pollen grains: 200 / 4 = 50 meioses (4 pollen per meiosis) → Total = 250.',
          ],
          answer: '250 meiotic divisions.',
        },
      ],
    },
    {
      id: 'bio_c12_human_repro',
      classLevel: 'Class 12',
      subject: 'Biology',
      chapter: 'Human Reproduction',
      keywords: ['human reproduction', 'spermatogenesis', 'oogenesis', 'menstrual cycle', 'lh surge', 'fertilization implantation', 'placenta'],
      overview: 'Class 12 Human Reproduction covers male/female reproductive anatomy, gametogenesis (spermatogenesis vs. oogenesis), hormonal regulation of the 28-day menstrual cycle, fertilization in the ampullary region, blastocyst implantation, and parturition.',
      formulas: [
        { name: 'Gametes per Meiosis', expr: '1 Spermatogonium → 4 Sperms  |  1 Oogonium → 1 Ovum + Polar Bodies', vars: 'LH surge on day 14 triggers ovulation' },
      ],
      illustrations: [
        {
          title: 'Sperms vs Ova from 50 Mother Cells',
          given: '50 primary spermatocytes and 50 primary oocytes undergo meiosis.',
          steps: [
            '50 primary spermatocytes × 4 = 200 functional sperms.',
            '50 primary oocytes × 1 = 50 functional ova.',
          ],
          answer: '200 sperms and 50 ova.',
        },
      ],
    },
    {
      id: 'bio_c12_repro_health',
      classLevel: 'Class 12',
      subject: 'Biology',
      chapter: 'Reproductive Health',
      keywords: ['reproductive health', 'contraception', 'iuds', 'amniocentesis', 'stis', 'ivf zift gift icsi', 'infertility'],
      overview: 'Class 12 Reproductive Health covers population stabilization, contraceptive methods (natural, barriers, IUDs, oral pills, surgical sterilization), MTP, STIs, and Assisted Reproductive Technologies (IVF-ET, ZIFT, GIFT, ICSI).',
      formulas: [
        { name: 'ART Transfer Rules', expr: 'ZIFT (≤ 8 blastomeres → Fallopian tube)  |  IUT (> 8 blastomeres → Uterus)', vars: 'GIFT = gamete transfer into Fallopian tube' },
      ],
      illustrations: [
        {
          title: 'Choosing ZIFT vs IUT After IVF',
          given: 'An embryo fertilized in vitro reaches the 16-cell stage.',
          steps: [
            'Embryos up to 8 blastomeres go to the Fallopian tube (ZIFT).',
            'Embryos with > 8 blastomeres (like 16-cell) are transferred directly to the uterus (IUT).',
          ],
          answer: 'Intra Uterine Transfer (IUT).',
        },
      ],
    },
    {
      id: 'bio_c12_inheritance',
      classLevel: 'Class 12',
      subject: 'Biology',
      chapter: 'Principles of Inheritance and Variation',
      keywords: ['principles of inheritance and variation', 'incomplete dominance', 'codominance abo', 'linkage recombination', 'pedigree analysis', 'hemophilia down syndrome'],
      overview: 'Class 12 Principles of Inheritance and Variation covers Mendel’s laws, incomplete dominance (1:2:1), codominance (ABO blood group), polygenic traits, Morgan’s linkage & recombination mapping, sex-linked disorders (hemophilia, color blindness), and chromosomal aneuploidies.',
      formulas: [
        { name: 'Recombination Frequency', expr: 'RF (%) = (Recombinant Progeny / Total Progeny) × 100', vars: '1% RF = 1 centiMorgan (map unit)' },
        { name: 'Gamete Types', expr: 'Types of Gametes = 2ⁿ', vars: 'n = number of heterozygous gene pairs' },
      ],
      illustrations: [
        {
          title: 'Gamete Types for AaBbCc',
          given: 'Find number of distinct gametes produced by genotype AaBbCc.',
          steps: [
            'Number of heterozygous loci n = 3 (Aa, Bb, Cc)',
            'Gametes = 2³ = 8 distinct types',
          ],
          answer: '8 gamete types.',
        },
      ],
    },
    {
      id: 'bio_c12_molecular_inheritance',
      classLevel: 'Class 12',
      subject: 'Biology',
      chapter: 'Molecular Basis of Inheritance',
      keywords: ['molecular basis of inheritance', 'dna structure', 'chargaffs rule', 'semiconservative replication', 'transcription', 'genetic code', 'lac operon', 'dna fingerprinting'],
      overview: 'Class 12 Molecular Basis of Inheritance covers DNA packaging (nucleosomes), Hershey-Chase proof, semiconservative replication, transcription & splicing, the 64-codon genetic code, translation, Lac Operon regulation, Human Genome Project, and DNA fingerprinting.',
      formulas: [
        { name: 'Chargaff’s Rule', expr: '%A = %T  |  %G = %C  |  (A+G)/(T+C) = 1', vars: 'Base-pair complementarity' },
        { name: 'DNA Length', expr: 'Length = Base Pairs × 0.34 nm', vars: 'Human diploid DNA ≈ 6.6×10⁹ bp × 0.34 nm ≈ 2.2 m' },
      ],
      illustrations: [
        {
          title: 'Applying Chargaff’s Rule',
          given: 'A double-stranded DNA sample has 20% Adenine (A). Find T, G, and C percentages.',
          steps: [
            'T = A = 20% → A + T = 40%',
            'G + C = 100% - 40% = 60% → G = 30%, C = 30%',
          ],
          answer: 'T = 20%, G = 30%, C = 30%.',
        },
      ],
    },
    {
      id: 'bio_c12_evolution',
      classLevel: 'Class 12',
      subject: 'Biology',
      chapter: 'Evolution',
      keywords: ['class 12 evolution', 'evolution chapter', 'miller urey', 'homologous analogous', 'adaptive radiation', 'hardy weinberg principle', 'human evolution'],
      overview: 'Class 12 Evolution covers origin of life (Oparin-Haldane, Miller-Urey), homologous vs. analogous organs, Darwinian natural selection, adaptive radiation, Hardy–Weinberg equilibrium, genetic drift, and human evolutionary timeline.',
      formulas: [
        { name: 'Hardy–Weinberg Equilibrium', expr: 'p + q = 1  |  p² + 2pq + q² = 1', vars: 'p² = AA, 2pq = Aa, q² = aa' },
      ],
      illustrations: [
        {
          title: 'Hardy–Weinberg Heterozygote Frequency',
          given: 'In a population, recessive allele frequency q = 0.2. Find carrier (2pq) frequency.',
          steps: [
            'p = 1 - 0.2 = 0.8 → 2pq = 2 × 0.8 × 0.2 = 0.32',
          ],
          answer: '32% heterozygous carriers.',
        },
      ],
    },
    {
      id: 'bio_c12_human_health',
      classLevel: 'Class 12',
      subject: 'Biology',
      chapter: 'Human Health and Diseases',
      keywords: ['human health and diseases', 'typhoid malaria', 'innate acquired immunity', 'antibodies igg iga', 'hiv aids', 'cancer', 'vaccination'],
      overview: 'Class 12 Human Health and Diseases examines bacterial/viral/protozoan diseases (typhoid, pneumonia, malaria life cycle), innate vs. acquired immunity (B/T lymphocytes, antibody structure H₂L₂), vaccination, HIV/AIDS, cancer, and drug abuse.',
      formulas: [
        { name: 'Antibody Structure', expr: 'H₂L₂ (2 Heavy chains + 2 Light chains)', vars: 'Linked by disulfide bonds' },
      ],
      illustrations: [
        {
          title: 'Active vs Passive Immunity',
          given: 'Compare getting a tetanus toxoid vaccine vs receiving anti-tetanus serum.',
          steps: [
            'Vaccine introduces weakened/inactivated antigen → body makes its own antibodies & memory cells (Active, slow, long-lasting).',
            'Antitoxin serum supplies ready-made antibodies directly (Passive, fast, temporary).',
          ],
          answer: 'Vaccine = Active immunity; Ready-made serum = Passive immunity.',
        },
      ],
    },
    {
      id: 'bio_c12_food_production',
      classLevel: 'Class 12',
      subject: 'Biology',
      chapter: 'Strategies for Enhancement in Food Production',
      keywords: ['strategies for enhancement in food production', 'animal husbandry', 'moet', 'plant breeding', 'biofortification', 'single cell protein', 'tissue culture totipotency'],
      overview: 'Class 12 Strategies for Enhancement in Food Production covers dairy/poultry management, MOET (Multiple Ovulation Embryo Transfer), Green Revolution plant breeding, disease resistance, biofortification, Single Cell Protein (Spirulina), and plant tissue culture (totipotency, somaclones).',
      formulas: [
        { name: 'Micropropagation', expr: 'Explant + Nutrient Medium + Auxin/Cytokinin → Thousands of Somaclones', vars: 'Meristem culture yields virus-free plants' },
      ],
      illustrations: [
        {
          title: 'Recovering Virus-Free Plants from Infected Crops',
          given: 'A banana plant is infected with a viral disease. Which part can grow a healthy plant?',
          steps: [
            'The apical and axillary meristems divide faster than viral spread and remain virus-free.',
            'Culturing the meristem in vitro regenerates virus-free clones.',
          ],
          answer: 'Apical/axillary meristem tissue culture.',
        },
      ],
    },
    {
      id: 'bio_c12_microbes',
      classLevel: 'Class 12',
      subject: 'Biology',
      chapter: 'Microbes in Human Welfare',
      keywords: ['microbes in human welfare', 'lactobacillus', 'penicillin', 'cyclosporin a statins', 'sewage treatment bod', 'biogas', 'bacillus thuringiensis'],
      overview: 'Class 12 Microbes in Human Welfare highlights beneficial microbes in household foods (Lactobacillus, yeast), industrial antibiotics/bioactive molecules (Penicillin, Cyclosporin A, Statins), sewage BOD reduction, methanogen biogas, and Bt/mycorrhiza biofertilizers.',
      formulas: [
        { name: 'BOD & Water Pollution', expr: 'Higher BOD ∝ Higher Organic Waste', vars: 'Secondary sewage treatment lowers BOD via aerobic flocs' },
      ],
      illustrations: [
        {
          title: 'Interpreting BOD Values of Water Samples',
          given: 'Sample A has BOD = 400 mg/L; Sample B has BOD = 20 mg/L.',
          steps: [
            'BOD measures O₂ needed by microbes to oxidize organic matter.',
            'Sample A (400 mg/L) has far more organic pollution than Sample B.',
          ],
          answer: 'Sample A is heavily polluted; Sample B is relatively clean.',
        },
      ],
    },
    {
      id: 'bio_c12_biotech_principles',
      classLevel: 'Class 12',
      subject: 'Biology',
      chapter: 'Biotechnology - Principles and Processes',
      keywords: ['biotechnology principles and processes', 'restriction enzymes', 'ecori', 'plasmid pbr322', 'gel electrophoresis', 'pcr amplification', 'bioreactor'],
      overview: 'Class 12 Biotechnology - Principles and Processes covers genetic engineering tools (restriction endonucleases like EcoRI, palindromic sites, cloning vectors like pBR322, selectable markers), agarose gel electrophoresis, PCR (denaturation, annealing, extension), and bioreactors.',
      formulas: [
        { name: 'PCR DNA Amplification', expr: 'Copies = N₀ × 2ⁿ', vars: 'n = number of thermal cycles (Taq polymerase)' },
      ],
      illustrations: [
        {
          title: 'PCR Amplification After 10 Cycles',
          given: '1 double-stranded DNA template undergoes n = 10 PCR cycles.',
          steps: [
            'Copies = 1 × 2¹⁰ = 1,024 DNA molecules',
          ],
          answer: '1,024 copies.',
        },
      ],
    },
    {
      id: 'bio_c12_biotech_apps',
      classLevel: 'Class 12',
      subject: 'Biology',
      chapter: 'Biotechnology and its Applications',
      keywords: ['biotechnology and its applications', 'bt cotton', 'cry genes', 'rna interference', 'genetically engineered insulin', 'ada gene therapy', 'elisa'],
      overview: 'Class 12 Biotechnology and its Applications explores GM crops (Bt cotton Cry toxins, RNAi nematode resistance), recombinant human insulin (A and B chains), ADA deficiency gene therapy, molecular diagnostics (PCR, ELISA), transgenic animals, and biopiracy.',
      formulas: [
        { name: 'Recombinant Insulin Chains', expr: 'Pro-insulin (A + B + C) → Mature Insulin (A + B via disulfide bonds)', vars: 'Eli Lilly synthesized A & B chains separately in E. coli' },
      ],
      illustrations: [
        {
          title: 'Why Bt Toxin Kills Bollworm but Not Bacillus',
          given: 'Bacillus thuringiensis produces Cry protoxin.',
          steps: [
            'Inside the bacterium, Cry protein exists as an inactive protoxin.',
            'In the alkaline gut of the insect, protoxin converts to active toxin, binds midgut pores, and causes lysis.',
          ],
          answer: 'Activated only by the insect’s alkaline gut pH.',
        },
      ],
    },
    {
      id: 'bio_c12_organisms_populations',
      classLevel: 'Class 12',
      subject: 'Biology',
      chapter: 'Organisms and Populations',
      keywords: ['organisms and populations', 'population density', 'exponential logistic growth', 'carrying capacity', 'mutualism commensalism parasitism'],
      overview: 'Class 12 Organisms and Populations examines abiotic adaptations (regulators vs. conformers), population attributes (age pyramids, natality/mortality), exponential vs. Verhulst-Pearl logistic growth, and population interactions (mutualism, competition, predation, parasitism, commensalism).',
      formulas: [
        { name: 'Population Density Change', expr: 'N_{t+1} = N_t + [(B + I) - (D + E)]', vars: 'B = births, I = immigration, D = deaths, E = emigration' },
        { name: 'Exponential & Logistic Growth', expr: 'dN/dt = r N  |  dN/dt = r N ((K - N) / K)', vars: 'K = carrying capacity' },
      ],
      illustrations: [
        {
          title: 'Net Population Change',
          given: 'Initial N = 100, Births = 25, Immigration = 5, Deaths = 15, Emigration = 5.',
          steps: [
            'N_new = 100 + [(25 + 5) - (15 + 5)] = 100 + (30 - 20) = 110',
          ],
          answer: 'Population increases to 110.',
        },
      ],
    },
    {
      id: 'bio_c12_ecosystem',
      classLevel: 'Class 12',
      subject: 'Biology',
      chapter: 'Ecosystem',
      keywords: ['class 12 ecosystem', 'ecosystem chapter', 'gpp npp', 'decomposition', 'ecological pyramids', 'nutrient cycling'],
      overview: 'Class 12 Ecosystem covers productivity (GPP, NPP), decomposition steps (fragmentation, leaching, catabolism, humification, mineralization), 10% energy flow, upright/inverted ecological pyramids, and carbon/phosphorus nutrient cycles.',
      formulas: [
        { name: 'Net Primary Productivity', expr: 'NPP = GPP - R', vars: 'GPP = Gross Primary Productivity, R = respiration loss' },
        { name: '10% Trophic Transfer', expr: 'E_next = 0.10 × E_current', vars: 'Pyramid of energy is always upright' },
      ],
      illustrations: [
        {
          title: 'Calculating Net Primary Productivity (NPP)',
          given: 'A forest has GPP = 1,200 kcal/m²/yr and plant respiration R = 450 kcal/m²/yr.',
          steps: [
            'NPP = GPP - R = 1,200 - 450 = 750 kcal/m²/yr',
          ],
          answer: 'NPP = 750 kcal/m²/yr available to herbivores.',
        },
      ],
    },
    {
      id: 'bio_c12_biodiversity',
      classLevel: 'Class 12',
      subject: 'Biology',
      chapter: 'Biodiversity and its Conservation',
      keywords: ['biodiversity and its conservation', 'species area relationship', 'humboldt', 'evil quartet', 'in situ ex situ conservation', 'biodiversity hotspots'],
      overview: 'Class 12 Biodiversity and its Conservation explores genetic/species/ecological diversity, latitudinal gradients, Humboldt’s species-area relationship, the Evil Quartet of extinction, and in-situ (biosphere reserves, national parks, hotspots) vs. ex-situ (seed banks, zoos) conservation.',
      formulas: [
        { name: 'Species–Area Relationship', expr: 'S = C A^Z  |  log S = log C + Z log A', vars: 'S = species richness, A = area, Z ≈ 0.1–0.2 (0.6–1.2 on continents)' },
      ],
      illustrations: [
        {
          title: 'In-Situ vs Ex-Situ Conservation',
          given: 'Classify National Parks, Sacred Groves, Seed Banks, and Cryopreservation.',
          steps: [
            'On-site natural habitat protection → National Parks & Sacred Groves (In-situ).',
            'Off-site specialized facilities → Seed Banks & Cryopreservation (Ex-situ).',
          ],
          answer: 'National Parks/Sacred Groves = In-situ; Seed Banks/Cryopreservation = Ex-situ.',
        },
      ],
    },

    // ================= 5. ECONOMICS: CLASS 11 (7 CHAPTERS) =================
    {
      id: 'econ_c11_stats_intro',
      classLevel: 'Class 11',
      subject: 'Economics',
      chapter: 'Introduction to Statistics in Economics',
      keywords: ['introduction to statistics in economics', 'statistics in economics', 'scarcity choice', 'quantitative qualitative data'],
      overview: 'Class 11 Part A: Introduction to Statistics in Economics explains economic activities (consumption, production, distribution), scarcity as the root of economic problems, and how quantitative statistics summarizes and tests economic policies.',
      formulas: [
        { name: 'Economic Problem', expr: 'Unlimited Wants + Scarce Resources + Alternative Uses → Choice', vars: 'Requires statistical measurement for policy decisions' },
      ],
      illustrations: [
        {
          title: 'Distinguishing Quantitative vs Qualitative Economic Data',
          given: 'Classify monthly household income (₹45,000) vs literacy status (literate/illiterate).',
          steps: [
            'Monthly income is numerically measurable → Quantitative variable.',
            'Literacy status is a non-numeric attribute → Qualitative data.',
          ],
          answer: 'Income = Quantitative; Literacy status = Qualitative.',
        },
      ],
    },
    {
      id: 'econ_c11_data_collection',
      classLevel: 'Class 11',
      subject: 'Economics',
      chapter: 'Collection, Organisation and Presentation of Data',
      keywords: ['collection organisation and presentation of data', 'primary secondary data', 'census sample survey', 'frequency distribution', 'ogive histogram'],
      overview: 'Class 11 Part A: Collection, Organisation and Presentation of Data covers primary vs. secondary data, census vs. sample surveys (random & non-random sampling), frequency distributions (inclusive/exclusive), and tabular/diagrammatic/graphical presentation (bar, pie, histogram, ogive).',
      formulas: [
        { name: 'Class Mark & Width', expr: 'Mid-value = (Upper + Lower) / 2  |  Range = Max - Min', vars: 'Width h = Upper Limit - Lower Limit' },
      ],
      illustrations: [
        {
          title: 'Converting Inclusive to Exclusive Class Intervals',
          given: 'Inclusive classes: 10–19, 20–29, 30–39.',
          steps: [
            'Gap between 19 and 20 is 1 → Adjustment = 1 / 2 = 0.5',
            'Subtract 0.5 from lower limits, add 0.5 to upper limits: 9.5–19.5, 19.5–29.5, 29.5–39.5',
          ],
          answer: '9.5–19.5, 19.5–29.5, 29.5–39.5.',
        },
      ],
    },
    {
      id: 'econ_c11_stat_tools',
      classLevel: 'Class 11',
      subject: 'Economics',
      chapter: 'Statistical Tools and Interpretation',
      keywords: ['statistical tools and interpretation', 'mean median mode', 'karl pearson correlation', 'spearman rank correlation', 'index numbers', 'laspeyres paasche'],
      overview: 'Class 11 Part A: Statistical Tools and Interpretation covers Measures of Central Tendency (Arithmetic Mean, Median, Mode), Karl Pearson’s & Spearman’s Correlation (-1 to +1), and Index Numbers (Simple Aggregative, Laspeyres, Paasche, CPI).',
      formulas: [
        { name: 'Mean, Median & Empirical Mode', expr: 'x̄ = Σfx / Σf  |  Mode = 3 Median - 2 Mean', vars: 'Grouped Median = L + [(N/2 - cf)/f] × h' },
        { name: 'Karl Pearson’s Correlation', expr: 'r = Σ(x - x̄)(y - ȳ) / √[Σ(x - x̄)² Σ(y - ȳ)²]', vars: '-1 ≤ r ≤ +1' },
        { name: 'Index Numbers (Laspeyres / Simple)', expr: 'P₀₁ = (Σp₁ / Σp₀) × 100  |  Laspeyres = (Σp₁q₀ / Σp₀q₀) × 100', vars: 'p₁ = current price, p₀ = base price' },
      ],
      illustrations: [
        {
          title: 'Calculating Price Index (Simple Aggregative)',
          given: 'Base year prices (p₀): 20, 30, 50; Current year prices (p₁): 25, 35, 60.',
          steps: [
            'Σp₀ = 20 + 30 + 50 = 100; Σp₁ = 25 + 35 + 60 = 120',
            'P₀₁ = (120 / 100) × 100 = 120',
          ],
          answer: 'Price Index = 120 (20% average price rise).',
        },
      ],
    },
    {
      id: 'econ_c11_micro_ppf',
      classLevel: 'Class 11',
      subject: 'Economics',
      chapter: 'Introduction to Microeconomics & Production Possibility Frontier',
      keywords: ['introduction to microeconomics', 'production possibility frontier', 'ppf', 'ppc', 'opportunity cost', 'marginal rate of transformation', 'mrt'],
      overview: 'Class 11 Part B: Introduction to Microeconomics & PPF covers central economic problems (What, How, For Whom to produce), Positive vs. Normative economics, Opportunity Cost, and the concave Production Possibility Frontier (PPF) governed by increasing MRT.',
      formulas: [
        { name: 'Marginal Rate of Transformation', expr: 'MRT = ΔY / ΔX (units of Y sacrificed per unit of X gained)', vars: 'Slope of PPF; increasing MRT makes PPF concave to origin' },
      ],
      illustrations: [
        {
          title: 'Calculating Opportunity Cost & MRT on a PPF',
          given: 'Moving from Combination A (0 Guns, 100 Butter) to B (1 Gun, 90 Butter) and C (2 Guns, 70 Butter).',
          steps: [
            'From A → B: 10 Butter sacrificed for 1 Gun → MRT = 10',
            'From B → C: 20 Butter sacrificed for 1 Gun → MRT = 20 (increasing)',
          ],
          answer: 'MRT rises from 10 to 20, making the PPF concave.',
        },
      ],
    },
    {
      id: 'econ_c11_consumer_demand',
      classLevel: 'Class 11',
      subject: 'Economics',
      chapter: 'Consumer’s Equilibrium and Demand',
      keywords: ['consumers equilibrium and demand', 'total marginal utility', 'indifference curve', 'mrs', 'budget line', 'law of demand', 'price elasticity of demand'],
      overview: 'Class 11 Part B: Consumer’s Equilibrium and Demand explains Cardinal Utility (MU = P, MUx/Px = MUy/Py), Ordinal Indifference Curve equilibrium (MRSxy = Px/Py), Law of Demand, shifts vs. movements, and Price Elasticity of Demand (PED).',
      formulas: [
        { name: 'Utility & IC Equilibrium', expr: 'MUₙ = TUₙ - TUₙ₋₁  |  MRS_xy = ΔY / ΔX = P_x / P_y', vars: 'Budget Line: P_x X + P_y Y = M' },
        { name: 'Price Elasticity of Demand', expr: 'E_d = (%ΔQ) / (%ΔP) = (ΔQ / ΔP) × (P / Q)', vars: '|E_d| > 1 elastic, < 1 inelastic, = 1 unitary' },
      ],
      illustrations: [
        {
          title: 'Price Elasticity of Demand Calculation',
          given: 'Price falls from ₹10 to ₹8 (-20%), and quantity demanded rises from 100 to 130 (+30%). Find E_d.',
          steps: [
            'E_d = (%ΔQ) / (%ΔP) = (+30%) / (-20%) = -1.5',
            '|E_d| = 1.5 > 1 → Elastic demand',
          ],
          answer: 'E_d = -1.5 (Elastic).',
        },
      ],
    },
    {
      id: 'econ_c11_producer_supply',
      classLevel: 'Class 11',
      subject: 'Economics',
      chapter: 'Producer Behaviour and Supply',
      keywords: ['producer behaviour and supply', 'production function tp ap mp', 'returns to a factor', 'short run costs tc tfc tvc ac mc', 'revenue tr ar mr', 'law of supply elasticity'],
      overview: 'Class 11 Part B: Producer Behaviour and Supply covers Total/Average/Marginal Product (Law of Variable Proportions), short-run costs (TFC, TVC, TC, AFC, AVC, AC, MC), Revenue (TR, AR, MR), producer equilibrium (MR = MC), and Price Elasticity of Supply.',
      formulas: [
        { name: 'Product & Cost Identities', expr: 'MP = ΔTP / ΔL  |  TC = TFC + TVC  |  MC = ΔTC / ΔQ = ΔTVC / ΔQ', vars: 'AC = AFC + AVC = TC / Q' },
        { name: 'Revenue & Elasticity of Supply', expr: 'TR = P × Q  |  MR = ΔTR / ΔQ  |  E_s = (ΔQ/ΔP) × (P/Q)', vars: 'Producer equilibrium: MR = MC and MC rising' },
      ],
      illustrations: [
        {
          title: 'Finding TVC, AC, and MC from Output',
          given: 'At Q = 4, TC = ₹200; at Q = 5, TC = ₹240; TFC = ₹80.',
          steps: [
            'TVC at Q=5 = TC - TFC = 240 - 80 = ₹160',
            'AC at Q=5 = 240 / 5 = ₹48; MC of 5th unit = 240 - 200 = ₹40',
          ],
          answer: 'TVC = ₹160, AC = ₹48, MC = ₹40.',
        },
      ],
    },
    {
      id: 'econ_c11_market_equilibrium',
      classLevel: 'Class 11',
      subject: 'Economics',
      chapter: 'Forms of Market and Price Determination under Perfect Competition',
      keywords: ['forms of market and price determination', 'perfect competition', 'market equilibrium', 'excess demand excess supply', 'price ceiling', 'price floor msp'],
      overview: 'Class 11 Part B: Forms of Market and Price Determination under Perfect Competition studies price-taking firms (P = AR = MR), market equilibrium (Qd = Qs), demand/supply shifts, Price Ceiling (maximum price/rationing), and Price Floor (minimum support price).',
      formulas: [
        { name: 'Market Equilibrium', expr: 'Q_d(P*) = Q_s(P*)  |  P = AR = MR = MC (Perfect Comp.)', vars: 'Excess Demand if P < P*; Excess Supply if P > P*' },
      ],
      illustrations: [
        {
          title: 'Solving Equilibrium Price and Quantity',
          given: 'Market Demand Q_d = 100 - 2P and Supply Q_s = 20 + 2P. Find equilibrium P* and Q*.',
          steps: [
            'Set Q_d = Q_s → 100 - 2P = 20 + 2P → 80 = 4P → P* = 20',
            'Substitute P* = 20: Q* = 100 - 2(20) = 60 units',
          ],
          answer: 'Equilibrium Price P* = 20, Quantity Q* = 60 units.',
        },
      ],
    },

    // ================= 5B. ECONOMICS: CLASS 12 (8 CHAPTERS) =================
    {
      id: 'econ_c12_national_income',
      classLevel: 'Class 12',
      subject: 'Economics',
      chapter: 'National Income and Related Aggregates',
      keywords: ['national income and related aggregates', 'gdp gnp nnp', 'value added method', 'income method', 'expenditure method', 'nominal vs real gdp'],
      overview: 'Class 12 Macroeconomics: National Income and Related Aggregates covers circular flow of income, stock vs. flow, GDP/GNP/NDP/NNP at MP vs FC, the three measurement methods (Value Added, Income, Expenditure), and Nominal vs. Real GDP.',
      formulas: [
        { name: 'Aggregate Conversions', expr: 'Gross - Depreciation = Net  |  Domestic + NFIA = National  |  MP - NIT = FC', vars: 'NIT = Indirect Taxes - Subsidies' },
        { name: 'Expenditure Method (GDP_MP)', expr: 'GDP_MP = C + I + G + (X - M)', vars: 'Private + Gov + Gross Capital Formation + Net Exports' },
        { name: 'Real GDP & Deflator', expr: 'Real GDP = (Nominal GDP / Price Index) × 100', vars: 'Measures true output growth' },
      ],
      illustrations: [
        {
          title: 'Converting GDP_MP to NNP_FC (National Income)',
          given: 'GDP_MP = ₹5,000 Cr, Depreciation = ₹400 Cr, NFIA = ₹150 Cr, Net Indirect Taxes (NIT) = ₹250 Cr.',
          steps: [
            'NNP_MP = GDP_MP - Depreciation + NFIA = 5000 - 400 + 150 = ₹4,750 Cr',
            'NNP_FC = NNP_MP - NIT = 4750 - 250 = ₹4,500 Cr',
          ],
          answer: 'National Income (NNP_FC) = ₹4,500 Crore.',
        },
      ],
    },
    {
      id: 'econ_c12_money_banking',
      classLevel: 'Class 12',
      subject: 'Economics',
      chapter: 'Money and Banking',
      keywords: ['money and banking', 'money supply m1', 'money multiplier', 'lrr crr slr', 'repo rate reverse repo', 'rbi central bank', 'open market operations'],
      overview: 'Class 12 Macroeconomics: Money and Banking covers functions of money, M1 money supply (C + DD + OD), commercial bank credit creation (Money Multiplier = 1/LRR), and RBI monetary tools (Repo, Reverse Repo, Bank Rate, CRR, SLR, Open Market Operations).',
      formulas: [
        { name: 'Money Supply (M1)', expr: 'M₁ = Currency with Public (C) + Demand Deposits (DD) + Other Deposits (OD)', vars: 'High-powered money H = C + R' },
        { name: 'Money Multiplier', expr: 'Money Multiplier = 1 / LRR  |  Total Deposits = Initial Deposit × (1 / LRR)', vars: 'LRR = CRR + SLR' },
      ],
      illustrations: [
        {
          title: 'Credit Creation by Commercial Banks',
          given: 'Initial deposit = ₹10,000 and Legal Reserve Ratio (LRR) = 20% (0.2). Find total deposits created.',
          steps: [
            'Money Multiplier = 1 / 0.2 = 5',
            'Total Deposits = 10,000 × 5 = ₹50,000',
          ],
          answer: 'Money Multiplier = 5; Total Deposits = ₹50,000.',
        },
      ],
    },
    {
      id: 'econ_c12_income_employment',
      classLevel: 'Class 12',
      subject: 'Economics',
      chapter: 'Determination of Income and Employment',
      keywords: ['determination of income and employment', 'aggregate demand ad as', 'consumption function', 'mpc mps', 'investment multiplier', 'excess deficient demand'],
      overview: 'Class 12 Macroeconomics: Determination of Income and Employment covers Keynesian Aggregate Demand (AD = C + I), Consumption & Saving functions (APC/MPC, APS/MPS), equilibrium income (AD = AS or S = I), Investment Multiplier, and inflationary/deflationary gaps.',
      formulas: [
        { name: 'Consumption & Propensities', expr: 'C = c̄ + MPC · Y  |  MPC + MPS = 1  |  APC + APS = 1', vars: 'c̄ = autonomous consumption' },
        { name: 'Investment Multiplier', expr: 'k = ΔY / ΔI = 1 / (1 - MPC) = 1 / MPS', vars: 'Equilibrium: Y = C + I' },
      ],
      illustrations: [
        {
          title: 'Equilibrium Income & Investment Multiplier',
          given: 'Consumption C = 100 + 0.8Y, Autonomous Investment I = 200. Find equilibrium Y and multiplier k.',
          steps: [
            'At equilibrium Y = C + I → Y = 100 + 0.8Y + 200 → 0.2Y = 300 → Y = 1,500',
            'Multiplier k = 1 / (1 - 0.8) = 5',
          ],
          answer: 'Equilibrium Income Y = 1,500; Multiplier k = 5.',
        },
      ],
    },
    {
      id: 'econ_c12_gov_budget',
      classLevel: 'Class 12',
      subject: 'Economics',
      chapter: 'Government Budget and the Economy',
      keywords: ['government budget and the economy', 'revenue deficit', 'fiscal deficit', 'primary deficit', 'capital receipts expenditure', 'gst'],
      overview: 'Class 12 Macroeconomics: Government Budget and the Economy covers budget objectives (allocation, redistribution, stabilization), Revenue vs. Capital receipts/expenditure, and the three deficit measures (Revenue, Fiscal, Primary Deficit).',
      formulas: [
        { name: 'Revenue Deficit', expr: 'Revenue Deficit = Revenue Expenditure - Revenue Receipts', vars: 'Dissaving on government current account' },
        { name: 'Fiscal Deficit', expr: 'Fiscal Deficit = Total Expenditure - Total Receipts (excluding Borrowings)', vars: 'Equals total borrowing requirement' },
        { name: 'Primary Deficit', expr: 'Primary Deficit = Fiscal Deficit - Interest Payments', vars: 'Borrowing excluding past debt interest' },
      ],
      illustrations: [
        {
          title: 'Calculating Revenue, Fiscal & Primary Deficits',
          given: 'Revenue Exp = ₹800 Cr, Revenue Rec = ₹650 Cr, Total Exp = ₹1,200 Cr, Non-debt Capital Rec = ₹250 Cr, Interest = ₹120 Cr.',
          steps: [
            'Revenue Deficit = 800 - 650 = ₹150 Cr',
            'Fiscal Deficit = 1,200 - (650 + 250) = 1,200 - 900 = ₹300 Cr',
            'Primary Deficit = 300 - 120 = ₹180 Cr',
          ],
          answer: 'Revenue = ₹150 Cr, Fiscal = ₹300 Cr, Primary = ₹180 Cr.',
        },
      ],
    },
    {
      id: 'econ_c12_bop',
      classLevel: 'Class 12',
      subject: 'Economics',
      chapter: 'Balance of Payments',
      keywords: ['class 12 balance of payments', 'balance of payments', 'current account capital account', 'autonomous accommodating', 'foreign exchange rate', 'depreciation appreciation'],
      overview: 'Class 12 Macroeconomics: Balance of Payments records all international transactions across the Current Account (goods, services, transfers) and Capital Account (FDI, FII, loans), autonomous vs. accommodating items, and fixed/flexible/managed floating exchange rates.',
      formulas: [
        { name: 'Balance of Trade & BoP', expr: 'BOT = Exports of Goods - Imports of Goods  |  BoP = Current Account + Capital Account + Official Reserves = 0', vars: 'Deficit when autonomous outflows > inflows' },
      ],
      illustrations: [
        {
          title: 'Trade Balance vs Current Account Balance',
          given: 'Goods Exports = $300B, Goods Imports = $380B, Net Services & Remittances = +$50B.',
          steps: [
            'Balance of Trade = 300 - 380 = -$80B (Trade Deficit)',
            'Current Account Balance = -80 + 50 = -$30B',
          ],
          answer: 'BOT = -$80B; Current Account Deficit = -$30B.',
        },
      ],
    },
    {
      id: 'econ_c12_indian_reforms',
      classLevel: 'Class 12',
      subject: 'Economics',
      chapter: 'Development Experience (1947-90) and Economic Reforms since 1991',
      keywords: ['development experience 1947 90', 'economic reforms since 1991', 'lpg reforms 1991', 'liberalisation privatisation globalisation', 'five year plans', 'green revolution'],
      overview: 'Class 12 Indian Economic Development: Covers India’s economy on the eve of independence, Five-Year Plans (1950–1990), Green Revolution & Industrial Policy 1956, and the 1991 LPG (Liberalisation, Privatisation, Globalisation) structural reforms.',
      formulas: [
        { name: '1991 LPG Pillars', expr: 'Liberalisation (delicensing/trade) + Privatisation (disinvestment) + Globalisation (FDI/outsourcing/WTO)', vars: 'Triggered by 1991 BoP forex crisis' },
      ],
      illustrations: [
        {
          title: 'Why India Adopted LPG Reforms in 1991',
          given: 'In 1991, India’s foreign exchange reserves fell to barely 2 weeks of imports.',
          steps: [
            'Stabilization measures (short-term): controlled inflation and corrected BoP deficit via rupee devaluation and IMF loan.',
            'Structural reforms (long-term): abolished industrial licensing, cut tariffs, opened banking/telecom, and invited FDI.',
          ],
          answer: 'Restored forex stability and accelerated GDP growth.',
        },
      ],
    },
    {
      id: 'econ_c12_indian_challenges',
      classLevel: 'Class 12',
      subject: 'Economics',
      chapter: 'Current Challenges Facing the Indian Economy',
      keywords: ['current challenges facing the indian economy', 'human capital formation', 'rural development', 'employment unemployment', 'sustainable development'],
      overview: 'Class 12 Indian Economic Development: Analyzes Human Capital Formation (education & health), Rural Development (credit, NABARD, organic farming), Employment (formal vs. informalization, disguised unemployment), and Sustainable Development.',
      formulas: [
        { name: 'Worker–Population Ratio', expr: 'WPR (%) = (Total Workers / Total Population) × 100', vars: 'Measures active employment participation' },
      ],
      illustrations: [
        {
          title: 'Calculating Worker–Population Ratio',
          given: 'A region has 40 million workers out of a 100 million population.',
          steps: [
            'WPR = (40 / 100) × 100 = 40%',
          ],
          answer: 'Worker–Population Ratio = 40%.',
        },
      ],
    },
    {
      id: 'econ_c12_comparative_dev',
      classLevel: 'Class 12',
      subject: 'Economics',
      chapter: 'Comparative Development Experiences of India and Its Neighbours',
      keywords: ['comparative development experiences of india and its neighbours', 'india china pakistan', 'great leap forward', 'hdi', 'structural transformation'],
      overview: 'Class 12 Indian Economic Development: Compares India (1991 reforms), China (1978 Open Door, Great Leap Forward, one-child policy), and Pakistan (1988 reforms) across GDP growth, demographic indicators, sectoral shift (agriculture → industry/services), and Human Development Index (HDI).',
      formulas: [
        { name: 'HDI Dimensions', expr: 'HDI = Geometric Mean of (Health/Life Expectancy, Education, GNI per capita)', vars: 'Ranges 0 to 1; China leads India & Pakistan in HDI and manufacturing share' },
      ],
      illustrations: [
        {
          title: 'Comparing Structural Transformation: India vs China',
          given: 'How did sector shares evolve after 1978 (China) and 1991 (India)?',
          steps: [
            'China shifted workforce heavily from agriculture into manufacturing (export powerhouse).',
            'India jumped largely from agriculture toward high-skill services (IT, finance) with a smaller manufacturing share.',
          ],
          answer: 'China led in manufacturing growth; India led in services-driven growth.',
        },
      ],
    },

    // ================= 6. ACCOUNTANCY (7 CHAPTERS) =================
    {
      id: 'acc_principles_equation',
      subject: 'Accountancy',
      chapter: 'Accounting Principles & Accounting Equation',
      keywords: ['accounting principles', 'accounting equation', 'gaap', 'double entry', 'assets liabilities equity'],
      overview: 'Accounting Principles & Equation establishes GAAP concepts (Accrual, Going Concern, Matching) and the fundamental double-entry identity: every transaction keeps Assets = Liabilities + Equity balanced.',
      formulas: [
        { name: 'Accounting Equation', expr: 'Assets = Liabilities + Owner’s Equity', vars: 'Equity = Capital + Revenue - Expenses - Drawings' },
      ],
      illustrations: [
        {
          title: 'Balancing Assets, Liabilities & Equity',
          given: 'Owner invests $50,000 cash and takes a $20,000 bank loan to buy equipment. Find total Assets.',
          steps: [
            'Liabilities = $20,000, Equity = $50,000',
            'Assets = 20,000 + 50,000 = $70,000',
          ],
          answer: 'Total Assets = $70,000.',
        },
      ],
    },
    {
      id: 'acc_journal_ledger',
      subject: 'Accountancy',
      chapter: 'Journal, Ledger & Trial Balance',
      keywords: ['journal entry', 'ledger', 'trial balance', 'debit and credit', 'golden rules of accounting'],
      overview: 'Journal, Ledger & Trial Balance covers recording transactions using Debit/Credit rules, posting to T-accounts (ledger), and checking arithmetic accuracy in a Trial Balance.',
      formulas: [
        { name: 'Trial Balance Identity', expr: 'Total Debits = Total Credits', vars: 'Assets + Expenses (Dr) = Liabilities + Equity + Revenue (Cr)' },
      ],
      illustrations: [
        {
          title: 'Recording Cash Sales',
          given: 'Sold goods for $1,200 cash.',
          steps: [
            'Cash (Asset) increases → Debit Cash $1,200',
            'Sales (Revenue) increases → Credit Sales $1,200',
          ],
          answer: 'Dr. Cash $1,200 / Cr. Sales $1,200.',
        },
      ],
    },
    {
      id: 'acc_depreciation',
      subject: 'Accountancy',
      chapter: 'Depreciation & Rectification of Errors',
      keywords: ['depreciation chapter', 'straight line method', 'written down value', 'salvage value', 'rectification of errors'],
      overview: 'Depreciation & Rectification allocates tangible asset cost over useful life (Straight-Line vs. Written Down Value) and corrects accounting errors via journal/suspense entries.',
      formulas: [
        { name: 'Straight-Line Method (SLM)', expr: 'Annual Dep = (Cost - Salvage Value) / Useful Life', vars: 'Constant annual charge' },
        { name: 'Written Down Value (WDV)', expr: 'Dep = Book Value × Rate (%)', vars: 'Book Value_t = Cost × (1 - r)ᵗ' },
      ],
      illustrations: [
        {
          title: 'Straight-Line Depreciation',
          given: 'Machine costs $12,000, salvage value $2,000, useful life 5 years. Find annual depreciation.',
          steps: [
            'Annual Dep = (12,000 - 2,000) / 5 = 10,000 / 5 = $2,000/year',
          ],
          answer: '$2,000 per year.',
        },
      ],
    },
    {
      id: 'acc_ratios_statements',
      subject: 'Accountancy',
      chapter: 'Financial Statements & Ratio Analysis',
      keywords: ['financial statements', 'ratio analysis', 'balance sheet', 'income statement', 'current ratio', 'roe', 'pe ratio'],
      overview: 'Financial Statements & Ratio Analysis prepares the Income Statement and Balance Sheet and evaluates liquidity, solvency, activity, and profitability using accounting ratios.',
      formulas: [
        { name: 'COGS & Gross Profit', expr: 'COGS = Opening Inv + Purchases - Closing Inv  |  GP = Sales - COGS', vars: 'GP Margin = (GP / Sales) × 100' },
        { name: 'Current & Quick Ratio', expr: 'CR = CA / CL  |  QR = (CA - Inventory) / CL', vars: 'Short-term liquidity' },
        { name: 'Debt-to-Equity & ROE', expr: 'D/E = Total Debt / Equity  |  ROE = Net Income / Equity', vars: 'Leverage & return' },
      ],
      illustrations: [
        {
          title: 'Current Ratio & Working Capital',
          given: 'Current Assets = $90,000, Current Liabilities = $45,000.',
          steps: [
            'Current Ratio = 90,000 / 45,000 = 2.0 : 1',
            'Working Capital = 90,000 - 45,000 = $45,000',
          ],
          answer: 'Current Ratio = 2:1, Working Capital = $45,000.',
        },
      ],
    },
    {
      id: 'acc_partnership',
      subject: 'Accountancy',
      chapter: 'Partnership Accounting & Goodwill',
      keywords: ['partnership accounting', 'goodwill', 'sacrificing ratio', 'gaining ratio', 'super profit'],
      overview: 'Partnership Accounting handles profit-sharing appropriations, interest on capital/drawings, goodwill valuation, and partner admission or retirement.',
      formulas: [
        { name: 'Sacrificing Ratio', expr: 'Sacrificing Ratio = Old Share - New Share', vars: 'Used to distribute goodwill on admission' },
        { name: 'Goodwill (Super Profit)', expr: 'Goodwill = Super Profit × Years’ Purchase', vars: 'Super Profit = Avg Profit - Normal Profit' },
      ],
      illustrations: [
        {
          title: 'Goodwill by Super Profit Method',
          given: 'Average Profit = $80,000, Normal Profit = $50,000, Years’ Purchase = 3.',
          steps: [
            'Super Profit = 80,000 - 50,000 = $30,000',
            'Goodwill = 30,000 × 3 = $90,000',
          ],
          answer: 'Goodwill = $90,000.',
        },
      ],
    },
    {
      id: 'acc_company_cashflow',
      subject: 'Accountancy',
      chapter: 'Company Accounts & Cash Flow Statement',
      keywords: ['company accounts', 'cash flow statement', 'share capital', 'debentures', 'operating investing financing'],
      overview: 'Company Accounts & Cash Flow Statement covers share/debenture issuance and classifies cash inflows/outflows into Operating, Investing, and Financing activities.',
      formulas: [
        { name: 'Net Cash Flow', expr: 'Net Cash = CFO + CFI + CFF', vars: 'Operating + Investing + Financing' },
        { name: 'Earnings Per Share (EPS)', expr: 'EPS = (Net Income - Pref Dividends) / Common Shares', vars: 'P/E = Market Price / EPS' },
      ],
      illustrations: [
        {
          title: 'EPS & P/E Ratio',
          given: 'Net Income = $200,000, Common Shares = 50,000, Share Price = $48.',
          steps: [
            'EPS = 200,000 / 50,000 = $4.00',
            'P/E Ratio = 48 / 4 = 12×',
          ],
          answer: 'EPS = $4.00, P/E = 12.',
        },
      ],
    },
    {
      id: 'acc_costing_breakeven',
      subject: 'Accountancy',
      chapter: 'Costing & Break-Even Analysis (CVP)',
      keywords: ['costing', 'break even analysis', 'cvp', 'margin of safety', 'p/v ratio', 'contribution margin'],
      overview: 'Costing & Break-Even Analysis (Cost-Volume-Profit) determines the exact sales volume where total revenue equals total cost (zero profit/loss) and measures Margin of Safety.',
      formulas: [
        { name: 'Contribution Margin', expr: 'Contribution = Selling Price - Variable Cost', vars: 'P/V Ratio = (Contribution / Sales) × 100' },
        { name: 'Break-Even Point (Units)', expr: 'BEP (units) = Fixed Costs / Contribution per Unit', vars: 'BEP ($) = Fixed Costs / P/V Ratio' },
        { name: 'Margin of Safety', expr: 'MOS = Actual Sales - Break-Even Sales', vars: 'MOS = Profit / P/V Ratio' },
      ],
      illustrations: [
        {
          title: 'Break-Even Units & Sales',
          given: 'Fixed Costs = $50,000, Selling Price = $100, Variable Cost = $60.',
          steps: [
            'Contribution/unit = 100 - 60 = $40',
            'BEP (units) = 50,000 / 40 = 1,250 units',
            'BEP (sales $) = 1,250 × $100 = $125,000',
          ],
          answer: '1,250 units ($125,000 sales).',
        },
      ],
    },

    // ================= 7. COMPUTER SCIENCE (6 CHAPTERS) =================
    {
      id: 'cs_number_logic',
      subject: 'Computer Science',
      chapter: 'Number Systems & Boolean Logic',
      keywords: ['number systems', 'binary hexadecimal', 'boolean logic', 'logic gates', 'truth table', 'twos complement'],
      overview: 'Number Systems & Boolean Logic covers base-2 (binary), base-10, base-16 (hexadecimal) conversions and digital logic gates (AND, OR, NOT, XOR, NAND).',
      formulas: [
        { name: 'Binary Positional Value', expr: 'Value = Σ bᵢ × 2ⁱ', vars: 'n bits represent 0 to 2ⁿ - 1 unsigned' },
        { name: 'De Morgan’s (Boolean)', expr: '!(A && B) = !A || !B  |  !(A || B) = !A && !B', vars: 'Used in circuit simplification' },
      ],
      illustrations: [
        {
          title: 'Convert Binary 10110₂ to Decimal',
          given: 'Binary = 10110₂.',
          steps: [
            '1×2⁴ + 0×2³ + 1×2² + 1×2¹ + 0×2⁰ = 16 + 0 + 4 + 2 + 0 = 22',
          ],
          answer: '22 in decimal.',
        },
      ],
    },
    {
      id: 'cs_dsa',
      subject: 'Computer Science',
      chapter: 'Data Structures & Algorithms',
      keywords: ['data structures chapter', 'arrays', 'linked lists', 'trees', 'graphs', 'sorting searching', 'hash table'],
      overview: 'Data Structures & Algorithms organizes data for fast lookup and manipulation (Arrays, Hash Maps, Stacks, Queues, Trees, Graphs) alongside searching and sorting algorithms.',
      formulas: [
        { name: 'Binary Search Comparisons', expr: 'Max Steps ≈ ⌊log₂ n⌋ + 1', vars: 'Requires sorted array; O(log n)' },
        { name: 'Binary Tree Nodes', expr: 'Max nodes at height h = 2ʰ⁺¹ - 1', vars: 'Balanced BST lookup = O(log n)' },
      ],
      illustrations: [
        {
          title: 'Binary Search on 1,000,000 Items',
          given: 'Sorted array of n = 1,000,000 elements.',
          steps: [
            '2²⁰ = 1,048,576 ≥ 1,000,000',
            'Each step halves the search space → at most 20 comparisons.',
          ],
          answer: 'At most 20 steps (vs. 1,000,000 in linear search).',
        },
      ],
    },
    {
      id: 'cs_complexity_recursion',
      subject: 'Computer Science',
      chapter: 'Complexity Analysis & Recursion',
      keywords: ['complexity analysis', 'big o', 'recursion', 'master theorem', 'dynamic programming'],
      overview: 'Complexity Analysis & Recursion evaluates asymptotic time/space scaling (Big-O), recurrence relations (Master Theorem), and memoization / dynamic programming.',
      formulas: [
        { name: 'Master Theorem', expr: 'T(n) = aT(n/b) + f(n)', vars: 'Merge Sort: T(n) = 2T(n/2) + O(n) → O(n log n)' },
      ],
      illustrations: [
        {
          title: 'Merge Sort Complexity',
          given: 'Array of size n split into 2 halves, merged in O(n).',
          steps: [
            'Recursion tree has log₂(n) levels.',
            'Each level does O(n) merge work → Total = O(n log n).',
          ],
          answer: 'O(n log n) time, O(n) space.',
        },
      ],
    },
    {
      id: 'cs_os_dbms',
      subject: 'Computer Science',
      chapter: 'Operating Systems & DBMS',
      keywords: ['operating systems chapter', 'dbms', 'cpu scheduling', 'deadlock', 'sql normalization', 'acid properties'],
      overview: 'Operating Systems & DBMS covers process scheduling, deadlocks, virtual memory paging, relational SQL queries, normalization (1NF–BCNF), and ACID transactions.',
      formulas: [
        { name: 'Turnaround & Waiting Time', expr: 'TAT = Completion - Arrival  |  WT = TAT - Burst', vars: 'CPU scheduling metrics' },
        { name: 'ACID Properties', expr: 'Atomicity, Consistency, Isolation, Durability', vars: 'Reliable database transactions' },
      ],
      illustrations: [
        {
          title: 'Effective Memory Access Time (EMAT)',
          given: 'Cache hit ratio h = 0.9, cache time = 10 ns, RAM time = 100 ns.',
          steps: [
            'EMAT = 0.9(10) + 0.1(10 + 100) = 9 + 11 = 20 ns',
          ],
          answer: 'EMAT = 20 ns.',
        },
      ],
    },
    {
      id: 'cs_networks_security',
      subject: 'Computer Science',
      chapter: 'Computer Networks & Security',
      keywords: ['computer networks', 'osi model', 'tcp ip', 'http dns', 'encryption', 'rsa', 'bandwidth'],
      overview: 'Computer Networks & Security spans the OSI/TCP-IP layers, IP addressing, routing, DNS/HTTP, and symmetric/asymmetric cryptography.',
      formulas: [
        { name: 'Bandwidth–Delay Product', expr: 'BDP = Bandwidth (bps) × RTT (s)', vars: 'Data in flight on a network link' },
        { name: 'Shannon Channel Capacity', expr: 'C = B log₂(1 + SNR)', vars: 'Max error-free bit rate (bps)' },
      ],
      illustrations: [
        {
          title: 'Transmission Time of a 10 MB File',
          given: 'File = 10 MB = 80 Megabits, Link speed = 40 Mbps.',
          steps: [
            'Time = 80 Mb / 40 Mbps = 2 seconds',
          ],
          answer: '2 seconds.',
        },
      ],
    },
    {
      id: 'cs_ai_neural',
      subject: 'Computer Science',
      chapter: 'AI, Machine Learning & Neural Networks',
      keywords: ['ai chapter', 'neural networks chapter', 'gradient descent', 'backpropagation', 'transformer', 'softmax'],
      overview: 'AI, ML & Neural Networks covers supervised/unsupervised learning, loss minimization via gradient descent, backpropagation, and Transformer self-attention (used in Nan AI).',
      formulas: [
        { name: 'Gradient Descent Update', expr: 'w_new = w_old - η (∂L / ∂w)', vars: 'η = learning rate, L = loss' },
        { name: 'Softmax Probability', expr: 'P(i) = e^(zᵢ) / Σ e^(zⱼ)', vars: 'Converts logits z into probabilities' },
        { name: 'Transformer Attention', expr: 'Attention(Q,K,V) = softmax(QKᵀ / √d_k) V', vars: 'Scaled dot-product attention' },
      ],
      illustrations: [
        {
          title: 'Single Gradient Descent Step',
          given: 'Weight w = 2.0, learning rate η = 0.1, gradient ∂L/∂w = 3.0.',
          steps: [
            'w_new = 2.0 - (0.1 × 3.0) = 2.0 - 0.3 = 1.7',
          ],
          answer: 'Updated weight w = 1.7.',
        },
      ],
    },

    // ================= 8. HISTORY & GEOGRAPHY (6 CHAPTERS) =================
    {
      id: 'hist_ancient',
      subject: 'History & Geography',
      chapter: 'Ancient Civilizations',
      keywords: ['ancient civilizations', 'mesopotamia', 'ancient egypt', 'indus valley', 'ancient greece', 'roman empire'],
      overview: 'Ancient Civilizations traces river-valley societies (Mesopotamia, Egypt, Indus Valley, Yellow River) and classical Mediterranean cultures (Greece and Rome) that pioneered writing, law, cities, and philosophy.',
      formulas: [],
      illustrations: [
        {
          title: 'Why River Valleys Sparked Civilization',
          given: 'Nile, Tigris-Euphrates, Indus, and Yellow Rivers.',
          steps: [
            'Annual floods deposited nutrient-rich silt for surplus crops.',
            'Food surpluses enabled specialized crafts, trade, writing, and cities.',
          ],
          answer: 'Agricultural surplus enabled urban specialization and governance.',
        },
      ],
    },
    {
      id: 'hist_modern',
      subject: 'History & Geography',
      chapter: 'Medieval & Modern World History',
      keywords: ['modern world history', 'renaissance', 'enlightenment', 'world wars', 'cold war', 'decolonization'],
      overview: 'Medieval & Modern World History spans feudalism, the Silk Road, the Renaissance, the Scientific Revolution, the Enlightenment, the two World Wars, and the Cold War.',
      formulas: [],
      illustrations: [
        {
          title: 'Cause-and-Effect Chain: Printing Press to Science',
          given: 'Gutenberg’s printing press (~1440).',
          steps: [
            'Lowered book cost → rapid spread of literacy and diagrams.',
            'Scientists could verify and build upon distant peers’ experiments.',
          ],
          answer: 'Accelerated both the Renaissance and Scientific Revolution.',
        },
      ],
    },
    {
      id: 'hist_revolutions',
      subject: 'History & Geography',
      chapter: 'Industrial & Digital Revolutions',
      keywords: ['industrial revolution chapter', 'digital revolution', 'steam engine', 'information age', 'automation'],
      overview: 'Industrial & Digital Revolutions compares the 18th-century shift to steam/factory mechanization with the 20th/21st-century shift to microchips, the Internet, and AI.',
      formulas: [],
      illustrations: [
        {
          title: 'Comparing Productivity Shifts',
          given: 'First Industrial Revolution vs. Information Age.',
          steps: [
            'Industrial Revolution multiplied physical muscle power (steam, railways).',
            'Information Age multiplied cognitive/data speed (transistors, networks, AI).',
          ],
          answer: 'Both transformed labor, cities, and global trade.',
        },
      ],
    },
    {
      id: 'geo_earth_tectonics',
      subject: 'History & Geography',
      chapter: 'Earth Structure & Plate Tectonics',
      keywords: ['earth structure', 'crust mantle core', 'plate tectonics chapter', 'earthquakes volcanoes', 'rock cycle'],
      overview: 'Earth Structure & Plate Tectonics examines Earth’s crust, mantle, and core, lithospheric plates, earthquakes, volcanoes, and the igneous-sedimentary-metamorphic rock cycle.',
      formulas: [],
      illustrations: [
        {
          title: 'Convergent Plate Boundary: The Himalayas',
          given: 'Indian plate colliding northward into Eurasian plate.',
          steps: [
            'Two continental crusts of similar density crumple upward instead of subducting.',
            'This ongoing collision built Mount Everest (8,848.86 m).',
          ],
          answer: 'Continental collision forms fold mountains like the Himalayas.',
        },
      ],
    },
    {
      id: 'geo_atmosphere_climate',
      subject: 'History & Geography',
      chapter: 'Atmosphere, Weather & Climate',
      keywords: ['atmosphere chapter', 'weather and climate', 'greenhouse effect', 'monsoon', 'water cycle'],
      overview: 'Atmosphere, Weather & Climate covers atmospheric layers (troposphere, stratosphere/ozone), wind belts, monsoons, the water cycle, and climate change.',
      formulas: [
        { name: 'Normal Lapse Rate', expr: 'ΔT ≈ -6.5 °C per 1,000 m altitude', vars: 'Temperature drops as you climb in the troposphere' },
      ],
      illustrations: [
        {
          title: 'Mountain Temperature Drop',
          given: 'Sea-level temp = 25°C. Estimate temp at 2,000 m elevation.',
          steps: [
            'Drop = 2 × 6.5°C = 13°C',
            'Temp at 2,000 m = 25 - 13 = 12°C',
          ],
          answer: 'Approximately 12°C.',
        },
      ],
    },
    {
      id: 'geo_world_resources',
      subject: 'History & Geography',
      chapter: 'World Continents, Oceans & Resources',
      keywords: ['world geography', 'continents and oceans', 'time zones', 'seasons', 'natural resources'],
      overview: 'World Continents, Oceans & Resources covers the 7 continents, 5 oceans, latitude/longitude, time zones, axial tilt seasons, and renewable vs. non-renewable resources.',
      formulas: [
        { name: 'Longitude to Time Difference', expr: '15° longitude = 1 hour (1° = 4 minutes)', vars: 'East is ahead (+), West is behind (-)' },
      ],
      illustrations: [
        {
          title: 'Time Difference Between 0° (GMT) and 75°E',
          given: 'Location is at 75°E longitude when it is 12:00 noon at 0° GMT.',
          steps: [
            'Hours ahead = 75° / 15° = 5 hours',
            '12:00 noon + 5 hours = 5:00 PM',
          ],
          answer: '5:00 PM local time.',
        },
      ],
    },
  ];

  const SUBJECT_ALIASES = {
    physics: 'Physics',
    math: 'Mathematics',
    maths: 'Mathematics',
    mathematics: 'Mathematics',
    chemistry: 'Chemistry',
    biology: 'Biology',
    economics: 'Economics',
    economy: 'Economics',
    accountancy: 'Accountancy',
    accounting: 'Accountancy',
    'computer science': 'Computer Science',
    cs: 'Computer Science',
    history: 'History & Geography',
    geography: 'History & Geography',
  };

  const STOP_WORDS = new Set([
    'what', 'which', 'who', 'why', 'how', 'is', 'are', 'the', 'a', 'an', 'and', 'or',
    'of', 'to', 'in', 'on', 'for', 'with', 'from', 'all', 'give', 'me', 'show',
    'explain', 'teach', 'chapter', 'chapters', 'formula', 'formulas', 'illustration',
    'illustrations', 'example', 'examples', 'that', 'this', 'there', 'subject', 'subjects',
  ]);

  function normalize(str) {
    return String(str || '')
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function listChapters(query) {
    const norm = normalize(query);
    if (!/\b(chapters|syllabus)\b/.test(norm) && !/\b(list|show|all)\s+chapters?\b/.test(norm)) {
      return null;
    }

    const classMatch = norm.match(/\bclass\s*(10|11|12)\b/);
    const classFilter = classMatch ? `Class ${classMatch[1]}` : null;

    if (/\ball\s+chapters?\b/.test(norm) && !classFilter && !Object.keys(SUBJECT_ALIASES).some((a) => new RegExp(`\\b${a}\\b`).test(norm))) {
      const grouped = {};
      for (const c of CHAPTERS) {
        if (!grouped[c.subject]) grouped[c.subject] = [];
        grouped[c.subject].push(c.classLevel ? `${c.chapter} (${c.classLevel})` : c.chapter);
      }
      return { subject: 'All Subjects', grouped };
    }

    for (const [alias, subj] of Object.entries(SUBJECT_ALIASES)) {
      if (new RegExp(`\\b${alias}\\b`).test(norm)) {
        const items = CHAPTERS.filter(
          (c) => c.subject === subj && (!classFilter || c.classLevel === classFilter)
        );
        return {
          subject: classFilter ? `${classFilter} ${subj}` : subj,
          items,
        };
      }
    }
    return null;
  }

  function findChapter(query) {
    const norm = normalize(query);
    if (!norm) return null;

    const classMatch = norm.match(/\bclass\s*(10|11|12)\b/);
    const reqClass = classMatch ? `Class ${classMatch[1]}` : null;

    let reqSubject = null;
    for (const [alias, subj] of Object.entries(SUBJECT_ALIASES)) {
      if (new RegExp(`\\b${alias}\\b`).test(norm)) {
        reqSubject = subj;
        break;
      }
    }

    const tokens = norm.split(' ').filter((w) => w.length > 2 && !STOP_WORDS.has(w));
    const tokenSet = new Set(tokens);
    let best = null;
    let bestScore = 0;

    for (const ch of CHAPTERS) {
      let score = 0;
      const titleNorm = normalize(ch.chapter);
      if (norm === titleNorm || norm.includes(titleNorm)) {
        score += 35 + titleNorm.length * 0.25;
      }

      if (reqClass && ch.classLevel === reqClass) {
        score += 10;
      }
      if (reqSubject && ch.subject === reqSubject) {
        score += 15;
      }

      for (const kw of ch.keywords) {
        const kwNorm = normalize(kw);
        if (kwNorm.includes(' ')) {
          if (norm.includes(kwNorm)) score += 16 + kwNorm.length * 0.25;
        } else if (tokenSet.has(kwNorm)) {
          score += 8;
        }
      }

      for (const tw of titleNorm.split(' ').filter((w) => w.length > 2 && !STOP_WORDS.has(w))) {
        if (tokenSet.has(tw)) score += 5;
      }

      if (score > bestScore) {
        bestScore = score;
        best = ch;
      }
    }

    if (!best || bestScore < 8) return null;
    return { chapter: best, score: Number(bestScore.toFixed(2)) };
  }

  function formatChapterReply(ch, options = {}) {
    const parts = [];
    const cls = ch.classLevel ? ` (${ch.classLevel})` : '';
    parts.push(`**${ch.subject}${cls} — ${ch.chapter}**`);
    parts.push(ch.overview);

    if (ch.formulas && ch.formulas.length > 0) {
      parts.push('\n**Formulas in this Chapter:**');
      for (const f of ch.formulas) {
        parts.push(`• **${f.name}**: \`${f.expr}\`${f.vars ? ` — *${f.vars}*` : ''}`);
      }
    }

    if (ch.illustrations && ch.illustrations.length > 0) {
      const idx = options.illustrationIndex || 0;
      const ill = ch.illustrations[idx % ch.illustrations.length];
      parts.push(`\n**Worked Illustration — ${ill.title}:**`);
      parts.push(`• *Given*: ${ill.given}`);
      ill.steps.forEach((s, i) => parts.push(`  ${i + 1}. ${s}`));
      parts.push(`• **Answer**: ${ill.answer}`);
    }

    return parts.join('\n');
  }

  function getStats() {
    const subjects = {};
    let totalFormulas = 0;
    let totalIllustrations = 0;
    for (const ch of CHAPTERS) {
      subjects[ch.subject] = (subjects[ch.subject] || 0) + 1;
      totalFormulas += (ch.formulas || []).length;
      totalIllustrations += (ch.illustrations || []).length;
    }
    return {
      chapterCount: CHAPTERS.length,
      subjectCount: Object.keys(subjects).length,
      totalFormulas,
      totalIllustrations,
      subjects,
    };
  }

  return {
    CHAPTERS,
    listChapters,
    findChapter,
    formatChapterReply,
    getStats,
  };
});
