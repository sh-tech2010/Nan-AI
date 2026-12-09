/**
 * Nan AI Formulas & Subjects Encyclopedia + Live Formula Calculator (100% Local)
 * Covers Physics, Mathematics, Chemistry, Economics, Accountancy & Finance,
 * Computer Science & Engineering, and Biology & Statistics.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.AIFormulasKnowledge = factory();
  }
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const FORMULAS = [
    // ================= PHYSICS =================
    {
      id: 'kinematics_v',
      subject: 'Physics',
      name: 'First Equation of Motion (Velocity)',
      expression: 'v = u + a * t',
      keywords: ['first equation of motion', 'final velocity', 'v = u + at', 'kinematics velocity'],
      variables: 'u = initial velocity (m/s), a = acceleration (m/s²), t = time (s)',
      unit: 'm/s',
      paramAliases: { u: ['u', 'initial velocity', 'initial'], a: ['a', 'acceleration', 'accel'], t: ['t', 'time'] },
      compute: ({ u, a, t }) => {
        if (u === undefined || a === undefined || t === undefined) return null;
        return { value: u + a * t, steps: `${u} + (${a} × ${t})` };
      },
    },
    {
      id: 'kinematics_s',
      subject: 'Physics',
      name: 'Second Equation of Motion (Displacement)',
      expression: 's = u*t + (1/2)*a*t²',
      keywords: ['second equation of motion', 'displacement formula', 's = ut + 1/2 at^2'],
      variables: 'u = initial velocity (m/s), t = time (s), a = acceleration (m/s²)',
      unit: 'm',
      paramAliases: { u: ['u', 'initial velocity', 'velocity'], t: ['t', 'time'], a: ['a', 'acceleration', 'accel'] },
      compute: ({ u, t, a }) => {
        if (u === undefined || t === undefined || a === undefined) return null;
        return { value: u * t + 0.5 * a * t * t, steps: `(${u} × ${t}) + 0.5 × ${a} × ${t}²` };
      },
    },
    {
      id: 'kinematics_v2',
      subject: 'Physics',
      name: 'Third Equation of Motion',
      expression: 'v² = u² + 2*a*s',
      keywords: ['third equation of motion', 'v^2 = u^2 + 2as'],
      variables: 'u = initial velocity (m/s), a = acceleration (m/s²), s = displacement (m)',
      unit: 'm/s (v)',
      paramAliases: { u: ['u', 'initial velocity'], a: ['a', 'acceleration'], s: ['s', 'displacement', 'distance'] },
      compute: ({ u, a, s }) => {
        if (u === undefined || a === undefined || s === undefined) return null;
        const v2 = u * u + 2 * a * s;
        if (v2 < 0) return null;
        return { value: Math.sqrt(v2), steps: `sqrt(${u}² + 2 × ${a} × ${s})` };
      },
    },
    {
      id: 'newtons_second_law',
      subject: 'Physics',
      name: 'Newton’s Second Law (Force)',
      expression: 'F = m * a',
      keywords: ['force formula', 'newtons second law', 'f = ma', 'force'],
      variables: 'm = mass (kg), a = acceleration (m/s²)',
      unit: 'N',
      paramAliases: { m: ['m', 'mass'], a: ['a', 'acceleration', 'accel'] },
      compute: ({ m, a }) => {
        if (m === undefined || a === undefined) return null;
        return { value: m * a, steps: `${m} × ${a}` };
      },
    },
    {
      id: 'work_done',
      subject: 'Physics',
      name: 'Work Done',
      expression: 'W = F * d * cos(θ)',
      keywords: ['work formula', 'work done', 'w = fd'],
      variables: 'F = force (N), d = displacement (m), θ = angle in degrees (default 0°)',
      unit: 'J',
      paramAliases: { f: ['f', 'force'], d: ['d', 'distance', 'displacement'], theta: ['theta', 'angle'] },
      compute: ({ f, d, theta = 0 }) => {
        if (f === undefined || d === undefined) return null;
        const rad = (theta * Math.PI) / 180;
        return { value: f * d * Math.cos(rad), steps: `${f} × ${d} × cos(${theta}°)` };
      },
    },
    {
      id: 'kinetic_energy',
      subject: 'Physics',
      name: 'Kinetic Energy',
      expression: 'KE = (1/2) * m * v²',
      keywords: ['kinetic energy', 'ke = 1/2 mv^2', 'energy of motion'],
      variables: 'm = mass (kg), v = velocity (m/s)',
      unit: 'J',
      paramAliases: { m: ['m', 'mass'], v: ['v', 'velocity', 'speed'] },
      compute: ({ m, v }) => {
        if (m === undefined || v === undefined) return null;
        return { value: 0.5 * m * v * v, steps: `0.5 × ${m} × ${v}²` };
      },
    },
    {
      id: 'potential_energy',
      subject: 'Physics',
      name: 'Gravitational Potential Energy',
      expression: 'PE = m * g * h',
      keywords: ['potential energy', 'gravitational potential energy', 'pe = mgh'],
      variables: 'm = mass (kg), g = 9.81 m/s², h = height (m)',
      unit: 'J',
      paramAliases: { m: ['m', 'mass'], g: ['g', 'gravity'], h: ['h', 'height'] },
      compute: ({ m, g = 9.81, h }) => {
        if (m === undefined || h === undefined) return null;
        return { value: m * g * h, steps: `${m} × ${g} × ${h}` };
      },
    },
    {
      id: 'power_physics',
      subject: 'Physics',
      name: 'Mechanical Power',
      expression: 'P = W / t',
      keywords: ['power formula', 'mechanical power', 'p = w/t'],
      variables: 'W = work/energy (J), t = time (s)',
      unit: 'W',
      paramAliases: { w: ['w', 'work', 'energy'], t: ['t', 'time'] },
      compute: ({ w, t }) => {
        if (w === undefined || !t) return null;
        return { value: w / t, steps: `${w} / ${t}` };
      },
    },
    {
      id: 'momentum',
      subject: 'Physics',
      name: 'Linear Momentum',
      expression: 'p = m * v',
      keywords: ['momentum', 'linear momentum', 'p = mv'],
      variables: 'm = mass (kg), v = velocity (m/s)',
      unit: 'kg·m/s',
      paramAliases: { m: ['m', 'mass'], v: ['v', 'velocity', 'speed'] },
      compute: ({ m, v }) => {
        if (m === undefined || v === undefined) return null;
        return { value: m * v, steps: `${m} × ${v}` };
      },
    },
    {
      id: 'universal_gravitation',
      subject: 'Physics',
      name: 'Newton’s Law of Universal Gravitation',
      expression: 'F = G * (m₁ * m₂) / r²',
      keywords: ['universal gravitation', 'gravitational force', 'g m1 m2 / r^2'],
      variables: 'G = 6.674×10⁻¹¹ N·m²/kg², m₁, m₂ = masses (kg), r = distance (m)',
      unit: 'N',
      paramAliases: { m1: ['m1', 'mass1'], m2: ['m2', 'mass2'], r: ['r', 'distance', 'radius'] },
      compute: ({ m1, m2, r }) => {
        if (m1 === undefined || m2 === undefined || !r) return null;
        const G = 6.674e-11;
        return { value: (G * m1 * m2) / (r * r), steps: `6.674e-11 × (${m1} × ${m2}) / ${r}²` };
      },
    },
    {
      id: 'ohms_law',
      subject: 'Physics',
      name: 'Ohm’s Law',
      expression: 'V = I * R  (so I = V / R)',
      keywords: ['ohms law', 'ohm', 'voltage', 'resistance', 'current formula', 'v = ir'],
      variables: 'V = voltage (V), I = current (A), R = resistance (Ω)',
      unit: 'V or A',
      paramAliases: { v: ['v', 'voltage', 'volt'], i: ['i', 'current', 'amp'], r: ['r', 'resistance', 'ohm'] },
      compute: ({ v, i, r }) => {
        if (i !== undefined && r !== undefined) return { value: i * r, unit: 'V', steps: `V = ${i} × ${r}` };
        if (v !== undefined && r) return { value: v / r, unit: 'A', steps: `I = ${v} / ${r}` };
        if (v !== undefined && i) return { value: v / i, unit: 'Ω', steps: `R = ${v} / ${i}` };
        return null;
      },
    },
    {
      id: 'electric_power',
      subject: 'Physics',
      name: 'Electric Power',
      expression: 'P = V * I = I² * R = V² / R',
      keywords: ['electric power', 'electrical power', 'watts formula', 'p = vi'],
      variables: 'V = voltage (V), I = current (A), R = resistance (Ω)',
      unit: 'W',
      paramAliases: { v: ['v', 'voltage'], i: ['i', 'current'] },
      compute: ({ v, i }) => {
        if (v === undefined || i === undefined) return null;
        return { value: v * i, steps: `${v} × ${i}` };
      },
    },
    {
      id: 'wave_speed',
      subject: 'Physics',
      name: 'Wave Speed Equation',
      expression: 'v = f * λ',
      keywords: ['wave speed', 'wavelength', 'frequency formula', 'v = f lambda'],
      variables: 'f = frequency (Hz), λ = wavelength (m)',
      unit: 'm/s',
      paramAliases: { f: ['f', 'frequency'], lambda: ['lambda', 'wavelength'] },
      compute: ({ f, lambda }) => {
        if (f === undefined || lambda === undefined) return null;
        return { value: f * lambda, steps: `${f} × ${lambda}` };
      },
    },
    {
      id: 'lens_formula',
      subject: 'Physics',
      name: 'Thin Lens Formula',
      expression: '1/f = 1/v - 1/u',
      keywords: ['lens formula', 'optics formula', 'focal length', '1/f = 1/v - 1/u'],
      variables: 'f = focal length, v = image distance, u = object distance',
    },
    {
      id: 'specific_heat',
      subject: 'Physics',
      name: 'Specific Heat Capacity',
      expression: 'Q = m * c * ΔT',
      keywords: ['specific heat', 'heat energy', 'q = mc dt', 'thermal energy'],
      variables: 'm = mass (kg), c = specific heat (J/kg·K), ΔT = temperature change (K)',
      unit: 'J',
      paramAliases: { m: ['m', 'mass'], c: ['c', 'specific heat'], dt: ['dt', 'temp', 'temperature'] },
      compute: ({ m, c, dt }) => {
        if (m === undefined || c === undefined || dt === undefined) return null;
        return { value: m * c * dt, steps: `${m} × ${c} × ${dt}` };
      },
    },
    {
      id: 'ideal_gas_law',
      subject: 'Physics',
      name: 'Ideal Gas Law',
      expression: 'P * V = n * R * T',
      keywords: ['ideal gas', 'ideal gas law', 'pv = nrt'],
      variables: 'P = pressure (Pa), V = volume (m³), n = moles, R = 8.314 J/(mol·K), T = temperature (K)',
    },
    {
      id: 'mass_energy',
      subject: 'Physics',
      name: 'Einstein Mass–Energy Equivalence',
      expression: 'E = m * c²',
      keywords: ['e = mc2', 'e=mc2', 'mass energy', 'einstein equation'],
      variables: 'm = mass (kg), c = 2.998×10⁸ m/s (speed of light)',
      unit: 'J',
      paramAliases: { m: ['m', 'mass'] },
      compute: ({ m }) => {
        if (m === undefined) return null;
        const c = 2.99792458e8;
        return { value: m * c * c, steps: `${m} × (2.998e8)²` };
      },
    },
    {
      id: 'photon_energy',
      subject: 'Physics',
      name: 'Planck–Einstein Photon Energy',
      expression: 'E = h * f',
      keywords: ['photon energy', 'planck', 'e = hf'],
      variables: 'h = 6.626×10⁻³⁴ J·s, f = frequency (Hz)',
    },
    {
      id: 'density_formula',
      subject: 'Physics',
      name: 'Density',
      expression: 'ρ = m / V',
      keywords: ['density formula', 'density', 'mass over volume'],
      variables: 'm = mass (kg), V = volume (m³)',
      unit: 'kg/m³',
      paramAliases: { m: ['m', 'mass'], v: ['v', 'volume'] },
      compute: ({ m, v }) => {
        if (m === undefined || !v) return null;
        return { value: m / v, steps: `${m} / ${v}` };
      },
    },

    // ================= MATHEMATICS =================
    {
      id: 'quadratic_formula',
      subject: 'Mathematics',
      name: 'Quadratic Formula',
      expression: 'x = (-b ± √(b² - 4ac)) / (2a)',
      keywords: ['quadratic', 'quadratic formula', 'quadratic equation', 'roots of quadratic', 'ax^2 + bx + c'],
      variables: 'a, b, c = coefficients of ax² + bx + c = 0',
      paramAliases: { a: ['a'], b: ['b'], c: ['c'] },
      compute: ({ a, b, c }) => {
        if (!a || b === undefined || c === undefined) return null;
        const disc = b * b - 4 * a * c;
        if (disc < 0) {
          const real = (-b / (2 * a)).toFixed(4);
          const imag = (Math.sqrt(-disc) / (2 * a)).toFixed(4);
          return { value: `${real} ± ${imag}i`, steps: `Discriminant = ${disc} (< 0, complex roots)` };
        }
        const r1 = (-b + Math.sqrt(disc)) / (2 * a);
        const r2 = (-b - Math.sqrt(disc)) / (2 * a);
        return {
          value: `x₁ = ${Number(r1.toFixed(6))}, x₂ = ${Number(r2.toFixed(6))}`,
          steps: `(-(${b}) ± √(${b}² - 4×${a}×${c})) / (2×${a})`,
        };
      },
    },
    {
      id: 'algebraic_identities',
      subject: 'Mathematics',
      name: 'Core Algebraic Identities',
      expression: '(a±b)² = a² ± 2ab + b² | a² - b² = (a-b)(a+b) | (a+b)³ = a³ + 3a²b + 3ab² + b³',
      keywords: ['algebraic identities', 'algebra formulas', 'a+b whole square', 'a^2 - b^2'],
      variables: 'a, b = any real or complex expressions',
    },
    {
      id: 'arithmetic_progression',
      subject: 'Mathematics',
      name: 'Arithmetic Progression (AP)',
      expression: 'aₙ = a + (n - 1)d  |  Sₙ = (n / 2) × (2a + (n - 1)d)',
      keywords: ['arithmetic progression', 'ap formula', 'nth term', 'sum of ap'],
      variables: 'a = first term, d = common difference, n = number of terms',
    },
    {
      id: 'geometric_progression',
      subject: 'Mathematics',
      name: 'Geometric Progression (GP)',
      expression: 'aₙ = a * rⁿ⁻¹  |  Sₙ = a(rⁿ - 1)/(r - 1)  |  S∞ = a / (1 - r) for |r| < 1',
      keywords: ['geometric progression', 'gp formula', 'sum of gp', 'infinite gp'],
      variables: 'a = first term, r = common ratio, n = number of terms',
    },
    {
      id: 'pythagorean_theorem',
      subject: 'Mathematics',
      name: 'Pythagorean Theorem',
      expression: 'c = √(a² + b²)',
      keywords: ['pythagorean', 'pythagoras', 'hypotenuse', 'right triangle'],
      variables: 'a, b = legs, c = hypotenuse',
      paramAliases: { a: ['a', 'side1', 'base'], b: ['b', 'side2', 'height'] },
      compute: ({ a, b }) => {
        if (a === undefined || b === undefined) return null;
        return { value: Math.sqrt(a * a + b * b), steps: `sqrt(${a}² + ${b}²)` };
      },
    },
    {
      id: 'trig_identities',
      subject: 'Mathematics',
      name: 'Trigonometric Identities & Laws',
      expression: 'sin²θ + cos²θ = 1 | 1 + tan²θ = sec²θ | Law of Cosines: c² = a² + b² - 2ab cos(C)',
      keywords: ['trigonometry formulas', 'trig identities', 'law of sines', 'law of cosines', 'sin^2 + cos^2'],
      variables: 'θ = angle; a, b, c = triangle sides opposite angles A, B, C',
    },
    {
      id: 'coordinate_geometry',
      subject: 'Mathematics',
      name: 'Coordinate Geometry (Distance, Midpoint, Slope)',
      expression: 'd = √((x₂-x₁)² + (y₂-y₁)²) | Midpoint = ((x₁+x₂)/2, (y₁+y₂)/2) | Slope m = (y₂-y₁)/(x₂-x₁)',
      keywords: ['distance formula', 'midpoint formula', 'slope formula', 'coordinate geometry'],
      variables: '(x₁, y₁) and (x₂, y₂) = points in 2D plane',
    },
    {
      id: 'circle_mensuration',
      subject: 'Mathematics',
      name: 'Circle Area & Circumference',
      expression: 'Area = π * r²  |  Circumference = 2 * π * r',
      keywords: ['circle area', 'circumference', 'area of circle'],
      variables: 'r = radius',
      paramAliases: { r: ['r', 'radius'] },
      compute: ({ r }) => {
        if (r === undefined) return null;
        return { value: Math.PI * r * r, steps: `π × ${r}² (Area)` };
      },
    },
    {
      id: 'sphere_cylinder_cone',
      subject: 'Mathematics',
      name: '3D Volumes & Surface Areas',
      expression: 'Sphere V = (4/3)πr³, SA = 4πr² | Cylinder V = πr²h | Cone V = (1/3)πr²h',
      keywords: ['volume of sphere', 'volume of cylinder', 'volume of cone', 'surface area', '3d geometry'],
      variables: 'r = radius, h = height',
    },
    {
      id: 'calculus_rules',
      subject: 'Mathematics',
      name: 'Calculus Derivatives & Integrals',
      expression: 'd/dx(xⁿ) = n·xⁿ⁻¹ | d/dx(eˣ) = eˣ | d/dx(ln x) = 1/x | ∫xⁿ dx = xⁿ⁺¹/(n+1) + C',
      keywords: ['calculus formulas', 'derivative rules', 'integral rules', 'power rule', 'chain rule'],
      variables: 'n ≠ -1 for power rule integral; C = integration constant',
    },
    {
      id: 'permutations_combinations',
      subject: 'Mathematics',
      name: 'Permutations & Combinations',
      expression: 'nPr = n! / (n - r)!  |  nCr = n! / (r! * (n - r)!)',
      keywords: ['permutation', 'combination', 'npr', 'ncr', 'binomial coefficient'],
      variables: 'n = total items, r = chosen items',
    },
    {
      id: 'bayes_theorem',
      subject: 'Mathematics',
      name: 'Bayes’ Theorem',
      expression: 'P(A|B) = [P(B|A) * P(A)] / P(B)',
      keywords: ['bayes theorem', 'conditional probability', 'bayesian'],
      variables: 'P(A|B) = posterior probability, P(B|A) = likelihood, P(A) = prior, P(B) = evidence',
    },

    // ================= CHEMISTRY =================
    {
      id: 'moles_formula',
      subject: 'Chemistry',
      name: 'Number of Moles',
      expression: 'n = m / M',
      keywords: ['moles formula', 'number of moles', 'molar mass', 'n = m/m'],
      variables: 'm = mass (g), M = molar mass (g/mol)',
      unit: 'mol',
      paramAliases: { m: ['m', 'mass'], M: ['molar mass', 'molar'] },
      compute: ({ m, M }) => {
        if (m === undefined || !M) return null;
        return { value: m / M, steps: `${m} / ${M}` };
      },
    },
    {
      id: 'molarity',
      subject: 'Chemistry',
      name: 'Molarity (Concentration)',
      expression: 'M = n / V',
      keywords: ['molarity', 'concentration formula', 'm = n/v'],
      variables: 'n = moles of solute (mol), V = volume of solution (L)',
      unit: 'mol/L (M)',
      paramAliases: { n: ['n', 'moles'], v: ['v', 'volume'] },
      compute: ({ n, v }) => {
        if (n === undefined || !v) return null;
        return { value: n / v, steps: `${n} / ${v}` };
      },
    },
    {
      id: 'dilution_formula',
      subject: 'Chemistry',
      name: 'Dilution Formula',
      expression: 'M₁ * V₁ = M₂ * V₂',
      keywords: ['dilution formula', 'm1v1 = m2v2'],
      variables: 'M₁, V₁ = initial molarity & volume; M₂, V₂ = final molarity & volume',
    },
    {
      id: 'ph_formula',
      subject: 'Chemistry',
      name: 'pH Formula',
      expression: 'pH = -log₁₀[H⁺]  |  pH + pOH = 14 (at 25°C)',
      keywords: ['ph formula', 'poh', 'hydrogen ion concentration'],
      variables: '[H⁺] = hydrogen ion molarity (mol/L)',
    },
    {
      id: 'gibbs_free_energy',
      subject: 'Chemistry',
      name: 'Gibbs Free Energy',
      expression: 'ΔG = ΔH - T * ΔS',
      keywords: ['gibbs free energy', 'spontaneity', 'dg = dh - tds'],
      variables: 'ΔH = enthalpy change, T = temperature (K), ΔS = entropy change (spontaneous when ΔG < 0)',
    },
    {
      id: 'arrhenius_equation',
      subject: 'Chemistry',
      name: 'Arrhenius Equation (Reaction Rate)',
      expression: 'k = A * e^(-Eₐ / (R * T))',
      keywords: ['arrhenius', 'activation energy', 'rate constant'],
      variables: 'k = rate constant, A = pre-exponential factor, Eₐ = activation energy, R = 8.314, T = Kelvin',
    },
    {
      id: 'beer_lambert',
      subject: 'Chemistry',
      name: 'Beer–Lambert Law',
      expression: 'A = ε * l * c',
      keywords: ['beer lambert', 'absorbance', 'spectrophotometry'],
      variables: 'A = absorbance, ε = molar absorptivity, l = path length (cm), c = concentration (M)',
    },
    {
      id: 'half_life',
      subject: 'Chemistry',
      name: 'Half-Life Decay Formula',
      expression: 'N(t) = N₀ * (1/2)^(t / t₁/₂)',
      keywords: ['half life formula', 'radioactive decay', 'half-life'],
      variables: 'N₀ = initial amount, t = elapsed time, t₁/₂ = half-life',
    },

    // ================= ECONOMICS =================
    {
      id: 'gdp_expenditure',
      subject: 'Economics',
      name: 'GDP (Expenditure Approach)',
      expression: 'GDP = C + I + G + (X - M)',
      keywords: ['gdp formula', 'expenditure approach', 'c + i + g + x - m'],
      variables: 'C = consumption, I = investment, G = government spending, X = exports, M = imports',
      paramAliases: { c: ['c', 'consumption'], i: ['i', 'investment'], g: ['g', 'government'], x: ['x', 'exports'], m: ['m', 'imports'] },
      compute: ({ c, i, g, x = 0, m = 0 }) => {
        if (c === undefined || i === undefined || g === undefined) return null;
        return { value: c + i + g + (x - m), steps: `${c} + ${i} + ${g} + (${x} - ${m})` };
      },
    },
    {
      id: 'price_elasticity',
      subject: 'Economics',
      name: 'Price Elasticity of Demand (PED)',
      expression: 'PED = (% Change in Quantity Demanded) / (% Change in Price)',
      keywords: ['price elasticity', 'elasticity of demand', 'ped formula'],
      variables: '|PED| > 1 is elastic, |PED| < 1 is inelastic, |PED| = 1 is unit elastic',
    },
    {
      id: 'keynesian_multiplier',
      subject: 'Economics',
      name: 'Keynesian Spending Multiplier',
      expression: 'k = 1 / (1 - MPC) = 1 / MPS',
      keywords: ['keynesian multiplier', 'spending multiplier', 'mpc', 'mps'],
      variables: 'MPC = marginal propensity to consume, MPS = marginal propensity to save',
    },
    {
      id: 'inflation_rate',
      subject: 'Economics',
      name: 'Inflation Rate (CPI)',
      expression: 'Inflation Rate (%) = ((CPI₂ - CPI₁) / CPI₁) × 100',
      keywords: ['inflation rate', 'cpi formula', 'consumer price index'],
      variables: 'CPI₁ = earlier price index, CPI₂ = current price index',
      unit: '%',
    },
    {
      id: 'real_gdp',
      subject: 'Economics',
      name: 'Real GDP & GDP Deflator',
      expression: 'Real GDP = (Nominal GDP / GDP Deflator) × 100',
      keywords: ['real gdp', 'nominal gdp', 'gdp deflator'],
      variables: 'Adjusts nominal output for price-level inflation',
    },
    {
      id: 'quantity_theory_money',
      subject: 'Economics',
      name: 'Quantity Theory of Money',
      expression: 'M * V = P * Y',
      keywords: ['quantity theory of money', 'mv = py', 'velocity of money'],
      variables: 'M = money supply, V = velocity of money, P = price level, Y = real output',
    },

    // ================= ACCOUNTANCY & FINANCE =================
    {
      id: 'accounting_equation',
      subject: 'Accountancy & Finance',
      name: 'Fundamental Accounting Equation',
      expression: 'Assets = Liabilities + Equity',
      keywords: ['accounting equation', 'balance sheet equation', 'assets = liabilities + equity'],
      variables: 'Assets = resources owned, Liabilities = debts owed, Equity = owner’s residual claim',
    },
    {
      id: 'cogs_formula',
      subject: 'Accountancy & Finance',
      name: 'Cost of Goods Sold (COGS)',
      expression: 'COGS = Opening Inventory + Purchases - Closing Inventory',
      keywords: ['cogs', 'cost of goods sold'],
      variables: 'Direct cost attributable to goods sold during the period',
    },
    {
      id: 'profit_margins',
      subject: 'Accountancy & Finance',
      name: 'Gross Profit & Net Profit Margin',
      expression: 'Gross Margin (%) = (Gross Profit / Revenue) × 100 | Net Margin (%) = (Net Income / Revenue) × 100',
      keywords: ['gross profit margin', 'net profit margin', 'profit margin formula'],
      variables: 'Gross Profit = Revenue - COGS',
    },
    {
      id: 'current_ratio',
      subject: 'Accountancy & Finance',
      name: 'Current Ratio & Working Capital',
      expression: 'Current Ratio = Current Assets / Current Liabilities | Working Capital = Current Assets - Current Liabilities',
      keywords: ['current ratio', 'working capital', 'liquidity ratio'],
      variables: 'Measures short-term liquidity (healthy Current Ratio is often ~1.5–2.0)',
    },
    {
      id: 'quick_ratio',
      subject: 'Accountancy & Finance',
      name: 'Quick Ratio (Acid-Test Ratio)',
      expression: 'Quick Ratio = (Current Assets - Inventory) / Current Liabilities',
      keywords: ['quick ratio', 'acid test ratio'],
      variables: 'Strict short-term liquidity excluding inventory',
    },
    {
      id: 'debt_to_equity',
      subject: 'Accountancy & Finance',
      name: 'Debt-to-Equity & ROE / ROA',
      expression: 'Debt/Equity = Total Liabilities / Equity | ROE = Net Income / Equity | ROA = Net Income / Total Assets',
      keywords: ['debt to equity', 'roe', 'return on equity', 'roa', 'return on assets'],
      variables: 'Measures financial leverage and profitability',
    },
    {
      id: 'eps_pe',
      subject: 'Accountancy & Finance',
      name: 'EPS & P/E Ratio',
      expression: 'EPS = (Net Income - Preferred Dividends) / Shares | P/E = Share Price / EPS',
      keywords: ['eps', 'earnings per share', 'p/e ratio', 'pe ratio'],
      variables: 'Valuation metrics used in equity analysis',
    },
    {
      id: 'depreciation_slm',
      subject: 'Accountancy & Finance',
      name: 'Depreciation (Straight-Line & WDV)',
      expression: 'SLM Annual Dep = (Cost - Salvage Value) / Useful Life | WDV = Book Value × Rate',
      keywords: ['depreciation', 'straight line method', 'slm', 'wdv', 'written down value'],
      variables: 'Allocates the cost of a tangible asset over its useful life',
    },
    {
      id: 'break_even_point',
      subject: 'Accountancy & Finance',
      name: 'Break-Even Point (Units)',
      expression: 'BEP (units) = Fixed Costs / (Selling Price per Unit - Variable Cost per Unit)',
      keywords: ['break even', 'break-even', 'break even point', 'contribution margin'],
      variables: 'Fixed Costs, Selling Price per Unit, Variable Cost per Unit',
      unit: 'units',
      paramAliases: {
        fc: ['fixed cost', 'fixed costs', 'fixed'],
        p: ['price', 'selling price'],
        vc: ['variable cost', 'variable costs', 'variable'],
      },
      compute: ({ fc, p, vc }) => {
        if (fc === undefined || p === undefined || vc === undefined || p <= vc) return null;
        return { value: fc / (p - vc), steps: `${fc} / (${p} - ${vc})` };
      },
    },
    {
      id: 'simple_interest',
      subject: 'Accountancy & Finance',
      name: 'Simple Interest',
      expression: 'SI = (P * r * t) / 100',
      keywords: ['simple interest', 'si formula'],
      variables: 'P = principal, r = annual rate (%), t = time (years)',
      paramAliases: { p: ['p', 'principal'], r: ['r', 'rate'], t: ['t', 'time', 'years'] },
      compute: ({ p, r, t }) => {
        if (p === undefined || r === undefined || t === undefined) return null;
        return { value: (p * r * t) / 100, steps: `(${p} × ${r} × ${t}) / 100` };
      },
    },
    {
      id: 'compound_interest',
      subject: 'Accountancy & Finance',
      name: 'Compound Interest',
      expression: 'A = P * (1 + r/n)^(n*t)  |  CI = A - P',
      keywords: ['compound interest formula', 'compound interest', 'ci formula'],
      variables: 'P = principal, r = annual rate (%), t = time (years), n = compounding/year (default 1)',
      paramAliases: { p: ['p', 'principal'], r: ['r', 'rate'], t: ['t', 'time', 'years'], n: ['n', 'compounding'] },
      compute: ({ p, r, t, n = 1 }) => {
        if (p === undefined || r === undefined || t === undefined) return null;
        const rateDec = r > 1 ? r / 100 : r;
        const amount = p * Math.pow(1 + rateDec / n, n * t);
        const ci = amount - p;
        return {
          value: `Amount = ${amount.toFixed(2)}, Interest = ${ci.toFixed(2)}`,
          steps: `${p} × (1 + ${rateDec}/${n})^(${n}×${t})`,
        };
      },
    },
    {
      id: 'emi_formula',
      subject: 'Accountancy & Finance',
      name: 'Loan EMI Formula',
      expression: 'EMI = [P * r * (1+r)ⁿ] / [(1+r)ⁿ - 1]',
      keywords: ['emi', 'emi formula', 'loan payment'],
      variables: 'P = loan principal, r = monthly rate (annual%/12/100), n = months',
      paramAliases: { p: ['p', 'principal', 'loan'], r: ['r', 'rate'], n: ['n', 'months', 'time'] },
      compute: ({ p, r, n }) => {
        if (p === undefined || r === undefined || !n) return null;
        const mr = r / 12 / 100;
        const factor = Math.pow(1 + mr, n);
        const emi = (p * mr * factor) / (factor - 1);
        return { value: Number(emi.toFixed(2)), steps: `Monthly rate = ${(mr * 100).toFixed(4)}%, n = ${n} months` };
      },
    },

    // ================= COMPUTER SCIENCE & ENGINEERING =================
    {
      id: 'big_o_complexity',
      subject: 'Computer Science & Engineering',
      name: 'Big-O Time Complexities',
      expression: 'O(1) < O(log n) < O(n) < O(n log n) < O(n²) < O(2ⁿ)',
      keywords: ['big o', 'time complexity', 'space complexity', 'algorithm complexity'],
      variables: 'n = input size (e.g., O(log n) binary search, O(n log n) merge sort)',
    },
    {
      id: 'shannon_entropy',
      subject: 'Computer Science & Engineering',
      name: 'Shannon Information Entropy',
      expression: 'H(X) = -Σ p(x) * log₂ p(x)',
      keywords: ['shannon entropy', 'information entropy', 'bits of information'],
      variables: 'p(x) = probability of symbol x; measured in bits',
    },
    {
      id: 'amdahls_law',
      subject: 'Computer Science & Engineering',
      name: 'Amdahl’s Law (Parallel Speedup)',
      expression: 'Speedup = 1 / ((1 - P) + P / S)',
      keywords: ['amdahl', 'amdahls law', 'parallel speedup'],
      variables: 'P = parallelizable fraction, S = speedup of parallel portion',
    },
    {
      id: 'transformer_attention',
      subject: 'Computer Science & Engineering',
      name: 'Scaled Dot-Product Attention (Transformers)',
      expression: 'Attention(Q, K, V) = softmax((Q * Kᵀ) / √dₖ) * V',
      keywords: ['transformer attention', 'self attention', 'scaled dot product', 'qkv'],
      variables: 'Q = queries, K = keys, V = values, dₖ = key/head dimension',
    },

    // ================= BIOLOGY & STATISTICS =================
    {
      id: 'hardy_weinberg',
      subject: 'Biology & Statistics',
      name: 'Hardy–Weinberg Equilibrium',
      expression: 'p² + 2pq + q² = 1  (with p + q = 1)',
      keywords: ['hardy weinberg', 'allele frequency', 'population genetics'],
      variables: 'p = dominant allele frequency, q = recessive allele frequency',
    },
    {
      id: 'bmi_formula',
      subject: 'Biology & Statistics',
      name: 'Body Mass Index (BMI)',
      expression: 'BMI = weight (kg) / height (m)²',
      keywords: ['bmi', 'body mass index'],
      variables: 'weight in kg, height in meters',
      unit: 'kg/m²',
      paramAliases: { w: ['w', 'weight', 'mass'], h: ['h', 'height'] },
      compute: ({ w, h }) => {
        if (w === undefined || !h) return null;
        return { value: Number((w / (h * h)).toFixed(2)), steps: `${w} / ${h}²` };
      },
    },
    {
      id: 'z_score',
      subject: 'Biology & Statistics',
      name: 'Z-Score (Standard Score)',
      expression: 'z = (x - μ) / σ',
      keywords: ['z score', 'z-score', 'standard score', 'standard deviation formula'],
      variables: 'x = data point, μ = mean, σ = standard deviation',
      paramAliases: { x: ['x', 'value'], mu: ['mu', 'mean'], sigma: ['sigma', 'sd', 'std', 'deviation'] },
      compute: ({ x, mu, sigma }) => {
        if (x === undefined || mu === undefined || !sigma) return null;
        return { value: Number(((x - mu) / sigma).toFixed(4)), steps: `(${x} - ${mu}) / ${sigma}` };
      },
    },
    {
      id: 'population_growth',
      subject: 'Biology & Statistics',
      name: 'Exponential & Logistic Population Growth',
      expression: 'dN/dt = rN  (Exponential)  |  dN/dt = rN(1 - N/K)  (Logistic)',
      keywords: ['population growth', 'carrying capacity', 'logistic growth'],
      variables: 'N = population size, r = growth rate, K = carrying capacity',
    },
  ];

  const SUBJECT_ALIASES = {
    physics: 'Physics',
    math: 'Mathematics',
    maths: 'Mathematics',
    mathematics: 'Mathematics',
    algebra: 'Mathematics',
    geometry: 'Mathematics',
    calculus: 'Mathematics',
    trigonometry: 'Mathematics',
    chemistry: 'Chemistry',
    economics: 'Economics',
    economy: 'Economics',
    accountancy: 'Accountancy & Finance',
    accounting: 'Accountancy & Finance',
    finance: 'Accountancy & Finance',
    'computer science': 'Computer Science & Engineering',
    cs: 'Computer Science & Engineering',
    engineering: 'Computer Science & Engineering',
    biology: 'Biology & Statistics',
    statistics: 'Biology & Statistics',
  };

  function normalize(str) {
    return String(str || '')
      .toLowerCase()
      .replace(/[^a-z0-9.+\-*/=\s]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function listBySubject(query) {
    const norm = normalize(query);
    if (!/\b(formula|formulas|equation|equations|list|all)\b/.test(norm)) return null;
    for (const [alias, subj] of Object.entries(SUBJECT_ALIASES)) {
      if (norm.includes(alias)) {
        const items = FORMULAS.filter((f) => f.subject === subj);
        return { subject: subj, items };
      }
    }
    return null;
  }

  function findFormula(query) {
    const norm = normalize(query);
    if (!norm) return null;

    let best = null;
    let bestScore = 0;
    const tokens = new Set(norm.split(' ').filter((w) => w.length > 1));

    for (const f of FORMULAS) {
      let score = 0;
      const nameNorm = normalize(f.name);
      if (norm.includes(nameNorm)) score += 20;

      for (const kw of f.keywords) {
        const kwNorm = normalize(kw);
        if (kwNorm.includes(' ')) {
          if (norm.includes(kwNorm)) score += 14 + kwNorm.length * 0.2;
        } else if (tokens.has(kwNorm)) {
          score += 8;
        }
      }

      if (score > bestScore) {
        bestScore = score;
        best = f;
      }
    }

    if (!best || bestScore < 8) return null;
    return { formula: best, score: bestScore };
  }

  function extractNumberWithUnit(query, keywordsPattern, unitPattern) {
    const re = new RegExp(
      `(?:${keywordsPattern})\\s*(?:=|is|of|to|for|:)?\\s*(-?\\d+(?:\\.\\d+)?)\\s*(${unitPattern})?\\b`,
      'i'
    );
    const m = query.match(re);
    if (!m) return null;
    return { value: parseFloat(m[1]), unit: (m[2] || '').toLowerCase() };
  }

  function trySolveMotionWordProblem(query) {
    const lower = query.toLowerCase();
    const mentionsMotion = /\b(speed|velocity|distance|cover|travel|time taken|how long|how fast|how far)\b/i.test(lower);
    if (!mentionsMotion) return null;

    const speedHit = extractNumberWithUnit(
      query,
      'speed|velocity|rate',
      'km\\/h|kmph|kmh|km|m\\/s|mps|mph'
    );
    const distHit = extractNumberWithUnit(
      query,
      'distance|cover|travel(?:led|ed)?|displacement|length|path',
      'km|kilometers?|kilometres?|m|meters?|metres?|mi|miles?'
    );
    const timeHit = extractNumberWithUnit(
      query,
      'time(?:\\s+taken)?|duration',
      'h|hr|hrs|hours?|min|mins|minutes?|s|sec|secs|seconds?'
    );

    const toMeters = (val, unit) => {
      if (!unit || unit.startsWith('m')) return val;
      if (unit.startsWith('km') || unit.startsWith('kilo')) return val * 1000;
      if (unit.startsWith('mi')) return val * 1609.34;
      return val;
    };
    const toMps = (val, unit) => {
      // In casual prompts like "speed is 110km", treat "km" on speed as km/h
      if (!unit || unit === 'km' || unit.startsWith('km/h') || unit === 'kmph' || unit === 'kmh') {
        return (val * 1000) / 3600;
      }
      if (unit === 'mph') return val * 0.44704;
      return val; // m/s or mps
    };
    const toSeconds = (val, unit) => {
      if (!unit || unit.startsWith('s')) return val;
      if (unit.startsWith('min')) return val * 60;
      if (unit.startsWith('h')) return val * 3600;
      return val;
    };

    const massHit = extractNumberWithUnit(query, 'weight|mass', 'kg|g');
    const massNote = massHit
      ? ` (Note: ${massHit.value} ${massHit.unit || 'kg'} mass/weight does not change constant-speed travel time.)`
      : '';

    if (speedHit && distHit && !timeHit) {
      const distM = toMeters(distHit.value, distHit.unit);
      const speedMps = toMps(speedHit.value, speedHit.unit);
      if (speedMps <= 0) return null;
      const sec = distM / speedMps;
      const mins = sec / 60;
      const hrs = sec / 3600;
      const speedLabel = speedHit.unit === 'km' || !speedHit.unit ? `${speedHit.value} km/h` : `${speedHit.value} ${speedHit.unit}`;
      const distLabel = `${distHit.value} ${distHit.unit || 'm'}`;
      return {
        formula: {
          name: 'Time, Speed & Distance',
          subject: 'Physics',
          expression: 't = d / v',
        },
        params: { distance_m: distM, speed_mps: speedMps },
        value: Number(sec.toFixed(2)),
        formatted: `${Number(sec.toFixed(2))} seconds (${Number(mins.toFixed(2))} min / ${Number(hrs.toFixed(4))} hr)`,
        unit: '',
        steps: `d = ${distLabel} = ${distM} m, v = ${speedLabel} = ${speedMps.toFixed(2)} m/s -> t = ${distM} / ${speedMps.toFixed(2)} = ${sec.toFixed(2)} s${massNote}`,
      };
    }

    if (distHit && timeHit && !speedHit) {
      const distM = toMeters(distHit.value, distHit.unit);
      const timeS = toSeconds(timeHit.value, timeHit.unit);
      if (timeS <= 0) return null;
      const mps = distM / timeS;
      const kmh = mps * 3.6;
      return {
        formula: {
          name: 'Speed, Distance & Time',
          subject: 'Physics',
          expression: 'v = d / t',
        },
        params: { distance_m: distM, time_s: timeS },
        value: Number(mps.toFixed(2)),
        formatted: `${Number(mps.toFixed(2))} m/s (${Number(kmh.toFixed(2))} km/h)`,
        unit: '',
        steps: `v = ${distM} m / ${timeS} s = ${mps.toFixed(2)} m/s (${kmh.toFixed(2)} km/h)`,
      };
    }

    if (speedHit && timeHit && !distHit) {
      const speedMps = toMps(speedHit.value, speedHit.unit);
      const timeS = toSeconds(timeHit.value, timeHit.unit);
      const distM = speedMps * timeS;
      return {
        formula: {
          name: 'Distance, Speed & Time',
          subject: 'Physics',
          expression: 'd = v × t',
        },
        params: { speed_mps: speedMps, time_s: timeS },
        value: Number(distM.toFixed(2)),
        formatted: `${Number(distM.toFixed(2))} m (${Number((distM / 1000).toFixed(3))} km)`,
        unit: '',
        steps: `d = ${speedMps.toFixed(2)} m/s × ${timeS} s = ${distM.toFixed(2)} m`,
      };
    }

    return null;
  }

  function extractParamsForFormula(query, f) {
    const params = {};
    for (const [key, aliases] of Object.entries(f.paramAliases)) {
      const sorted = [...aliases].sort((a, b) => b.length - a.length);
      for (const alias of sorted) {
        const esc = alias.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        const re = new RegExp(`\\b${esc}\\s*(?:=|is|:|of)?\\s*(-?\\d+(?:\\.\\d+)?)`, 'i');
        const m = query.match(re);
        if (m) {
          params[key] = parseFloat(m[1]);
          break;
        }
      }
    }
    return params;
  }

  function parseLinearP(rhs) {
    const cleaned = String(rhs || '')
      .replace(/[−–—]/g, '-')
      .replace(/\s+/g, '')
      .replace(/\*p\b/gi, 'P');
    if (!/p/i.test(cleaned)) return null;

    let a = 0;
    let b = 0;
    // Split into signed terms like +120, -2P, +3P, -30
    const terms = cleaned.match(/[+-]?[^+-]+/g);
    if (!terms) return null;

    for (const term of terms) {
      if (/p$/i.test(term)) {
        const coeff = term.slice(0, -1);
        if (coeff === '' || coeff === '+') b += 1;
        else if (coeff === '-') b -= 1;
        else {
          const v = parseFloat(coeff);
          if (Number.isNaN(v)) return null;
          b += v;
        }
      } else {
        const v = parseFloat(term);
        if (Number.isNaN(v)) return null;
        a += v;
      }
    }
    return { a, b };
  }

  function trySolveEconomicsProblem(query) {
    const text = String(query || '').replace(/[−–—]/g, '-');
    const eqExpr = '([0-9.+\\-*\\s]+[pe](?:\\s*[+-]\\s*[0-9.]+)?|[0-9.]+\\s*[+-]\\s*[0-9.*]*[pe])';
    const qdMatch = text.match(new RegExp(`\\b(?:q_?d|demand)\\s*(?:=|:|-)\\s*${eqExpr}\\b`, 'i'));
    const qsMatch = text.match(new RegExp(`\\b(?:q_?s|q[.,]|supply)\\s*(?:=|:|-)\\s*${eqExpr}\\b`, 'i'));
    if (!qdMatch || !qsMatch) return null;

    const d = parseLinearP(qdMatch[1].replace(/e\b/gi, 'P'));
    const s = parseLinearP(qsMatch[1].replace(/e\b/gi, 'P'));
    if (!d || !s || d.b === s.b) return null;

    const pStar = (s.a - d.a) / (d.b - s.b);
    const qStar = d.a + d.b * pStar;
    const fmt = (n) => (Number.isInteger(n) ? String(n) : Number(n.toFixed(4)).toString());

    const stepLines = [
      `1. Equilibrium (Qd = Qs): ${qdMatch[1].trim()} = ${qsMatch[1].trim()} → P* = ${fmt(pStar)}, Q* = ${fmt(qStar)}`,
    ];

    const floorMatch = text.match(/price\s+f[li1][0o]or\s*(?:of|at|=|is|m)?\s*[^\d-]*(-?\d+(?:\.\d+)?)/i);
    if (floorMatch) {
      const pf = parseFloat(floorMatch[1]);
      const qsF = s.a + s.b * pf;
      const qdAlg = d.a + d.b * pf;
      const qdPhys = Math.max(0, qdAlg);
      if (pf > pStar) {
        const surplusPhys = qsF - qdPhys;
        const surplusAlg = qsF - qdAlg;
        const note = qdAlg < 0 ? ` (algebraic Qd = ${fmt(qdAlg)}, clamped to 0 physically; algebraic surplus = ${fmt(surplusAlg)})` : '';
        stepLines.push(
          `2. Price Floor P = ${fmt(pf)} (> P* = ${fmt(pStar)}, binding): Qs = ${fmt(qsF)}, Qd = ${fmt(qdPhys)}${note} → Surplus = ${fmt(surplusPhys)} units`
        );
      } else {
        stepLines.push(
          `2. Price Floor P = ${fmt(pf)} (≤ P* = ${fmt(pStar)}, non-binding): Market stays at equilibrium → Surplus = 0 units`
        );
      }
    }

    const ceilMatch = text.match(/price\s+ce[li1]{2}[li1]?n[gq]\s*(?:of|at|=|is|m)?\s*[^\d-]*(-?\d+(?:\.\d+)?)/i);
    if (ceilMatch) {
      const pc = parseFloat(ceilMatch[1]);
      if (pc >= pStar) {
        stepLines.push(
          `3. Price Ceiling P = ${fmt(pc)} (≥ P* = ${fmt(pStar)}, non-binding): Market remains at P* = ${fmt(pStar)}, Q* = ${fmt(qStar)} → Shortage = 0 units`
        );
      } else {
        const qdC = Math.max(0, d.a + d.b * pc);
        const qsC = Math.max(0, s.a + s.b * pc);
        const shortage = qdC - qsC;
        stepLines.push(
          `3. Price Ceiling P = ${fmt(pc)} (< P* = ${fmt(pStar)}, binding): Qd = ${fmt(qdC)}, Qs = ${fmt(qsC)} → Shortage = ${fmt(shortage)} units`
        );
      }
    }

    return {
      formula: {
        id: 'econ_market_equilibrium_solver',
        subject: 'Economics',
        name: 'Market Equilibrium, Price Floor & Price Ceiling',
        expression: 'Qd = Qs  |  Surplus = Qs - Qd (if P_floor > P*)  |  Shortage = Qd - Qs (if P_ceiling < P*)',
      },
      params: { pStar, qStar },
      value: qStar,
      formatted: `P* = ${fmt(pStar)}, Q* = ${fmt(qStar)}`,
      unit: '',
      steps: stepLines.join('\n'),
    };
  }

  function tryCalculate(query) {
    const norm = normalize(query);
    if (!/\d/.test(norm)) return null;

    // 0. Economics Demand & Supply Equilibrium + Price Floor / Ceiling Solver
    const econRes = trySolveEconomicsProblem(query);
    if (econRes) return econRes;

    // 1. Natural-language motion/speed/distance/time word problems with unit conversion
    const motionRes = trySolveMotionWordProblem(query);
    if (motionRes) return motionRes;

    // 2. Direct formula match first, then topic-relevant fallback scan (never match unrelated 1-letter aliases)
    const candidates = [];
    const hit = findFormula(query);
    if (hit && hit.formula.compute && hit.formula.paramAliases) {
      candidates.push(hit.formula);
    }
    const qNorm = normalize(query);
    for (const f of FORMULAS) {
      if (!f.compute || !f.paramAliases || candidates.includes(f)) continue;
      const relevant =
        (f.keywords || []).some((kw) => qNorm.includes(normalize(kw))) ||
        qNorm.includes(normalize(f.name));
      if (relevant) candidates.push(f);
    }

    for (const f of candidates) {
      const params = extractParamsForFormula(query, f);
      const res = f.compute(params);
      if (!res) continue;

      const formatted =
        typeof res.value === 'number'
          ? Number.isInteger(res.value)
            ? String(res.value)
            : Number(res.value.toPrecision(6)).toString()
          : String(res.value);

      return {
        formula: f,
        params,
        value: res.value,
        formatted,
        unit: res.unit || f.unit || '',
        steps: res.steps,
      };
    }

    return null;
  }

  function getStats() {
    const subjects = {};
    for (const f of FORMULAS) {
      subjects[f.subject] = (subjects[f.subject] || 0) + 1;
    }
    return {
      formulaCount: FORMULAS.length,
      subjectCount: Object.keys(subjects).length,
      subjects,
    };
  }

  return {
    FORMULAS,
    listBySubject,
    findFormula,
    tryCalculate,
    getStats,
  };
});
