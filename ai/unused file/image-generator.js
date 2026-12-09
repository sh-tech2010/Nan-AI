/**
 * Nan AI 100% Local Image Generator + Teach & Train Engine (UMD: Node + Browser)
 * - Neural Prompt-to-Visual Latent Mapper (learns prompt -> palette, mood, primitives, layout)
 * - Procedural Canvas / RGBA Scene & Diagram Synthesizer (nature, space, science diagrams, objects, custom taught concepts)
 * - Teachable via chat ("teach image <name>: <description>") or uploaded images
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.AIImageGenerator = factory();
  }
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const STORAGE_KEY = 'nan_ai_image_gen_v1';

  const COLOR_MAP = {
    red: [239, 68, 68],
    crimson: [220, 38, 38],
    scarlet: [225, 29, 72],
    orange: [249, 115, 22],
    amber: [245, 158, 11],
    gold: [245, 158, 11],
    golden: [251, 191, 36],
    yellow: [250, 204, 21],
    green: [34, 197, 94],
    emerald: [16, 185, 129],
    teal: [20, 184, 166],
    turquoise: [45, 212, 191],
    cyan: [34, 211, 238],
    blue: [59, 130, 246],
    indigo: [99, 102, 241],
    purple: [168, 85, 247],
    violet: [139, 92, 246],
    magenta: [217, 70, 239],
    pink: [236, 72, 153],
    rose: [244, 63, 94],
    lavender: [192, 132, 252],
    silver: [203, 213, 225],
    white: [241, 245, 249],
    black: [15, 23, 42],
    dark: [10, 15, 28],
    midnight: [8, 13, 28],
    neon: [34, 211, 238],
    pastel: [244, 180, 212],
    sunset: [249, 115, 22],
    ocean: [14, 165, 233],
    forest: [22, 163, 74],
    space: [15, 23, 42],
    brown: [146, 64, 14],
    sand: [217, 179, 130],
    snow: [241, 245, 249],
    ice: [186, 230, 253],
    fire: [249, 115, 22],
    flame: [239, 68, 68],
  };

  const DEFAULT_CONCEPTS = [
    // Core & Science / Diagrams
    { name: 'sunset', keywords: ['sunset', 'dusk', 'horizon', 'evening sky'], scene: 'sunset', palette: [[15, 23, 42], [249, 115, 22], [250, 204, 21]], primitives: ['sky_gradient', 'sun', 'mountains', 'water_reflection'] },
    { name: 'mountain', keywords: ['mountain', 'mountains', 'hill', 'hills', 'peak', 'valley', 'alps', 'summit'], scene: 'mountain', palette: [[14, 165, 233], [51, 65, 85], [241, 245, 249]], primitives: ['sky_gradient', 'sun', 'mountains', 'snow_caps'] },
    { name: 'ocean', keywords: ['ocean', 'sea', 'beach', 'waves', 'water', 'coastline'], scene: 'ocean', palette: [[56, 189, 248], [14, 116, 144], [250, 204, 21]], primitives: ['sky_gradient', 'sun', 'waves'] },
    { name: 'forest', keywords: ['forest', 'trees', 'woods', 'jungle', 'nature', 'woodland'], scene: 'forest', palette: [[14, 165, 233], [22, 163, 74], [20, 83, 45]], primitives: ['sky_gradient', 'ground', 'trees'] },
    { name: 'space', keywords: ['space', 'galaxy', 'stars', 'cosmos', 'universe', 'nebula', 'deep space'], scene: 'space', palette: [[2, 4, 10], [99, 102, 241], [34, 211, 238]], primitives: ['stars', 'nebula', 'planet', 'rings'] },
    { name: 'solar system', keywords: ['solar system', 'planets', 'orbit', 'planetary'], scene: 'solar_system', palette: [[2, 4, 10], [245, 158, 11], [254, 240, 138]], primitives: ['stars', 'nebula', 'sun', 'orbits', 'planets'] },
    { name: 'atom', keywords: ['atom', 'electron', 'nucleus', 'quantum', 'atomic'], scene: 'atom', palette: [[10, 15, 28], [34, 211, 238], [249, 115, 22]], primitives: ['nucleus', 'electron_orbits'] },
    { name: 'dna', keywords: ['dna', 'helix', 'genetics', 'chromosome', 'genome'], scene: 'dna', palette: [[10, 15, 28], [34, 211, 238], [236, 72, 153]], primitives: ['double_helix'] },
    { name: 'neural network', keywords: ['neural network', 'brain', 'ai', 'nodes', 'schema', 'deep learning'], scene: 'neural', palette: [[7, 11, 20], [34, 211, 238], [168, 85, 247]], primitives: ['neural_mesh'] },
    { name: 'supply and demand', keywords: ['supply and demand', 'equilibrium', 'economics graph', 'demand curve', 'supply curve'], scene: 'econ_graph', palette: [[10, 15, 28], [34, 211, 238], [249, 115, 22]], primitives: ['axes', 'demand_supply_curves'] },
    { name: 'city', keywords: ['city', 'skyline', 'buildings', 'cyberpunk', 'night city', 'downtown'], scene: 'city', palette: [[6, 10, 24], [168, 85, 247], [34, 211, 238]], primitives: ['stars', 'buildings', 'windows', 'wet_reflection'] },
    { name: 'robot', keywords: ['robot', 'bot', 'android', 'nan ai', 'cyborg', 'mech'], scene: 'robot', palette: [[15, 23, 42], [56, 189, 248], [34, 211, 238]], primitives: ['robot_head', 'antenna', 'glow_eyes'] },
    { name: 'rocket', keywords: ['rocket', 'spaceship', 'launch', 'shuttle', 'astronaut'], scene: 'rocket', palette: [[8, 12, 26], [241, 245, 249], [249, 115, 22]], primitives: ['stars', 'rocket_body', 'flame'] },
    { name: 'house', keywords: ['house', 'home', 'cottage', 'villa'], scene: 'house', palette: [[56, 189, 248], [249, 115, 22], [34, 197, 94]], primitives: ['sky_gradient', 'ground', 'house_body', 'sun'] },
    { name: 'flower', keywords: ['flower', 'rose', 'lotus', 'bloom', 'tulip', 'daisy', 'sunflower'], scene: 'flower', palette: [[15, 23, 42], [236, 72, 153], [34, 197, 94]], primitives: ['stem', 'petals'] },
    { name: 'rainbow', keywords: ['rainbow', 'spectrum', 'prism arc'], scene: 'rainbow', palette: [[56, 189, 248], [239, 68, 68], [168, 85, 247]], primitives: ['sky_gradient', 'rainbow_arc', 'sun'] },
    { name: 'cell', keywords: ['cell', 'biology cell', 'organelle', 'mitochondria'], scene: 'cell', palette: [[10, 15, 28], [34, 211, 238], [236, 72, 153]], primitives: ['cell_membrane'] },
    { name: 'magnetic field', keywords: ['magnetic field', 'magnet', 'bar magnet', 'field lines'], scene: 'magnet', palette: [[10, 15, 28], [239, 68, 68], [56, 189, 248]], primitives: ['magnet_field'] },
    { name: 'circuit', keywords: ['circuit', 'electric circuit', 'resistor', 'battery', 'ohms law'], scene: 'circuit', palette: [[10, 15, 28], [250, 204, 21], [34, 211, 238]], primitives: ['circuit_diagram'] },
    { name: 'pendulum', keywords: ['pendulum', 'shm', 'oscillation', 'bob'], scene: 'pendulum', palette: [[10, 15, 28], [56, 189, 248], [249, 115, 22]], primitives: ['pendulum_rig'] },
    { name: 'wave', keywords: ['wave', 'sine wave', 'wavelength', 'amplitude', 'frequency'], scene: 'wave', palette: [[10, 15, 28], [34, 211, 238], [168, 85, 247]], primitives: ['axes', 'sine_wave'] },
    { name: 'prism', keywords: ['prism', 'dispersion', 'refraction', 'glass prism'], scene: 'prism', palette: [[8, 12, 24], [241, 245, 249], [34, 211, 238]], primitives: ['glass_prism'] },
    { name: 'volcano', keywords: ['volcano', 'lava', 'eruption', 'magma', 'crater'], scene: 'volcano', palette: [[15, 23, 42], [239, 68, 68], [250, 204, 21]], primitives: ['stars', 'volcano_cone'] },
    { name: 'aurora', keywords: ['aurora', 'aurora borealis', 'northern lights', 'polar lights'], scene: 'aurora', palette: [[6, 12, 24], [34, 197, 94], [34, 211, 238]], primitives: ['stars', 'aurora_ribbons', 'mountains'] },
    { name: 'moon', keywords: ['moon', 'crescent', 'lunar', 'moonlight', 'full moon'], scene: 'moon', palette: [[6, 10, 24], [56, 189, 248], [250, 204, 21]], primitives: ['stars', 'crescent_moon'] },
    { name: 'waterfall', keywords: ['waterfall', 'cascade', 'river', 'cliff', 'stream'], scene: 'waterfall', palette: [[14, 165, 233], [34, 197, 94], [224, 242, 254]], primitives: ['sky_gradient', 'waterfall_cliff'] },
    { name: 'car', keywords: ['car', 'vehicle', 'automobile', 'sedan', 'sports car', 'race car'], scene: 'car', palette: [[56, 189, 248], [239, 68, 68], [34, 197, 94]], primitives: ['sky_gradient', 'ground', 'car_body'] },
    { name: 'cat', keywords: ['cat', 'kitten', 'kitty', 'pet', 'feline'], scene: 'cat', palette: [[15, 23, 42], [249, 115, 22], [250, 204, 21]], primitives: ['cat_face'] },
    { name: 'parabola', keywords: ['parabola', 'quadratic', 'math graph', 'function plot'], scene: 'parabola', palette: [[10, 15, 28], [34, 211, 238], [250, 204, 21]], primitives: ['axes', 'parabola_curve'] },
    { name: 'heart', keywords: ['heart', 'love', 'cardiac', 'romance'], scene: 'heart', palette: [[15, 23, 42], [239, 68, 68], [236, 72, 153]], primitives: ['heart_shape'] },
    { name: 'eclipse', keywords: ['eclipse', 'solar eclipse', 'corona', 'total eclipse'], scene: 'eclipse', palette: [[6, 10, 24], [249, 115, 22], [250, 204, 21]], primitives: ['stars', 'solar_eclipse'] },
    { name: 'bridge', keywords: ['bridge', 'suspension bridge', 'golden gate', 'arch bridge'], scene: 'bridge', palette: [[14, 165, 233], [239, 68, 68], [56, 189, 248]], primitives: ['sky_gradient', 'water_reflection', 'suspension_bridge'] },
    { name: 'butterfly', keywords: ['butterfly', 'monarch', 'wings', 'moth'], scene: 'butterfly', palette: [[15, 23, 42], [249, 115, 22], [250, 204, 21]], primitives: ['butterfly_wings'] },
    { name: 'lightning', keywords: ['lightning', 'thunderstorm', 'storm', 'thunder', 'bolt'], scene: 'lightning', palette: [[10, 15, 28], [168, 85, 247], [250, 204, 21]], primitives: ['storm_clouds', 'lightning_bolt'] },
    { name: 'satellite', keywords: ['satellite', 'spacecraft', 'space station', 'iss'], scene: 'satellite', palette: [[6, 10, 24], [56, 189, 248], [250, 204, 21]], primitives: ['stars', 'planet', 'space_satellite'] },
    { name: 'bar chart', keywords: ['bar chart', 'histogram', 'bar graph', 'statistics', 'data chart'], scene: 'bar_chart', palette: [[10, 15, 28], [34, 211, 238], [168, 85, 247]], primitives: ['axes', 'bar_chart_bars'] },

    // Landscapes & Nature
    { name: 'canyon', keywords: ['canyon', 'grand canyon', 'gorge', 'red rocks', 'mesa', 'ravine'], scene: 'canyon', palette: [[14, 165, 233], [194, 65, 12], [251, 146, 60]], primitives: ['sky_gradient', 'sun', 'canyon_layers'] },
    { name: 'desert', keywords: ['desert', 'dunes', 'sand dunes', 'sahara', 'oasis', 'cactus', 'arid'], scene: 'desert', palette: [[249, 115, 22], [217, 119, 6], [254, 240, 138]], primitives: ['sky_gradient', 'sun', 'desert_dunes'] },
    { name: 'lake', keywords: ['lake', 'pond', 'calm water', 'reflection', 'mirror lake', 'fjord'], scene: 'lake', palette: [[14, 165, 233], [56, 189, 248], [20, 83, 45]], primitives: ['sky_gradient', 'mountains', 'pine_silhouettes', 'lake_reflection'] },
    { name: 'island', keywords: ['island', 'tropical island', 'palm', 'palm tree', 'lagoon', 'paradise'], scene: 'island', palette: [[56, 189, 248], [250, 204, 21], [20, 184, 166]], primitives: ['sky_gradient', 'sun', 'waves', 'desert_dunes', 'trees'] },
    { name: 'glacier', keywords: ['glacier', 'snow', 'snowy', 'winter', 'iceberg', 'frozen', 'blizzard', 'arctic', 'tundra'], scene: 'glacier', palette: [[14, 116, 144], [186, 230, 253], [241, 245, 249]], primitives: ['sky_gradient', 'mountains', 'snow_caps', 'snowfall'] },
    { name: 'meadow', keywords: ['meadow', 'grassland', 'field', 'prairie', 'wildflowers', 'countryside', 'pasture'], scene: 'meadow', palette: [[56, 189, 248], [34, 197, 94], [250, 204, 21]], primitives: ['sky_gradient', 'sun', 'ground', 'petals'] },
    { name: 'cave', keywords: ['cave', 'cavern', 'grotto', 'underground', 'stalactite'], scene: 'cave', palette: [[10, 15, 28], [99, 102, 241], [34, 211, 238]], primitives: ['canyon_layers', 'crystal_shards', 'abstract_orbs'] },
    { name: 'cherry blossom', keywords: ['cherry blossom', 'sakura', 'blossom', 'spring tree', 'pink tree'], scene: 'cherry_blossom', palette: [[56, 189, 248], [244, 114, 182], [251, 207, 232]], primitives: ['sky_gradient', 'ground', 'trees', 'petals'] },
    { name: 'autumn forest', keywords: ['autumn', 'fall forest', 'maple', 'autumn leaves', 'fall foliage'], scene: 'autumn_forest', palette: [[249, 115, 22], [220, 38, 38], [245, 158, 11]], primitives: ['sky_gradient', 'ground', 'trees', 'pine_silhouettes'] },
    { name: 'bamboo', keywords: ['bamboo', 'bamboo forest', 'zen garden', 'zen'], scene: 'bamboo', palette: [[15, 23, 42], [34, 197, 94], [163, 230, 53]], primitives: ['sky_gradient', 'ground', 'pine_silhouettes'] },
    { name: 'coral reef', keywords: ['coral', 'coral reef', 'underwater', 'reef', 'seafloor', 'deep sea'], scene: 'coral_reef', palette: [[6, 78, 59], [20, 184, 166], [244, 63, 94]], primitives: ['waves', 'crystal_shards', 'fish_school'] },

    // Sky & Weather
    { name: 'sunrise', keywords: ['sunrise', 'dawn', 'morning sky', 'first light', 'daybreak'], scene: 'sunrise', palette: [[30, 27, 75], [249, 115, 22], [254, 240, 138]], primitives: ['sky_gradient', 'sun', 'mountains', 'bird_flock'] },
    { name: 'rain', keywords: ['rain', 'rainy', 'drizzle', 'downpour', 'monsoon', 'umbrella', 'rainstorm'], scene: 'rain', palette: [[15, 23, 42], [71, 85, 105], [56, 189, 248]], primitives: ['storm_clouds', 'rain_streaks', 'wet_reflection'] },
    { name: 'milky way', keywords: ['milky way', 'starry night', 'night sky', 'constellation', 'stardust'], scene: 'milky_way', palette: [[2, 4, 10], [99, 102, 241], [192, 132, 252]], primitives: ['stars', 'nebula', 'pine_silhouettes'] },
    { name: 'meteor shower', keywords: ['meteor', 'meteor shower', 'shooting star', 'comet', 'asteroid'], scene: 'meteor_shower', palette: [[2, 4, 10], [56, 189, 248], [254, 240, 138]], primitives: ['stars', 'nebula', 'meteor_streaks'] },
    { name: 'clouds', keywords: ['clouds', 'cloudy', 'overcast', 'sky', 'heaven', 'cumulus'], scene: 'clouds', palette: [[14, 165, 233], [148, 163, 184], [241, 245, 249]], primitives: ['sky_gradient', 'sun', 'storm_clouds'] },

    // Architecture & Landmarks
    { name: 'castle', keywords: ['castle', 'fortress', 'palace', 'medieval', 'kingdom', 'citadel'], scene: 'castle', palette: [[15, 23, 42], [99, 102, 241], [245, 158, 11]], primitives: ['stars', 'crescent_moon', 'mountains', 'castle_silhouette'] },
    { name: 'temple', keywords: ['temple', 'shrine', 'pagoda', 'monastery', 'sanctuary'], scene: 'temple', palette: [[15, 23, 42], [220, 38, 38], [245, 158, 11]], primitives: ['sky_gradient', 'sun', 'pine_silhouettes', 'castle_silhouette'] },
    { name: 'pyramid', keywords: ['pyramid', 'pyramids', 'egypt', 'sphinx', 'giza', 'pharaoh'], scene: 'pyramid', palette: [[14, 165, 233], [217, 119, 6], [250, 204, 21]], primitives: ['sky_gradient', 'sun', 'desert_dunes', 'pyramid_monument'] },
    { name: 'lighthouse', keywords: ['lighthouse', 'beacon', 'shoreline', 'harbor', 'cliff light'], scene: 'lighthouse', palette: [[6, 10, 24], [56, 189, 248], [254, 240, 138]], primitives: ['stars', 'waves', 'lighthouse_beam'] },
    { name: 'tower', keywords: ['tower', 'eiffel', 'eiffel tower', 'skyscraper', 'spire', 'monument', 'paris'], scene: 'tower', palette: [[15, 23, 42], [249, 115, 22], [250, 204, 21]], primitives: ['sky_gradient', 'buildings', 'tower_spire', 'wet_reflection'] },
    { name: 'cabin', keywords: ['cabin', 'log cabin', 'chalet', 'hut', 'winter cabin', 'woodland cabin'], scene: 'cabin', palette: [[15, 23, 42], [186, 230, 253], [249, 115, 22]], primitives: ['sky_gradient', 'pine_silhouettes', 'house_body', 'snowfall'] },
    { name: 'futuristic city', keywords: ['futuristic city', 'sci-fi city', 'metropolis', 'cyber city', 'neon city', 'scifi'], scene: 'futuristic_city', palette: [[2, 4, 10], [34, 211, 238], [217, 70, 239]], primitives: ['stars', 'buildings', 'windows', 'wet_reflection', 'hologram_grid'] },

    // Vehicles & Tech
    { name: 'airplane', keywords: ['airplane', 'plane', 'jet', 'aircraft', 'flight', 'aviation', 'airliner'], scene: 'airplane', palette: [[14, 165, 233], [241, 245, 249], [249, 115, 22]], primitives: ['sky_gradient', 'sun', 'airplane_silhouette'] },
    { name: 'train', keywords: ['train', 'locomotive', 'railway', 'railroad', 'subway', 'express'], scene: 'train', palette: [[15, 23, 42], [249, 115, 22], [56, 189, 248]], primitives: ['sky_gradient', 'mountains', 'ground', 'train_silhouette'] },
    { name: 'sailboat', keywords: ['sailboat', 'ship', 'boat', 'yacht', 'sailing', 'pirate ship', 'vessel'], scene: 'sailboat', palette: [[14, 165, 233], [241, 245, 249], [250, 204, 21]], primitives: ['sky_gradient', 'sun', 'waves', 'sailboat'] },
    { name: 'bicycle', keywords: ['bicycle', 'bike', 'cycling', 'cycle'], scene: 'bicycle', palette: [[56, 189, 248], [34, 197, 94], [249, 115, 22]], primitives: ['sky_gradient', 'ground', 'bicycle_frame'] },
    { name: 'motorcycle', keywords: ['motorcycle', 'motorbike', 'chopper', 'superbike', 'scooter'], scene: 'motorcycle', palette: [[15, 23, 42], [239, 68, 68], [250, 204, 21]], primitives: ['sky_gradient', 'ground', 'bicycle_frame', 'car_body'] },
    { name: 'hologram', keywords: ['hologram', 'cyber', 'matrix', 'futuristic', 'hud', 'digital', 'virtual'], scene: 'hologram', palette: [[2, 4, 10], [34, 211, 238], [168, 85, 247]], primitives: ['stars', 'neural_mesh', 'hologram_grid'] },
    { name: 'microchip', keywords: ['microchip', 'chip', 'cpu', 'processor', 'motherboard', 'silicon', 'hardware'], scene: 'microchip', palette: [[10, 15, 28], [16, 185, 129], [34, 211, 238]], primitives: ['circuit_diagram', 'hologram_grid'] },

    // Animals & Creatures
    { name: 'eagle', keywords: ['eagle', 'bird', 'birds', 'hawk', 'falcon', 'flock', 'seagull', 'crow', 'raven'], scene: 'eagle', palette: [[14, 165, 233], [249, 115, 22], [15, 23, 42]], primitives: ['sky_gradient', 'sun', 'mountains', 'bird_flock'] },
    { name: 'wolf', keywords: ['wolf', 'wolves', 'howling', 'alpha', 'pack'], scene: 'wolf', palette: [[6, 10, 24], [99, 102, 241], [241, 245, 249]], primitives: ['stars', 'crescent_moon', 'pine_silhouettes', 'wolf_silhouette'] },
    { name: 'lion', keywords: ['lion', 'tiger', 'panther', 'leopard', 'cheetah', 'big cat', 'savanna'], scene: 'lion', palette: [[249, 115, 22], [245, 158, 11], [146, 64, 14]], primitives: ['sky_gradient', 'sun', 'desert_dunes', 'cat_face'] },
    { name: 'whale', keywords: ['whale', 'humpback', 'orca', 'leviathan'], scene: 'whale', palette: [[6, 10, 24], [14, 116, 144], [56, 189, 248]], primitives: ['stars', 'waves', 'whale_silhouette'] },
    { name: 'dolphin', keywords: ['dolphin', 'dolphins', 'porpoise'], scene: 'dolphin', palette: [[14, 165, 233], [56, 189, 248], [250, 204, 21]], primitives: ['sky_gradient', 'sun', 'waves', 'whale_silhouette'] },
    { name: 'dragon', keywords: ['dragon', 'wyvern', 'fire dragon', 'mythical', 'fantasy'], scene: 'dragon', palette: [[10, 15, 28], [220, 38, 38], [250, 204, 21]], primitives: ['stars', 'volcano_cone', 'dragon_silhouette'] },
    { name: 'dinosaur', keywords: ['dinosaur', 'dino', 'trex', 't-rex', 'jurassic', 'raptor'], scene: 'dinosaur', palette: [[14, 165, 233], [22, 163, 74], [249, 115, 22]], primitives: ['sky_gradient', 'volcano_cone', 'pine_silhouettes', 'dragon_silhouette'] },
    { name: 'fish', keywords: ['fish', 'koi', 'goldfish', 'shark', 'aquarium', 'marine'], scene: 'fish', palette: [[6, 78, 59], [14, 165, 233], [249, 115, 22]], primitives: ['waves', 'fish_school'] },
    { name: 'owl', keywords: ['owl', 'night owl', 'barn owl'], scene: 'owl', palette: [[6, 10, 24], [146, 64, 14], [250, 204, 21]], primitives: ['stars', 'crescent_moon', 'pine_silhouettes', 'cat_face'] },

    // Everyday & Creative
    { name: 'coffee', keywords: ['coffee', 'coffee cup', 'espresso', 'latte', 'tea', 'mug', 'cafe'], scene: 'coffee', palette: [[24, 16, 12], [146, 64, 14], [245, 158, 11]], primitives: ['coffee_cup', 'abstract_orbs'] },
    { name: 'books', keywords: ['book', 'books', 'library', 'reading', 'novel', 'study', 'bookshelf'], scene: 'books', palette: [[15, 23, 42], [217, 119, 6], [245, 158, 11]], primitives: ['books_stack', 'lanterns'] },
    { name: 'guitar', keywords: ['guitar', 'violin', 'cello', 'music', 'musical instrument', 'acoustic', 'piano'], scene: 'guitar', palette: [[15, 23, 42], [217, 119, 6], [250, 204, 21]], primitives: ['musical_instrument', 'abstract_orbs'] },
    { name: 'camera', keywords: ['camera', 'photography', 'lens', 'dslr', 'snapshot'], scene: 'camera', palette: [[15, 23, 42], [56, 189, 248], [241, 245, 249]], primitives: ['camera_body', 'abstract_orbs'] },
    { name: 'trophy', keywords: ['trophy', 'award', 'champion', 'medal', 'cup', 'victory'], scene: 'trophy', palette: [[10, 15, 28], [245, 158, 11], [254, 240, 138]], primitives: ['stars', 'trophy_cup'] },
    { name: 'crown', keywords: ['crown', 'king', 'queen', 'royal', 'tiara', 'throne'], scene: 'crown', palette: [[15, 23, 42], [245, 158, 11], [220, 38, 38]], primitives: ['stars', 'crown_shape'] },
    { name: 'lantern', keywords: ['lantern', 'lanterns', 'paper lantern', 'festival', 'diwali', 'lights'], scene: 'lantern', palette: [[6, 10, 24], [249, 115, 22], [250, 204, 21]], primitives: ['stars', 'lake_reflection', 'lanterns'] },
    { name: 'campfire', keywords: ['campfire', 'bonfire', 'fire', 'flame', 'camping', 'tent'], scene: 'campfire', palette: [[6, 10, 24], [249, 115, 22], [250, 204, 21]], primitives: ['stars', 'pine_silhouettes', 'campfire_glow'] },
    { name: 'sword', keywords: ['sword', 'blade', 'katana', 'knight', 'excalibur', 'weapon'], scene: 'sword', palette: [[10, 15, 28], [203, 213, 225], [34, 211, 238]], primitives: ['stars', 'sword_blade', 'crystal_shards'] },
    { name: 'crystal', keywords: ['crystal', 'gem', 'diamond', 'jewel', 'sapphire', 'ruby', 'mineral'], scene: 'crystal', palette: [[6, 10, 24], [34, 211, 238], [192, 132, 252]], primitives: ['stars', 'crystal_shards'] },
  ];

  function seededRng(seedStr) {
    let h = 2166136261;
    const s = String(seedStr || 'nan_ai');
    for (let i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return function () {
      h += 0x6d2b79f5;
      let t = Math.imul(h ^ (h >>> 15), 1 | h);
      t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function rgbStr(rgb, alpha = 1) {
    const [r, g, b] = rgb.map((v) => Math.max(0, Math.min(255, Math.round(v))));
    return alpha < 1 ? `rgba(${r},${g},${b},${alpha})` : `rgb(${r},${g},${b})`;
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function lerpColor(cA, cB, t) {
    const u = Math.max(0, Math.min(1, t));
    return [
      lerp(cA[0], cB[0], u),
      lerp(cA[1], cB[1], u),
      lerp(cA[2], cB[2], u),
    ];
  }

  function hash2D(ix, iy, seed = 1337) {
    let n = Math.imul(ix, 374761393) + Math.imul(iy, 668265263) + Math.imul(seed, 1442695041);
    n = (n ^ (n >>> 13)) | 0;
    n = Math.imul(n, 1274126177);
    return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
  }

  function valueNoise2D(x, y, seed = 1337) {
    const ix = Math.floor(x);
    const iy = Math.floor(y);
    const fx = x - ix;
    const fy = y - iy;
    const ux = fx * fx * (3 - 2 * fx);
    const uy = fy * fy * (3 - 2 * fy);
    const a = hash2D(ix, iy, seed);
    const b = hash2D(ix + 1, iy, seed);
    const c = hash2D(ix, iy + 1, seed);
    const d = hash2D(ix + 1, iy + 1, seed);
    return lerp(lerp(a, b, ux), lerp(c, d, ux), uy);
  }

  function fbm2D(x, y, seed = 1337, octaves = 4) {
    let value = 0;
    let amp = 0.5;
    let freq = 1;
    let norm = 0;
    for (let i = 0; i < octaves; i++) {
      value += amp * valueNoise2D(x * freq, y * freq, seed + i * 97);
      norm += amp;
      amp *= 0.5;
      freq *= 2.02;
    }
    return norm > 0 ? value / norm : 0;
  }

  function hashStringSeed(str) {
    let h = 2166136261;
    const s = String(str || 'nan_ai');
    for (let i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h | 0;
  }

  class LocalImageGenerator {
    constructor(options = {}) {
      this.concepts = DEFAULT_CONCEPTS.map((c) => ({ ...c }));
      this.tokenWeights = new Map(); // token -> { r, g, b, count, scene }
      this.tokenToConcepts = new Map(); // O(1) inverted index: single token -> Array<{ idx, weight }>
      this.phraseIndex = new Map(); // O(1) first-token index: firstWord -> Array<{ idx, phrase, weight }>
      this.trainEpochs = 0;
      this._load();
      this._buildKeywordIndex();
      this.train(options.epochs || 12);
    }

    _buildKeywordIndex() {
      this.tokenToConcepts.clear();
      this.phraseIndex.clear();
      for (let idx = 0; idx < this.concepts.length; idx++) {
        const c = this.concepts[idx];
        for (const rawKw of c.keywords) {
          const kw = String(rawKw || '').toLowerCase().trim();
          if (!kw) continue;
          if (kw.includes(' ')) {
            const parts = kw.split(/\s+/);
            const first = parts[0];
            if (!this.phraseIndex.has(first)) this.phraseIndex.set(first, []);
            this.phraseIndex.get(first).push({ idx, phrase: kw, weight: 6 });
          } else {
            const weight = kw.length >= 10 ? 5 : 3;
            if (!this.tokenToConcepts.has(kw)) this.tokenToConcepts.set(kw, []);
            this.tokenToConcepts.get(kw).push({ idx, weight });
          }
        }
      }
    }

    _load() {
      try {
        if (typeof localStorage !== 'undefined') {
          const raw = localStorage.getItem(STORAGE_KEY);
          if (raw) {
            const parsed = JSON.parse(raw);
            if (Array.isArray(parsed.customConcepts)) {
              for (const c of parsed.customConcepts) {
                if (c && c.name && !this.concepts.some((x) => x.name === c.name)) {
                  this.concepts.push(c);
                }
              }
            }
          }
        }
      } catch (_) {
        // Ignore storage issues
      }
    }

    _save() {
      try {
        if (typeof localStorage !== 'undefined') {
          const customConcepts = this.concepts.filter(
            (c) => !DEFAULT_CONCEPTS.some((d) => d.name === c.name)
          );
          localStorage.setItem(STORAGE_KEY, JSON.stringify({ customConcepts, trainEpochs: this.trainEpochs }));
        }
      } catch (_) {
        // Ignore storage issues
      }
    }

    teachConcept(name, description = '', extraPalette = null) {
      const cleanName = String(name || '').trim().toLowerCase();
      if (!cleanName) return null;
      const desc = String(description || cleanName).toLowerCase();
      const words = desc.split(/[^a-z0-9]+/).filter((w) => w.length >= 2);

      // Infer palette from description words or extraPalette
      const palette = Array.isArray(extraPalette) && extraPalette.length >= 2
        ? extraPalette
        : this._inferPaletteFromTokens(words);

      // Infer primitives from description
      const primitives = [];
      for (const c of this.concepts) {
        if (c.keywords.some((kw) => desc.includes(kw))) {
          for (const p of c.primitives) {
            if (!primitives.includes(p)) primitives.push(p);
          }
        }
      }
      if (primitives.length === 0) primitives.push('sky_gradient', 'abstract_orbs', 'stars');

      const entry = {
        name: cleanName,
        keywords: Array.from(new Set([cleanName, ...words.slice(0, 8)])),
        scene: cleanName,
        palette,
        primitives: primitives.slice(0, 5),
        custom: true,
      };

      const idx = this.concepts.findIndex((c) => c.name === cleanName);
      if (idx >= 0) this.concepts[idx] = entry;
      else this.concepts.push(entry);

      this._buildKeywordIndex();
      this.train(3);
      this._save();
      return entry;
    }

    _inferPaletteFromTokens(tokens) {
      const found = [];
      for (const t of tokens) {
        if (COLOR_MAP[t]) found.push(COLOR_MAP[t]);
      }
      if (found.length === 0) return [[15, 23, 42], [34, 211, 238], [168, 85, 247]];
      if (found.length === 1) return [[15, 23, 42], found[0], [241, 245, 249]];
      return found.slice(0, 3);
    }

    train(epochs = 4) {
      for (let ep = 0; ep < epochs; ep++) {
        for (const concept of this.concepts) {
          const avgCol = concept.palette[1] || concept.palette[0] || [56, 189, 248];
          for (const kw of concept.keywords) {
            for (const tok of kw.toLowerCase().split(/\s+/)) {
              if (!tok) continue;
              const prev = this.tokenWeights.get(tok) || { r: avgCol[0], g: avgCol[1], b: avgCol[2], count: 0, scene: concept.name };
              const lr = 0.25;
              prev.r = prev.r * (1 - lr) + avgCol[0] * lr;
              prev.g = prev.g * (1 - lr) + avgCol[1] * lr;
              prev.b = prev.b * (1 - lr) + avgCol[2] * lr;
              prev.count++;
              prev.scene = concept.name;
              this.tokenWeights.set(tok, prev);
            }
          }
        }
        this.trainEpochs++;
      }
      return { concepts: this.concepts.length, tokensLearned: this.tokenWeights.size, epochs: this.trainEpochs };
    }

    _isSpaceScene(prims) {
      return prims.has('stars') || prims.has('nebula') || prims.has('orbits') ||
        prims.has('planet') || prims.has('solar_eclipse') || prims.has('aurora_ribbons') ||
        prims.has('crescent_moon') || prims.has('rocket_body') || prims.has('space_satellite');
    }

    _isDiagramScene(prims) {
      return prims.has('demand_supply_curves') || prims.has('parabola_curve') ||
        prims.has('bar_chart_bars') || prims.has('circuit_diagram') ||
        prims.has('sine_wave') || prims.has('nucleus') || prims.has('double_helix') ||
        prims.has('neural_mesh') || prims.has('cell_membrane') || prims.has('magnet_field') ||
        prims.has('pendulum_rig') || prims.has('glass_prism');
    }

    _composeFallbackScene(lower, tokens) {
      const prims = [];
      let sceneName = 'atmospheric_scene';
      let palette = this._inferPaletteFromTokens(tokens);

      const isNight = /\b(night|midnight|dark|evening|lunar|cosmos|cosmic|starry|shadow)\b/.test(lower);
      const isWarm = /\b(warm|sunset|golden|fire|flame|lava|amber|autumn|cozy|candle)\b/.test(lower);
      const isWater = /\b(water|river|lake|pond|sea|ocean|stream|wet|rain|aqua|lagoon)\b/.test(lower);
      const isNature = /\b(nature|wild|green|earth|hill|valley|meadow|garden|park|leaf|leaves|moss)\b/.test(lower);
      const isTech = /\b(cyber|tech|digital|neon|matrix|hud|ai|quantum|future|futuristic|sci|laser|grid)\b/.test(lower);
      const isCold = /\b(cold|ice|icy|snow|winter|frost|arctic|frozen|glacier|crystal)\b/.test(lower);

      if (isNight || isTech) {
        prims.push('stars');
      } else {
        prims.push('sky_gradient');
      }

      if (isTech) {
        prims.push('neural_mesh', 'hologram_grid');
        sceneName = 'cyber_abstract';
        if (palette[0][0] === 15 && palette[1][0] === 34) palette = [[6, 10, 24], [34, 211, 238], [168, 85, 247]];
      } else if (isCold) {
        prims.push('mountains', 'snow_caps', 'snowfall', 'crystal_shards');
        sceneName = 'winter_crystal';
        if (palette[1][0] === 34 && palette[2][0] === 168) palette = [[14, 116, 144], [186, 230, 253], [241, 245, 249]];
      } else if (isWarm && isNature) {
        prims.push('sun', 'pine_silhouettes', 'campfire_glow');
        sceneName = 'warm_wilderness';
      } else if (isWater) {
        prims.push(isNight ? 'crescent_moon' : 'sun', 'lake_reflection');
        sceneName = 'serene_waterscape';
      } else if (isNature) {
        prims.push('sun', 'mountains', 'pine_silhouettes', 'ground');
        sceneName = 'scenic_landscape';
      } else if (isWarm) {
        prims.push('sun', 'desert_dunes', 'lanterns');
        sceneName = 'golden_horizon';
      } else {
        // Deterministic rich atmospheric fallback for any arbitrary prompt
        const h = Math.abs(hashStringSeed(lower));
        const presets = [
          { name: 'cosmic_vista', prims: ['stars', 'nebula', 'planet', 'abstract_orbs'], pal: [[2, 4, 10], [99, 102, 241], [34, 211, 238]] },
          { name: 'mountain_dawn', prims: ['sky_gradient', 'sun', 'mountains', 'lake_reflection'], pal: [[15, 23, 42], [249, 115, 22], [250, 204, 21]] },
          { name: 'emerald_valley', prims: ['sky_gradient', 'sun', 'pine_silhouettes', 'ground'], pal: [[14, 165, 233], [22, 163, 74], [250, 204, 21]] },
          { name: 'lantern_night', prims: ['stars', 'crescent_moon', 'lake_reflection', 'lanterns'], pal: [[6, 10, 24], [249, 115, 22], [250, 204, 21]] },
          { name: 'crystal_cavern', prims: ['stars', 'canyon_layers', 'crystal_shards'], pal: [[10, 15, 28], [34, 211, 238], [192, 132, 252]] },
        ];
        const chosen = presets[h % presets.length];
        sceneName = chosen.name;
        for (const p of chosen.prims) {
          if (!prims.includes(p)) prims.push(p);
        }
        if (tokens.every((t) => !COLOR_MAP[t])) palette = chosen.pal;
      }

      return { sceneName, primitives: prims, palette };
    }

    planPrompt(prompt) {
      const lower = String(prompt || '').toLowerCase();
      const tokens = lower.split(/[^a-z0-9]+/).filter(Boolean);

      // O(1) inverted-index scoring across all concepts
      const scoreMap = new Map();
      const addScore = (idx, weight) => {
        scoreMap.set(idx, (scoreMap.get(idx) || 0) + weight);
      };

      const seenTokens = new Set();
      for (const tok of tokens) {
        if (seenTokens.has(tok)) continue;
        seenTokens.add(tok);

        const direct = this.tokenToConcepts.get(tok);
        if (direct) {
          for (const hit of direct) addScore(hit.idx, hit.weight);
        } else if (tok.length > 3) {
          // Simple plural/suffix normalization in O(1)
          const stem1 = tok.endsWith('s') ? tok.slice(0, -1) : null;
          const stem2 = tok.endsWith('es') ? tok.slice(0, -2) : null;
          const stemHits = (stem1 && this.tokenToConcepts.get(stem1)) || (stem2 && this.tokenToConcepts.get(stem2));
          if (stemHits) {
            for (const hit of stemHits) addScore(hit.idx, hit.weight);
          }
        }

        const phrases = this.phraseIndex.get(tok);
        if (phrases) {
          for (const p of phrases) {
            if (lower.includes(p.phrase)) addScore(p.idx, p.weight);
          }
        }
      }

      const matches = [];
      for (const [idx, score] of scoreMap.entries()) {
        matches.push({ concept: this.concepts[idx], score });
      }
      matches.sort((a, b) => b.score - a.score);
      const best = matches.length > 0 ? matches[0].concept : null;

      // Override or blend palette with explicit color words in prompt
      const explicitColors = [];
      for (const t of tokens) {
        if (COLOR_MAP[t]) explicitColors.push(COLOR_MAP[t]);
      }

      const fallback = best ? null : this._composeFallbackScene(lower, tokens);
      const basePalette = best ? best.palette : fallback.palette;
      const palette = explicitColors.length >= 3
        ? explicitColors.slice(0, 3)
        : explicitColors.length === 2
          ? [explicitColors[0], explicitColors[1], basePalette[2] || [241, 245, 249]]
          : explicitColors.length === 1
            ? [basePalette[0], explicitColors[0], basePalette[2] || [241, 245, 249]]
            : basePalette;

      // Merge primitives across top 3 matching concepts in clean back-to-front order
      const merged = [];
      for (const m of matches.slice(0, 3)) {
        for (const p of m.concept.primitives) {
          if (!merged.includes(p)) merged.push(p);
        }
      }
      if (/\bnight\b/i.test(lower) && !merged.includes('stars')) {
        merged.unshift('stars');
      }
      const primitives = merged.length > 0 ? merged : fallback.primitives;
      const isPixel = /\bpixel\b/i.test(lower);
      const isSketch = /\bsketch|wireframe|outline|blueprint\b/i.test(lower);
      const isWatercolor = /\bwatercolor|painted|painting\b/i.test(lower);
      const style = isPixel ? 'pixel' : isSketch ? 'sketch' : isWatercolor ? 'watercolor' : 'painterly';
      const is4K = /\b(4k|uhd|ultra\s*hd)\b/i.test(lower);
      const isPhotorealistic = is4K || /\b(photorealistic|realistic|real\s*photo|cinematic|studio|hdr)\b/i.test(lower);

      return {
        prompt: String(prompt || '').trim(),
        matchedConcept: best ? best.name : fallback.sceneName,
        matchedConcepts: matches.length > 0 ? matches.slice(0, 3).map((m) => m.concept.name) : [fallback.sceneName],
        palette,
        primitives,
        style,
        quality: is4K ? '4k' : 'hd',
        targetWidth: is4K ? 3840 : 1280,
        targetHeight: is4K ? 2160 : 720,
        photorealistic: isPhotorealistic,
      };
    }

    generate(prompt, options = {}) {
      const plan = this.planPrompt(prompt);
      const is4K = options.quality === '4k' || plan.quality === '4k';
      const rng = seededRng(plan.prompt || plan.matchedConcept);

      // Browser Canvas rendering (full 3840x2160 for 4K, 1280x720 for HD)
      if (typeof document !== 'undefined') {
        const width = options.width || (is4K ? 3840 : 1280);
        const height = options.height || (is4K ? 2160 : 720);
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          this._renderCanvas(ctx, width, height, plan, rng);
          this._applyStylePostProcess(canvas, ctx, width, height, plan.style, plan);
          return {
            ...plan,
            width,
            height,
            dataUrl: canvas.toDataURL('image/png'),
          };
        }
      }

      // Node RGBA buffer fallback (1920x1080 for 4K, 1280x720 for HD so Node tests stay fast)
      const width = options.width || (is4K ? 1920 : 1280);
      const height = options.height || (is4K ? 1080 : 720);
      const rgba = this._renderBuffer(width, height, plan, rng);
      return {
        ...plan,
        width,
        height,
        rgba,
        dataUrl: null,
      };
    }

    _renderBuffer(w, h, plan, rng) {
      const buf = new Uint8ClampedArray(w * h * 4);
      const [bg, mid, accent = mid || [241, 245, 249]] = plan.palette;
      const prims = new Set(plan.primitives);
      const seed = hashStringSeed(plan.prompt || plan.matchedConcept);
      const isSpace = this._isSpaceScene(prims);
      const isDiagram = this._isDiagramScene(prims);
      const hasWater = prims.has('water_reflection') || prims.has('waves') || prims.has('wet_reflection') || prims.has('lake_reflection');
      const hasMountains = prims.has('mountains');
      const hasSunset = prims.has('sun') && !prims.has('orbits');

      // Coarse FBM lookup grid scaled to target resolution for fast photorealistic atmosphere in Node
      const gw = Math.min(160, Math.max(16, Math.ceil(w / 2)));
      const gh = Math.min(90, Math.max(9, Math.ceil(h / 2)));
      const noiseGrid = new Float32Array(gw * gh);
      for (let gy = 0; gy < gh; gy++) {
        for (let gx = 0; gx < gw; gx++) {
          noiseGrid[gy * gw + gx] = fbm2D(gx * 0.06, gy * 0.06, seed, 4);
        }
      }
      const sampleNoise = (nx, ny) => {
        const fx = Math.max(0, Math.min(gw - 1.001, nx * (gw - 1)));
        const fy = Math.max(0, Math.min(gh - 1.001, ny * (gh - 1)));
        const ix = fx | 0;
        const iy = fy | 0;
        const tx = fx - ix;
        const ty = fy - iy;
        const n00 = noiseGrid[iy * gw + ix];
        const n10 = noiseGrid[iy * gw + ix + 1];
        const n01 = noiseGrid[(iy + 1) * gw + ix];
        const n11 = noiseGrid[(iy + 1) * gw + ix + 1];
        return (n00 * (1 - tx) + n10 * tx) * (1 - ty) + (n01 * (1 - tx) + n11 * tx) * ty;
      };

      const cosmicTop = [2, 4, 10];
      const cosmicMid = [6, 12, 31];
      const cosmicBot = [11, 19, 43];
      const waterY = Math.floor(h * 0.68);
      const sunX = prims.has('orbits') ? w * 0.5 : w * 0.52;
      const sunY = prims.has('orbits') ? h * 0.5 : h * 0.42;

      for (let y = 0; y < h; y++) {
        const ny = y / Math.max(1, h - 1);
        for (let x = 0; x < w; x++) {
          const nx = x / Math.max(1, w - 1);
          const n = sampleNoise(nx, ny);
          let r, g, b;

          if (isSpace && !isDiagram) {
            // Deep cosmic night sky: NEVER yellow/muddy bottom wash
            const base = ny < 0.55
              ? lerpColor(cosmicTop, cosmicMid, ny / 0.55)
              : lerpColor(cosmicMid, cosmicBot, (ny - 0.55) / 0.45);
            r = base[0];
            g = base[1];
            b = base[2];

            // Milky Way diagonal dust band + subtle nebula
            const band = Math.exp(-Math.pow((ny - (0.78 - nx * 0.55)) * 4.2, 2));
            const neb = Math.max(0, n - 0.42) * 1.4;
            r += band * 18 + neb * (prims.has('aurora_ribbons') ? 10 : 32);
            g += band * 24 + neb * (prims.has('aurora_ribbons') ? 95 : 22);
            b += band * 44 + neb * (prims.has('aurora_ribbons') ? 70 : 62);
          } else if (isDiagram) {
            r = bg[0] * (1 - ny * 0.25);
            g = bg[1] * (1 - ny * 0.25);
            b = bg[2] * (1 - ny * 0.25);
          } else if (hasWater && y >= waterY) {
            // Shimmering specular water reflection
            const wy = (y - waterY) / Math.max(1, h - waterY);
            const ripple = Math.sin(nx * 90 + n * 12) * 0.5 + 0.5;
            const sunCol = Math.exp(-Math.pow((nx - sunX / w) * (5.5 - wy * 2.5), 2));
            r = 8 + wy * 10 + sunCol * (hasSunset ? 185 : 90) * (0.45 + ripple * 0.55);
            g = 24 + wy * 18 + sunCol * (hasSunset ? 120 : 140) * (0.45 + ripple * 0.55);
            b = 48 + wy * 24 + sunCol * (hasSunset ? 60 : 180) * (0.45 + ripple * 0.55);
          } else {
            // Atmospheric sky gradient + FBM clouds
            const skyCol = ny < 0.65
              ? lerpColor(bg, mid, ny / 0.65)
              : lerpColor(mid, accent, (ny - 0.65) / 0.35 * 0.75);
            const cloud = Math.max(0, n - 0.52) * 1.6;
            r = skyCol[0] + cloud * (hasSunset ? 65 : 42);
            g = skyCol[1] + cloud * (hasSunset ? 38 : 44);
            b = skyCol[2] + cloud * (hasSunset ? 25 : 52);
          }

          const idx = (y * w + x) * 4;
          buf[idx] = Math.min(255, Math.max(0, Math.round(r)));
          buf[idx + 1] = Math.min(255, Math.max(0, Math.round(g)));
          buf[idx + 2] = Math.min(255, Math.max(0, Math.round(b)));
          buf[idx + 3] = 255;
        }
      }

      // Stars in space/night scenes
      if (prims.has('stars') && !isDiagram) {
        const starCount = 360;
        for (let i = 0; i < starCount; i++) {
          const sx = Math.floor(rng() * w);
          const sy = Math.floor(rng() * h);
          const rad = rng() > 0.92 ? 2 : 1;
          const bright = 160 + Math.floor(rng() * 95);
          for (let dy = -rad; dy <= rad; dy++) {
            for (let dx = -rad; dx <= rad; dx++) {
              const px = sx + dx;
              const py = sy + dy;
              if (px < 0 || px >= w || py < 0 || py >= h) continue;
              if (Math.abs(dx) + Math.abs(dy) <= rad) {
                const idx = (py * w + px) * 4;
                buf[idx] = Math.min(255, buf[idx] + bright);
                buf[idx + 1] = Math.min(255, buf[idx + 1] + bright);
                buf[idx + 2] = Math.min(255, buf[idx + 2] + Math.min(255, bright + 15));
              }
            }
          }
        }
      }

      // Fiery Sun with radial corona
      if (prims.has('sun')) {
        const sr = prims.has('orbits') ? Math.round(Math.min(w, h) * 0.068) : Math.round(Math.min(w, h) * 0.08);
        const glowR = sr * 3;
        const cx = Math.round(sunX);
        const cy = Math.round(sunY);
        for (let dy = -glowR; dy <= glowR; dy++) {
          for (let dx = -glowR; dx <= glowR; dx++) {
            const px = cx + dx;
            const py = cy + dy;
            if (px < 0 || px >= w || py < 0 || py >= h) continue;
            if (hasWater && py >= waterY) continue;
            const d = Math.hypot(dx, dy);
            if (d <= sr) {
              const t = d / sr;
              const col = t < 0.45
                ? lerpColor([255, 255, 255], [254, 240, 138], t / 0.45)
                : lerpColor([254, 240, 138], [245, 158, 11], (t - 0.45) / 0.55);
              const idx = (py * w + px) * 4;
              buf[idx] = Math.round(col[0]);
              buf[idx + 1] = Math.round(col[1]);
              buf[idx + 2] = Math.round(col[2]);
            } else if (d <= glowR) {
              const falloff = Math.pow(1 - (d - sr) / (glowR - sr), 2.2) * 0.75;
              const idx = (py * w + px) * 4;
              buf[idx] = Math.min(255, Math.round(buf[idx] + 245 * falloff));
              buf[idx + 1] = Math.min(255, Math.round(buf[idx + 1] + 150 * falloff));
              buf[idx + 2] = Math.min(255, Math.round(buf[idx + 2] + 35 * falloff));
            }
          }
        }
      }

      // 3D Shaded Planets in solar system
      if (prims.has('orbits') && prims.has('planets')) {
        const cx = w * 0.5;
        const cy = h * 0.5;
        const planetSpecs = [
          { r: 0.14, rad: 0.014, col: [168, 162, 158] },
          { r: 0.21, rad: 0.020, col: [234, 179, 8] },
          { r: 0.28, rad: 0.023, col: [56, 189, 248] },
          { r: 0.35, rad: 0.018, col: [239, 68, 68] },
          { r: 0.44, rad: 0.042, col: [217, 119, 6] },
          { r: 0.54, rad: 0.036, col: [250, 204, 21] },
        ];
        const minDim = Math.min(w, h);
        planetSpecs.forEach((p, idx) => {
          const ang = idx * 1.15 + rng() * 1.5;
          const px = Math.round(cx + Math.cos(ang) * minDim * p.r * 1.45);
          const py = Math.round(cy + Math.sin(ang) * minDim * p.r * 0.72);
          const pr = Math.max(4, Math.round(minDim * p.rad));
          const lx = (sunX - px);
          const ly = (sunY - py);
          const lLen = Math.hypot(lx, ly) || 1;
          const nxL = lx / lLen;
          const nyL = ly / lLen;
          for (let dy = -pr; dy <= pr; dy++) {
            for (let dx = -pr; dx <= pr; dx++) {
              const x = px + dx;
              const y = py + dy;
              if (x < 0 || x >= w || y < 0 || y >= h) continue;
              const dist2 = dx * dx + dy * dy;
              if (dist2 <= pr * pr) {
                const nz = Math.sqrt(Math.max(0, 1 - dist2 / (pr * pr)));
                const diff = Math.max(0.06, (dx / pr) * nxL + (dy / pr) * nyL + nz * 0.35);
                const i = (y * w + x) * 4;
                buf[i] = Math.min(255, Math.round(p.col[0] * diff));
                buf[i + 1] = Math.min(255, Math.round(p.col[1] * diff));
                buf[i + 2] = Math.min(255, Math.round(p.col[2] * diff));
              }
            }
          }
        });
      }

      // FBM Mountain silhouettes
      if (hasMountains && !isDiagram) {
        for (let layer = 0; layer < 2; layer++) {
          const baseY = h * (0.58 + layer * 0.1);
          const amp = h * (0.18 - layer * 0.04);
          const col = isSpace ? [10 + layer * 6, 16 + layer * 6, 30 + layer * 8] : [28 + layer * 10, 38 + layer * 8, 56 + layer * 6];
          for (let x = 0; x < w; x++) {
            const ridge = sampleNoise(x / w * 1.5, 0.25 + layer * 0.35);
            const peakY = Math.floor(baseY - ridge * amp);
            const endY = hasWater ? Math.min(h, waterY) : h;
            for (let y = Math.max(0, peakY); y < endY; y++) {
              const i = (y * w + x) * 4;
              buf[i] = col[0];
              buf[i + 1] = col[1];
              buf[i + 2] = col[2];
            }
          }
        }
      }

      // Desert Dunes / Canyon Layers
      if ((prims.has('desert_dunes') || prims.has('canyon_layers')) && !isDiagram) {
        const isCanyon = prims.has('canyon_layers');
        for (let layer = 0; layer < 3; layer++) {
          const baseY = h * (0.55 + layer * 0.12);
          const amp = h * (isCanyon ? 0.14 : 0.08);
          const col = isCanyon
            ? [154 - layer * 24, 52 - layer * 10, 18 + layer * 6]
            : [217 - layer * 28, 139 - layer * 22, 54 - layer * 10];
          for (let x = 0; x < w; x++) {
            const nx = x / Math.max(1, w - 1);
            const wave = Math.sin(nx * (4 + layer * 1.5) + layer * 1.3) * 0.5 + 0.5;
            const ridge = isCanyon ? sampleNoise(nx * 2, 0.3 + layer * 0.2) : wave;
            const peakY = Math.floor(baseY - ridge * amp);
            for (let y = Math.max(0, peakY); y < h; y++) {
              const i = (y * w + x) * 4;
              buf[i] = col[0];
              buf[i + 1] = col[1];
              buf[i + 2] = col[2];
            }
          }
        }
      }

      // Pyramid Monument
      if (prims.has('pyramid_monument')) {
        const px = Math.floor(w * 0.52);
        const pyTop = Math.floor(h * 0.38);
        const pyBot = Math.floor(h * 0.74);
        const halfW = Math.floor(w * 0.22);
        for (let y = pyTop; y <= pyBot; y++) {
          const t = (y - pyTop) / Math.max(1, pyBot - pyTop);
          const span = Math.floor(t * halfW);
          for (let dx = -span; dx <= span; dx++) {
            const x = px + dx;
            if (x < 0 || x >= w) continue;
            const lit = dx < 0;
            const i = (y * w + x) * 4;
            buf[i] = lit ? 217 : 146;
            buf[i + 1] = lit ? 158 : 96;
            buf[i + 2] = lit ? 58 : 34;
          }
        }
      }

      // Campfire / Lantern warm glow
      if (prims.has('campfire_glow') || prims.has('lanterns')) {
        const cx = Math.floor(w * 0.5);
        const cy = Math.floor(h * (prims.has('lanterns') ? 0.42 : 0.72));
        const gr = Math.max(6, Math.round(Math.min(w, h) * 0.22));
        for (let dy = -gr; dy <= gr; dy++) {
          for (let dx = -gr; dx <= gr; dx++) {
            const x = cx + dx;
            const y = cy + dy;
            if (x < 0 || x >= w || y < 0 || y >= h) continue;
            const d = Math.hypot(dx, dy);
            if (d <= gr) {
              const f = Math.pow(1 - d / gr, 2) * 0.75;
              const i = (y * w + x) * 4;
              buf[i] = Math.min(255, Math.round(buf[i] + 249 * f));
              buf[i + 1] = Math.min(255, Math.round(buf[i + 1] + 135 * f));
              buf[i + 2] = Math.min(255, Math.round(buf[i + 2] + 28 * f));
            }
          }
        }
      }

      // Diagram / Crystal accent glow so even small 64x36 buffers have strong dynamic range
      if (isDiagram || prims.has('crystal_shards') || prims.has('hologram_grid')) {
        const cx = Math.floor(w * 0.5);
        const cy = Math.floor(h * 0.5);
        const gr = Math.max(6, Math.round(Math.min(w, h) * 0.28));
        for (let dy = -gr; dy <= gr; dy++) {
          for (let dx = -gr; dx <= gr; dx++) {
            const x = cx + dx;
            const y = cy + dy;
            if (x < 0 || x >= w || y < 0 || y >= h) continue;
            const d = Math.hypot(dx, dy);
            if (d <= gr) {
              const f = Math.pow(1 - d / gr, 1.8) * 0.65;
              const i = (y * w + x) * 4;
              buf[i] = Math.min(255, Math.round(buf[i] + accent[0] * f));
              buf[i + 1] = Math.min(255, Math.round(buf[i + 1] + accent[1] * f));
              buf[i + 2] = Math.min(255, Math.round(buf[i + 2] + accent[2] * f));
            }
          }
        }
      }

      return buf;
    }

    _draw3DPlanet(ctx, px, py, rad, sunX, sunY, opts = {}) {
      const {
        litColor = [56, 189, 248],
        midColor = [29, 78, 216],
        rimColor = [147, 197, 253],
        hasRings = false,
        ringColor = [226, 210, 178],
        planetType = 'generic',
        seed = 42,
      } = opts;

      const dx = sunX - px;
      const dy = sunY - py;
      const dist = Math.hypot(dx, dy) || 1;
      const nx = dx / dist;
      const ny = dy / dist;
      const ringTilt = -0.28;

      const drawRingHalf = (startAng, endAng) => {
        ctx.save();
        ctx.translate(px, py);
        ctx.rotate(ringTilt);
        const bands = [
          { rx: rad * 2.25, ry: rad * 0.56, lw: Math.max(1.5, rad * 0.14), alpha: 0.45 },
          { rx: rad * 1.92, ry: rad * 0.48, lw: Math.max(2, rad * 0.18), alpha: 0.72 },
          { rx: rad * 1.56, ry: rad * 0.39, lw: Math.max(1.2, rad * 0.11), alpha: 0.5 },
        ];
        for (const b of bands) {
          ctx.strokeStyle = rgbStr(ringColor, b.alpha);
          ctx.lineWidth = b.lw;
          ctx.beginPath();
          ctx.ellipse(0, 0, b.rx, b.ry, 0, startAng, endAng);
          ctx.stroke();
        }
        ctx.restore();
      };

      // Back half of rings behind the planet
      if (hasRings) {
        drawRingHalf(Math.PI, Math.PI * 2);
      }

      ctx.save();
      ctx.beginPath();
      ctx.arc(px, py, rad, 0, Math.PI * 2);
      ctx.clip();

      // Base 3D sphere directional illumination
      const hlX = px + nx * rad * 0.45;
      const hlY = py + ny * rad * 0.45;
      const sphereGrad = ctx.createRadialGradient(hlX, hlY, rad * 0.08, px - nx * rad * 0.35, py - ny * rad * 0.35, rad * 1.45);
      sphereGrad.addColorStop(0, rgbStr(litColor));
      sphereGrad.addColorStop(0.55, rgbStr(midColor));
      sphereGrad.addColorStop(0.88, '#080e1f');
      sphereGrad.addColorStop(1, '#02040a');
      ctx.fillStyle = sphereGrad;
      ctx.fillRect(px - rad - 2, py - rad - 2, rad * 2 + 4, rad * 2 + 4);

      // Planet surface details
      if (planetType === 'jupiter') {
        const bandColors = [
          'rgba(245, 208, 169, 0.38)',
          'rgba(180, 83, 9, 0.42)',
          'rgba(254, 243, 199, 0.32)',
          'rgba(146, 64, 14, 0.45)',
        ];
        for (let i = -3; i <= 3; i++) {
          ctx.fillStyle = bandColors[Math.abs(i) % bandColors.length];
          ctx.fillRect(px - rad, py + i * (rad * 0.24) - rad * 0.08, rad * 2, rad * 0.14);
        }
        // Great Red Spot
        ctx.fillStyle = 'rgba(220, 38, 38, 0.55)';
        ctx.beginPath();
        ctx.ellipse(px + rad * 0.22, py + rad * 0.26, rad * 0.22, rad * 0.12, -0.1, 0, Math.PI * 2);
        ctx.fill();
      } else if (planetType === 'earth') {
        // Continents
        ctx.fillStyle = 'rgba(34, 197, 94, 0.55)';
        for (let i = 0; i < 4; i++) {
          const cx = px + (hash2D(i, 1, seed) - 0.5) * rad * 1.1;
          const cy = py + (hash2D(i, 2, seed) - 0.5) * rad * 0.9;
          ctx.beginPath();
          ctx.ellipse(cx, cy, rad * 0.32, rad * 0.2, i * 0.7, 0, Math.PI * 2);
          ctx.fill();
        }
        // Swirling clouds
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.42)';
        ctx.lineWidth = Math.max(1.2, rad * 0.12);
        ctx.lineCap = 'round';
        for (let i = -1; i <= 1; i++) {
          ctx.beginPath();
          ctx.arc(px + i * rad * 0.2, py + i * rad * 0.28, rad * 0.65, -0.5, 0.9);
          ctx.stroke();
        }
      }

      // Dark terminator shadow on anti-sun hemisphere
      const shadowGrad = ctx.createRadialGradient(
        px + nx * rad * 0.7,
        py + ny * rad * 0.7,
        rad * 0.4,
        px + nx * rad * 0.55,
        py + ny * rad * 0.55,
        rad * 1.65
      );
      shadowGrad.addColorStop(0, 'rgba(2, 4, 10, 0)');
      shadowGrad.addColorStop(0.62, 'rgba(2, 4, 10, 0.38)');
      shadowGrad.addColorStop(1, 'rgba(2, 4, 10, 0.92)');
      ctx.fillStyle = shadowGrad;
      ctx.fillRect(px - rad - 2, py - rad - 2, rad * 2 + 4, rad * 2 + 4);

      ctx.restore();

      // Atmospheric rim glow on sun-facing limb
      const sunAngle = Math.atan2(ny, nx);
      ctx.save();
      ctx.strokeStyle = rgbStr(rimColor, 0.75);
      ctx.lineWidth = Math.max(1.5, rad * 0.075);
      ctx.beginPath();
      ctx.arc(px, py, rad - 0.5, sunAngle - 1.15, sunAngle + 1.15);
      ctx.stroke();
      ctx.restore();

      // Front half of rings in front of the planet
      if (hasRings) {
        drawRingHalf(0, Math.PI);
      }
    }

    _renderCanvas(ctx, w, h, plan, rng) {
      const [c0, c1, c2 = c1 || [241, 245, 249]] = plan.palette;
      const prims = new Set(plan.primitives);
      const s = Math.min(w, h) / 720;
      const seed = hashStringSeed(plan.prompt || plan.matchedConcept);
      const isSpace = this._isSpaceScene(prims);
      const isDiagram = this._isDiagramScene(prims);
      const hasWater = prims.has('water_reflection') || prims.has('waves') || prims.has('lake_reflection');
      const hasSunset = prims.has('sun') && !prims.has('orbits');

      // 1. Background sky / deep cosmic space gradient
      const bgGrad = ctx.createLinearGradient(0, 0, 0, h);
      if (isSpace && !isDiagram) {
        bgGrad.addColorStop(0, '#02040a');
        bgGrad.addColorStop(0.55, '#060c1f');
        bgGrad.addColorStop(1, '#0b132b');
      } else if (isDiagram) {
        bgGrad.addColorStop(0, rgbStr(c0));
        bgGrad.addColorStop(1, rgbStr([Math.max(4, c0[0] * 0.65), Math.max(8, c0[1] * 0.65), Math.max(16, c0[2] * 0.65)]));
      } else {
        bgGrad.addColorStop(0, rgbStr(c0));
        bgGrad.addColorStop(0.52, rgbStr(lerpColor(c0, c1, 0.55)));
        bgGrad.addColorStop(1, rgbStr(lerpColor(c1, c2, 0.35), 0.95));
      }
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, w, h);

      // 2. Milky Way dust band + volumetric FBM clouds/nebula
      if (isSpace && !isDiagram) {
        ctx.save();
        ctx.globalCompositeOperation = 'screen';
        // Diagonal Milky Way glow
        for (let i = 0; i < 18; i++) {
          const t = i / 17;
          const mx = w * t;
          const my = h * (0.78 - t * 0.58) + (fbm2D(t * 4, 1.2, seed, 3) - 0.5) * h * 0.14;
          const mr = (90 + fbm2D(t * 6, 3.1, seed, 3) * 110) * s;
          const mg = ctx.createRadialGradient(mx, my, 2, mx, my, mr);
          mg.addColorStop(0, 'rgba(99, 102, 241, 0.08)');
          mg.addColorStop(0.5, 'rgba(56, 189, 248, 0.04)');
          mg.addColorStop(1, 'rgba(2, 4, 10, 0)');
          ctx.fillStyle = mg;
          ctx.beginPath();
          ctx.arc(mx, my, mr, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      if (prims.has('stars') && !isDiagram) {
        const starCount = 380;
        const starTemps = [
          [255, 255, 255],
          [219, 234, 254],
          [254, 243, 199],
          [191, 219, 254],
        ];
        for (let i = 0; i < starCount; i++) {
          const sx = rng() * w;
          const sy = rng() * h * (hasWater ? 0.68 : 0.96);
          const sr = (0.45 + Math.pow(rng(), 2.6) * 2.1) * Math.max(0.75, s);
          const col = starTemps[i % starTemps.length];
          const alpha = 0.35 + rng() * 0.65;
          ctx.fillStyle = rgbStr(col, alpha);
          ctx.beginPath();
          ctx.arc(sx, sy, sr, 0, Math.PI * 2);
          ctx.fill();
          // Diffraction spikes on brightest stars
          if (i < 16) {
            const spikeLen = sr * 5.2;
            ctx.strokeStyle = rgbStr(col, alpha * 0.65);
            ctx.lineWidth = Math.max(0.7, 0.9 * s);
            ctx.beginPath();
            ctx.moveTo(sx - spikeLen, sy);
            ctx.lineTo(sx + spikeLen, sy);
            ctx.moveTo(sx, sy - spikeLen);
            ctx.lineTo(sx, sy + spikeLen);
            ctx.stroke();
          }
        }
      }

      if (prims.has('nebula')) {
        ctx.save();
        ctx.globalCompositeOperation = 'screen';
        for (let i = 0; i < 14; i++) {
          const n1 = fbm2D(i * 0.7, 1.3, seed, 4);
          const n2 = fbm2D(i * 0.7, 4.9, seed, 4);
          const gx = w * (0.12 + n1 * 0.76);
          const gy = h * (0.14 + n2 * 0.72);
          const gr = (130 + rng() * 190) * s;
          const nebCol = i % 3 === 0 ? [99, 102, 241] : (i % 3 === 1 ? [34, 211, 238] : [168, 85, 247]);
          const g = ctx.createRadialGradient(gx, gy, gr * 0.05, gx, gy, gr);
          g.addColorStop(0, rgbStr(nebCol, 0.22));
          g.addColorStop(0.5, rgbStr(nebCol, 0.07));
          g.addColorStop(1, 'rgba(2, 4, 10, 0)');
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(gx, gy, gr, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      // Volumetric FBM sky clouds (for landscapes/sunsets, not space/diagrams)
      if (!isSpace && !isDiagram && prims.has('sky_gradient')) {
        ctx.save();
        for (let i = 0; i < 22; i++) {
          const cx = w * (0.05 + (i / 21) * 0.9 + (rng() - 0.5) * 0.08);
          const cy = h * (0.12 + fbm2D(i * 0.45, 2.1, seed, 3) * 0.34);
          const rx = (95 + rng() * 110) * s;
          const ry = (22 + rng() * 26) * s;
          const cloudGrad = ctx.createLinearGradient(cx, cy - ry, cx, cy + ry);
          if (hasSunset) {
            cloudGrad.addColorStop(0, 'rgba(51, 65, 85, 0.38)');
            cloudGrad.addColorStop(0.55, 'rgba(249, 115, 22, 0.35)');
            cloudGrad.addColorStop(1, 'rgba(254, 240, 138, 0.42)');
          } else {
            cloudGrad.addColorStop(0, 'rgba(255, 255, 255, 0.42)');
            cloudGrad.addColorStop(1, 'rgba(203, 213, 225, 0.14)');
          }
          ctx.fillStyle = cloudGrad;
          ctx.beginPath();
          ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      // 3. Realistic Fiery Sun + Volumetric Corona Rays
      const sunX = prims.has('orbits') ? w * 0.5 : w * (0.42 + rng() * 0.18);
      const sunY = prims.has('orbits') ? h * 0.5 : (hasWater ? h * 0.44 : h * 0.33);
      if (prims.has('sun')) {
        const sr = (prims.has('orbits') ? 48 : 58) * s;

        // Volumetric corona / god-rays
        ctx.save();
        ctx.globalCompositeOperation = 'screen';
        for (let r = 0; r < 14; r++) {
          const ang = (r / 14) * Math.PI * 2 + rng() * 0.2;
          const rayLen = sr * (3.2 + rng() * 2.2);
          ctx.strokeStyle = prims.has('orbits') ? 'rgba(251, 191, 36, 0.14)' : 'rgba(253, 224, 71, 0.11)';
          ctx.lineWidth = (6 + rng() * 10) * s;
          ctx.beginPath();
          ctx.moveTo(sunX, sunY);
          ctx.lineTo(sunX + Math.cos(ang) * rayLen, sunY + Math.sin(ang) * rayLen);
          ctx.stroke();
        }

        const glow = ctx.createRadialGradient(sunX, sunY, sr * 0.25, sunX, sunY, sr * 3.6);
        glow.addColorStop(0, 'rgba(255, 255, 255, 0.98)');
        glow.addColorStop(0.22, 'rgba(254, 240, 138, 0.85)');
        glow.addColorStop(0.48, 'rgba(245, 158, 11, 0.42)');
        glow.addColorStop(0.75, 'rgba(220, 38, 38, 0.16)');
        glow.addColorStop(1, 'rgba(220, 38, 38, 0)');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(sunX, sunY, sr * 3.6, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        // Sun photosphere disc
        const discGrad = ctx.createRadialGradient(sunX - sr * 0.15, sunY - sr * 0.15, sr * 0.05, sunX, sunY, sr);
        discGrad.addColorStop(0, '#ffffff');
        discGrad.addColorStop(0.45, '#fef08a');
        discGrad.addColorStop(0.82, '#f59e0b');
        discGrad.addColorStop(1, '#dc2626');
        ctx.fillStyle = discGrad;
        ctx.beginPath();
        ctx.arc(sunX, sunY, sr, 0, Math.PI * 2);
        ctx.fill();
      }

      if (prims.has('rainbow_arc')) {
        const cols = ['#ef4444', '#f97316', '#facc15', '#22c55e', '#38bdf8', '#a855f7'];
        cols.forEach((col, i) => {
          ctx.strokeStyle = col;
          ctx.lineWidth = 10 * s;
          ctx.globalAlpha = 0.72;
          ctx.beginPath();
          ctx.arc(w / 2, h * 0.85, (240 - i * 11) * s, Math.PI, 0);
          ctx.stroke();
        });
        ctx.globalAlpha = 1;
      }

      // 4. Multi-octave FBM Mountain Ridgelines with atmospheric perspective haze
      if (prims.has('mountains')) {
        const horizonY = hasWater ? h * 0.68 : h;
        const layers = 3;
        for (let layer = 0; layer < layers; layer++) {
          const depth = layer / (layers - 1); // 0 = far, 1 = near
          const baseY = h * (0.52 + layer * 0.075);
          const amp = h * (0.20 - layer * 0.035);
          const farCol = isSpace ? [15, 23, 42] : (hasSunset ? [71, 58, 86] : [100, 116, 139]);
          const nearCol = isSpace ? [6, 10, 20] : [15, 23, 42];
          const ridgeCol = lerpColor(farCol, nearCol, depth);

          ctx.fillStyle = rgbStr(ridgeCol, 0.94);
          ctx.beginPath();
          ctx.moveTo(0, horizonY);
          const step = Math.max(4, Math.floor(w / 220));
          const pts = [];
          for (let x = 0; x <= w + step; x += step) {
            const nx = (x / w) * (2.2 + layer * 0.9);
            const ridge = Math.pow(fbm2D(nx, layer * 3.7, seed, 5), 1.25);
            const py = baseY - ridge * amp;
            pts.push([x, py]);
            ctx.lineTo(x, py);
          }
          ctx.lineTo(w, horizonY);
          ctx.closePath();
          ctx.fill();

          // Snow caps or atmospheric rim highlight on ridges
          if (prims.has('snow_caps') || hasSunset) {
            ctx.strokeStyle = hasSunset ? 'rgba(251, 146, 60, 0.35)' : 'rgba(241, 245, 249, 0.45)';
            ctx.lineWidth = (2.2 - depth * 0.6) * s;
            ctx.beginPath();
            pts.forEach(([px, py], idx) => {
              if (idx === 0) ctx.moveTo(px, py);
              else ctx.lineTo(px, py);
            });
            ctx.stroke();
          }
        }
      }

      // 5. Shimmering Specular Water Reflection & FBM Ripples
      if (hasWater) {
        const wy = h * 0.68;
        const waterGrad = ctx.createLinearGradient(0, wy, 0, h);
        if (hasSunset) {
          waterGrad.addColorStop(0, '#1e293b');
          waterGrad.addColorStop(0.4, '#0f172a');
          waterGrad.addColorStop(1, '#020617');
        } else {
          waterGrad.addColorStop(0, '#0e7490');
          waterGrad.addColorStop(0.5, '#0c4a6e');
          waterGrad.addColorStop(1, '#082f49');
        }
        ctx.fillStyle = waterGrad;
        ctx.fillRect(0, wy, w, h - wy);

        // Specular sun reflection column on water
        if (prims.has('sun')) {
          ctx.save();
          ctx.globalCompositeOperation = 'screen';
          for (let y = wy + 4 * s; y < h; y += 5 * s) {
            const t = (y - wy) / (h - wy);
            const spread = (28 + t * 140) * s;
            const n = fbm2D(t * 8, 2.4, seed, 3);
            const xOff = (n - 0.5) * 28 * s;
            const reflGrad = ctx.createLinearGradient(sunX - spread, y, sunX + spread, y);
            reflGrad.addColorStop(0, 'rgba(245, 158, 11, 0)');
            reflGrad.addColorStop(0.5, hasSunset ? `rgba(254, 240, 138, ${0.58 - t * 0.35})` : `rgba(224, 242, 254, ${0.42 - t * 0.25})`);
            reflGrad.addColorStop(1, 'rgba(245, 158, 11, 0)');
            ctx.strokeStyle = reflGrad;
            ctx.lineWidth = (2.2 + t * 2.5) * s;
            ctx.beginPath();
            ctx.moveTo(sunX - spread + xOff, y);
            ctx.lineTo(sunX + spread + xOff, y);
            ctx.stroke();
          }
          ctx.restore();
        }

        // Subtle FBM wave highlights
        ctx.strokeStyle = rgbStr(c2, 0.22);
        ctx.lineWidth = 1.4 * s;
        for (let y = wy + 12 * s; y < h; y += 16 * s) {
          ctx.beginPath();
          for (let x = 0; x <= w; x += 18 * s) {
            const yy = y + Math.sin(x * 0.03 / Math.max(0.5, s) + y) * 2.8 * s;
            if (x === 0) ctx.moveTo(x, yy);
            else ctx.lineTo(x, yy);
          }
          ctx.stroke();
        }
      }

      if (prims.has('ground')) {
        const gGrad = ctx.createLinearGradient(0, h * 0.7, 0, h);
        gGrad.addColorStop(0, isSpace ? '#062c1b' : '#14532d');
        gGrad.addColorStop(1, '#052e16');
        ctx.fillStyle = gGrad;
        ctx.fillRect(0, h * 0.72, w, h * 0.28);
      }

      if (prims.has('trees')) {
        const treeCount = 24;
        for (let i = 0; i < treeCount; i++) {
          const tx = (i / (treeCount - 1)) * w + (rng() - 0.5) * 32 * s;
          const ty = h * (0.73 + rng() * 0.05);
          const th = (68 + rng() * 75) * s;
          const tw = th * 0.42;
          ctx.fillStyle = isSpace ? '#0f172a' : '#451a03';
          ctx.fillRect(tx - 4 * s, ty - 18 * s, 8 * s, 22 * s);
          ctx.fillStyle = isSpace ? rgbStr([10, 38, 28]) : rgbStr([18, 120 + (i % 4) * 14, 58]);
          for (let tier = 0; tier < 3; tier++) {
            const yTop = ty - th + tier * (th * 0.22);
            const yBot = ty - 14 * s - (2 - tier) * (th * 0.22);
            const wHalf = tw * (0.45 + tier * 0.28);
            ctx.beginPath();
            ctx.moveTo(tx, yTop);
            ctx.lineTo(tx - wHalf, yBot);
            ctx.lineTo(tx + wHalf, yBot);
            ctx.closePath();
            ctx.fill();
          }
        }
      }

      // 6. 3D Shaded Planet (single hero planet)
      if (prims.has('planet')) {
        const px = w * 0.5;
        const py = h * 0.5;
        const rad = 110 * s;
        this._draw3DPlanet(ctx, px, py, rad, w * 0.15, h * 0.2, {
          litColor: c2,
          midColor: c1,
          rimColor: c2,
          hasRings: prims.has('rings'),
          planetType: 'earth',
          seed,
        });
      }

      // 7. 3D Solar System (Perspective Orbits + Shaded Planets + Saturn Rings)
      if (prims.has('orbits') && prims.has('planets')) {
        const cx = w * 0.5;
        const cy = h * 0.5;
        const solarBodies = [
          { r: 86, rad: 8, lit: [203, 213, 225], mid: [100, 116, 139], rim: [226, 232, 240], type: 'generic' },
          { r: 122, rad: 12, lit: [253, 224, 71], mid: [202, 138, 4], rim: [254, 249, 195], type: 'generic' },
          { r: 164, rad: 14, lit: [56, 189, 248], mid: [29, 78, 216], rim: [147, 197, 253], type: 'earth' },
          { r: 206, rad: 11, lit: [248, 113, 113], mid: [185, 28, 28], rim: [252, 165, 165], type: 'generic' },
          { r: 262, rad: 28, lit: [251, 191, 36], mid: [180, 83, 9], rim: [253, 230, 138], type: 'jupiter' },
          { r: 326, rad: 23, lit: [253, 224, 71], mid: [161, 98, 7], rim: [254, 240, 138], type: 'generic', rings: true },
          { r: 386, rad: 16, lit: [103, 232, 249], mid: [14, 116, 144], rim: [165, 243, 252], type: 'generic' },
        ];
        solarBodies.forEach((b, idx) => {
          const rx = b.r * 1.48 * s;
          const ry = b.r * 0.68 * s;
          ctx.strokeStyle = 'rgba(148, 163, 184, 0.28)';
          ctx.lineWidth = Math.max(1, 1.2 * s);
          ctx.beginPath();
          ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
          ctx.stroke();

          const ang = idx * 1.05 + rng() * 1.8;
          const px = cx + Math.cos(ang) * rx;
          const py = cy + Math.sin(ang) * ry;
          this._draw3DPlanet(ctx, px, py, b.rad * s, sunX, sunY, {
            litColor: b.lit,
            midColor: b.mid,
            rimColor: b.rim,
            hasRings: !!b.rings,
            planetType: b.type,
            seed: seed + idx * 31,
          });
        });
      }

      if (prims.has('nucleus') && prims.has('electron_orbits')) {
        const cx = w / 2;
        const cy = h / 2;
        [0, Math.PI / 3, -Math.PI / 3].forEach((rot) => {
          ctx.strokeStyle = rgbStr(c1, 0.75);
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.ellipse(cx, cy, 92, 32, rot, 0, Math.PI * 2);
          ctx.stroke();
        });
        ctx.fillStyle = rgbStr(c2);
        ctx.beginPath();
        ctx.arc(cx, cy, 14, 0, Math.PI * 2);
        ctx.fill();
      }

      if (prims.has('double_helix')) {
        ctx.lineWidth = 3;
        for (let x = 50; x < w - 50; x += 14) {
          const y1 = h / 2 + Math.sin(x * 0.045) * 44;
          const y2 = h / 2 + Math.sin(x * 0.045 + Math.PI) * 44;
          ctx.strokeStyle = 'rgba(148,163,184,0.45)';
          ctx.beginPath();
          ctx.moveTo(x, y1);
          ctx.lineTo(x, y2);
          ctx.stroke();
          ctx.fillStyle = rgbStr(c1);
          ctx.beginPath();
          ctx.arc(x, y1, 4.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = rgbStr(c2);
          ctx.beginPath();
          ctx.arc(x, y2, 4.5, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      if (prims.has('neural_mesh')) {
        const layers = [4, 6, 6, 4];
        const pts = layers.map((n, li) => {
          const arr = [];
          for (let i = 0; i < n; i++) {
            arr.push({ x: 70 + li * 100, y: 40 + ((h - 80) / (n + 1)) * (i + 1) });
          }
          return arr;
        });
        for (let l = 0; l < pts.length - 1; l++) {
          for (const a of pts[l]) {
            for (const b of pts[l + 1]) {
              ctx.strokeStyle = rng() > 0.55 ? rgbStr(c1, 0.7) : rgbStr(c2, 0.22);
              ctx.lineWidth = 1.4;
              ctx.beginPath();
              ctx.moveTo(a.x, a.y);
              ctx.lineTo(b.x, b.y);
              ctx.stroke();
            }
          }
        }
        pts.flat().forEach((p) => {
          ctx.fillStyle = rgbStr(c1);
          ctx.beginPath();
          ctx.arc(p.x, p.y, 5.5, 0, Math.PI * 2);
          ctx.fill();
        });
      }

      if (prims.has('demand_supply_curves')) {
        ctx.strokeStyle = '#94a3b8';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(70, 30);
        ctx.lineTo(70, h - 40);
        ctx.lineTo(w - 50, h - 40);
        ctx.stroke();
        ctx.strokeStyle = rgbStr(c1);
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(95, 55);
        ctx.lineTo(w - 75, h - 60);
        ctx.stroke();
        ctx.strokeStyle = rgbStr(c2);
        ctx.beginPath();
        ctx.moveTo(95, h - 60);
        ctx.lineTo(w - 75, 55);
        ctx.stroke();
        ctx.fillStyle = '#facc15';
        ctx.beginPath();
        ctx.arc((95 + w - 75) / 2, (55 + h - 60) / 2, 6, 0, Math.PI * 2);
        ctx.fill();
      }

      if (prims.has('buildings')) {
        const streetY = h * 0.78;
        // Atmospheric cyberpunk fog & bokeh glow behind skyline
        ctx.save();
        ctx.globalCompositeOperation = 'screen';
        for (let i = 0; i < 16; i++) {
          const bx = rng() * w;
          const by = streetY - rng() * h * 0.35;
          const br = (28 + rng() * 64) * s;
          const bCol = i % 2 === 0 ? c1 : c2;
          const bgGlow = ctx.createRadialGradient(bx, by, 2, bx, by, br);
          bgGlow.addColorStop(0, rgbStr(bCol, 0.24));
          bgGlow.addColorStop(1, rgbStr(bCol, 0));
          ctx.fillStyle = bgGlow;
          ctx.beginPath();
          ctx.arc(bx, by, br, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();

        const stepX = Math.max(24, 58 * s);
        for (let x = 12 * s; x < w - 16 * s; x += stepX) {
          const bw = stepX * (0.76 + rng() * 0.16);
          const bh = (140 + rng() * 290) * s;
          const topY = streetY - bh;

          // Building silhouette + neon rim lighting
          const bGrad = ctx.createLinearGradient(x, topY, x + bw, streetY);
          bGrad.addColorStop(0, '#0f172a');
          bGrad.addColorStop(1, '#020617');
          ctx.fillStyle = bGrad;
          ctx.fillRect(x, topY, bw, bh);

          // Rim light edge
          ctx.strokeStyle = rng() > 0.5 ? rgbStr(c2, 0.55) : rgbStr(c1, 0.5);
          ctx.lineWidth = Math.max(1, 1.8 * s);
          ctx.beginPath();
          ctx.moveTo(x, streetY);
          ctx.lineTo(x, topY);
          ctx.lineTo(x + bw, topY);
          ctx.stroke();

          // Lit windows
          const winStepY = 18 * s;
          const winStepX = 13 * s;
          for (let wy = topY + 14 * s; wy < streetY - 14 * s; wy += winStepY) {
            for (let wx = x + 8 * s; wx < x + bw - 10 * s; wx += winStepX) {
              if (rng() > 0.38) {
                ctx.fillStyle = rng() > 0.25 ? rgbStr(c2, 0.78) : rgbStr(c1, 0.85);
                ctx.fillRect(wx, wy, 6 * s, 9 * s);
              }
            }
          }

          // Wet-street reflection at bottom
          const refGrad = ctx.createLinearGradient(0, streetY, 0, h);
          refGrad.addColorStop(0, rgbStr(rng() > 0.5 ? c2 : c1, 0.26));
          refGrad.addColorStop(1, 'rgba(2, 6, 23, 0)');
          ctx.fillStyle = refGrad;
          ctx.fillRect(x + 2 * s, streetY + 2 * s, bw - 4 * s, h - streetY);
        }

        // Wet street horizon sheen
        const roadGrad = ctx.createLinearGradient(0, streetY, 0, h);
        roadGrad.addColorStop(0, 'rgba(15, 23, 42, 0.55)');
        roadGrad.addColorStop(1, 'rgba(2, 6, 23, 0.92)');
        ctx.fillStyle = roadGrad;
        ctx.fillRect(0, streetY, w, h - streetY);
      }

      if (prims.has('robot_head')) {
        const cx = w / 2;
        const cy = h / 2 + 10;
        ctx.fillStyle = '#1e293b';
        ctx.strokeStyle = rgbStr(c1);
        ctx.lineWidth = 3;
        ctx.fillRect(cx - 52, cy - 46, 104, 88);
        ctx.strokeRect(cx - 52, cy - 46, 104, 88);
        ctx.fillStyle = rgbStr(c2);
        ctx.beginPath();
        ctx.arc(cx - 22, cy - 10, 10, 0, Math.PI * 2);
        ctx.arc(cx + 22, cy - 10, 10, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeRect(cx - 24, cy + 16, 48, 10);
      }

      if (prims.has('rocket_body')) {
        const cx = w / 2;
        const cy = h / 2;
        ctx.fillStyle = rgbStr(c2);
        ctx.beginPath();
        ctx.moveTo(cx, cy + 40);
        ctx.lineTo(cx - 14, cy + 78);
        ctx.lineTo(cx + 14, cy + 78);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = rgbStr(c1);
        ctx.beginPath();
        ctx.moveTo(cx, cy - 68);
        ctx.lineTo(cx - 22, cy + 40);
        ctx.lineTo(cx + 22, cy + 40);
        ctx.closePath();
        ctx.fill();
      }

      if (prims.has('house_body')) {
        const cx = w / 2;
        const gy = h * 0.72;
        ctx.fillStyle = '#e2e8f0';
        ctx.fillRect(cx - 55, gy - 70, 110, 70);
        ctx.fillStyle = rgbStr(c1);
        ctx.beginPath();
        ctx.moveTo(cx, gy - 115);
        ctx.lineTo(cx - 68, gy - 70);
        ctx.lineTo(cx + 68, gy - 70);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#334155';
        ctx.fillRect(cx - 14, gy - 42, 28, 42);
      }

      if (prims.has('petals')) {
        const cx = w / 2;
        const cy = h * 0.44;
        ctx.strokeStyle = rgbStr(c2);
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(cx, h * 0.85);
        ctx.stroke();
        for (let a = 0; a < 6; a++) {
          const ang = (a * Math.PI) / 3;
          ctx.fillStyle = rgbStr(c1, 0.88);
          ctx.beginPath();
          ctx.arc(cx + Math.cos(ang) * 28, cy + Math.sin(ang) * 28, 22, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = '#facc15';
        ctx.beginPath();
        ctx.arc(cx, cy, 16, 0, Math.PI * 2);
        ctx.fill();
      }

      if (prims.has('abstract_orbs')) {
        for (let i = 0; i < 6; i++) {
          ctx.fillStyle = rgbStr(i % 2 === 0 ? c1 : c2, 0.55);
          ctx.beginPath();
          ctx.arc(50 + rng() * (w - 100), 40 + rng() * (h - 80), 14 + rng() * 28, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      if (prims.has('cell_membrane')) {
        const cx = w / 2;
        const cy = h / 2;
        ctx.fillStyle = rgbStr(c1, 0.25);
        ctx.strokeStyle = rgbStr(c1);
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.ellipse(cx, cy, 115, 78, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        // Nucleus
        ctx.fillStyle = rgbStr(c2, 0.85);
        ctx.beginPath();
        ctx.arc(cx - 18, cy, 26, 0, Math.PI * 2);
        ctx.fill();
        // Mitochondria
        ctx.strokeStyle = '#facc15';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.ellipse(cx + 52, cy - 22, 18, 9, 0.4, 0, Math.PI * 2);
        ctx.ellipse(cx + 46, cy + 28, 16, 8, -0.3, 0, Math.PI * 2);
        ctx.stroke();
      }

      if (prims.has('magnet_field')) {
        const cx = w / 2;
        const cy = h / 2;
        ctx.strokeStyle = rgbStr(c2, 0.7);
        ctx.lineWidth = 2;
        for (let r = 1; r <= 3; r++) {
          ctx.beginPath();
          ctx.ellipse(cx, cy, 55 + r * 28, 22 + r * 22, 0, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.fillStyle = '#ef4444';
        ctx.fillRect(cx - 56, cy - 16, 56, 32);
        ctx.fillStyle = '#38bdf8';
        ctx.fillRect(cx, cy - 16, 56, 32);
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 14px sans-serif';
        ctx.fillText('N', cx - 34, cy + 5);
        ctx.fillText('S', cx + 22, cy + 5);
      }

      if (prims.has('circuit_diagram')) {
        ctx.strokeStyle = rgbStr(c2);
        ctx.lineWidth = 3;
        ctx.strokeRect(70, 55, w - 140, h - 110);
        // Battery symbol on left
        ctx.fillStyle = rgbStr(c0);
        ctx.fillRect(58, h / 2 - 16, 24, 32);
        ctx.strokeStyle = rgbStr(c1);
        ctx.beginPath();
        ctx.moveTo(56, h / 2 - 8);
        ctx.lineTo(84, h / 2 - 8);
        ctx.moveTo(62, h / 2 + 8);
        ctx.lineTo(78, h / 2 + 8);
        ctx.stroke();
        // Resistor zigzag on top
        ctx.fillStyle = rgbStr(c0);
        ctx.fillRect(w / 2 - 36, 45, 72, 20);
        ctx.strokeStyle = '#f97316';
        ctx.beginPath();
        ctx.moveTo(w / 2 - 36, 55);
        for (let i = 0; i < 6; i++) {
          ctx.lineTo(w / 2 - 30 + i * 12, i % 2 === 0 ? 45 : 65);
        }
        ctx.lineTo(w / 2 + 36, 55);
        ctx.stroke();
      }

      if (prims.has('pendulum_rig')) {
        const px = w / 2;
        const py = 36;
        ctx.strokeStyle = '#94a3b8';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(px - 60, py);
        ctx.lineTo(px + 60, py);
        ctx.stroke();
        const bx = px + 58;
        const by = py + 130;
        ctx.strokeStyle = rgbStr(c1);
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(px, py);
        ctx.lineTo(bx, by);
        ctx.stroke();
        ctx.fillStyle = rgbStr(c2);
        ctx.beginPath();
        ctx.arc(bx, by, 18, 0, Math.PI * 2);
        ctx.fill();
      }

      if (prims.has('sine_wave')) {
        ctx.strokeStyle = rgbStr(c1);
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        for (let x = 44; x <= w - 34; x += 3) {
          const y = h * 0.5 + Math.sin((x - 44) * 0.055) * 48;
          if (x === 44) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }

      if (prims.has('glass_prism')) {
        const cx = w / 2;
        const cy = h * 0.54;
        // White incoming beam
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(24, cy + 10);
        ctx.lineTo(cx - 26, cy - 6);
        ctx.stroke();
        // Spectrum outgoing beams
        const spec = ['#ef4444', '#f97316', '#facc15', '#22c55e', '#38bdf8', '#a855f7'];
        spec.forEach((col, i) => {
          ctx.strokeStyle = col;
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.moveTo(cx + 22, cy - 4 + i * 3);
          ctx.lineTo(w - 20, cy - 28 + i * 16);
          ctx.stroke();
        });
        // Glass triangle
        ctx.fillStyle = 'rgba(186, 230, 253, 0.35)';
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(cx, cy - 64);
        ctx.lineTo(cx - 58, cy + 44);
        ctx.lineTo(cx + 58, cy + 44);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }

      if (prims.has('volcano_cone')) {
        const cx = w / 2;
        ctx.fillStyle = '#334155';
        ctx.beginPath();
        ctx.moveTo(cx - 110, h);
        ctx.lineTo(cx - 22, h * 0.42);
        ctx.lineTo(cx + 22, h * 0.42);
        ctx.lineTo(cx + 110, h);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = rgbStr(c1);
        ctx.beginPath();
        ctx.moveTo(cx - 18, h * 0.42);
        ctx.lineTo(cx, h * 0.22);
        ctx.lineTo(cx + 18, h * 0.42);
        ctx.closePath();
        ctx.fill();
      }

      if (prims.has('aurora_ribbons')) {
        ctx.save();
        ctx.globalCompositeOperation = 'screen';
        for (let band = 0; band < 3; band++) {
          const step = Math.max(4, Math.floor(w / 180));
          for (let x = 0; x <= w; x += step) {
            const nx = x / w;
            const n = fbm2D(nx * 4.5, band * 1.9, seed, 4);
            const baseY = h * (0.28 + band * 0.08) + Math.sin(nx * 9 + band) * 38 * s + (n - 0.5) * 45 * s;
            const curtainH = (90 + n * 130) * s;
            const g = ctx.createLinearGradient(x, baseY - curtainH, x, baseY + 18 * s);
            const colA = band % 2 === 0 ? [34, 197, 94] : [34, 211, 238];
            const colB = [168, 85, 247];
            g.addColorStop(0, rgbStr(colB, 0));
            g.addColorStop(0.35, rgbStr(colB, 0.14));
            g.addColorStop(0.75, rgbStr(colA, 0.28));
            g.addColorStop(1, rgbStr(colA, 0));
            ctx.fillStyle = g;
            ctx.fillRect(x, baseY - curtainH, step + 1, curtainH + 18 * s);
          }
        }
        ctx.restore();
      }

      if (prims.has('crescent_moon')) {
        const cx = w * 0.55;
        const cy = h * 0.4;
        ctx.fillStyle = rgbStr(c2);
        ctx.beginPath();
        ctx.arc(cx, cy, 38, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = rgbStr(c0);
        ctx.beginPath();
        ctx.arc(cx + 16, cy - 8, 34, 0, Math.PI * 2);
        ctx.fill();
      }

      if (prims.has('waterfall_cliff')) {
        ctx.fillStyle = '#334155';
        ctx.fillRect(0, h * 0.35, w * 0.45, h * 0.65);
        ctx.fillStyle = rgbStr(c2, 0.85);
        ctx.fillRect(w * 0.42, h * 0.35, 42, h * 0.52);
        ctx.fillStyle = rgbStr(c0, 0.85);
        ctx.fillRect(0, h * 0.84, w, h * 0.16);
      }

      if (prims.has('car_body')) {
        const cx = w / 2;
        const gy = h * 0.72;
        ctx.fillStyle = rgbStr(c1);
        ctx.fillRect(cx - 75, gy - 36, 150, 30);
        ctx.fillRect(cx - 42, gy - 62, 84, 28);
        ctx.fillStyle = '#0f172a';
        ctx.beginPath();
        ctx.arc(cx - 44, gy - 4, 14, 0, Math.PI * 2);
        ctx.arc(cx + 44, gy - 4, 14, 0, Math.PI * 2);
        ctx.fill();
      }

      if (prims.has('cat_face')) {
        const cx = w / 2;
        const cy = h * 0.54;
        ctx.fillStyle = rgbStr(c1);
        ctx.beginPath();
        ctx.moveTo(cx - 46, cy - 18);
        ctx.lineTo(cx - 34, cy - 68);
        ctx.lineTo(cx - 8, cy - 36);
        ctx.moveTo(cx + 46, cy - 18);
        ctx.lineTo(cx + 34, cy - 68);
        ctx.lineTo(cx + 8, cy - 36);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(cx, cy, 48, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = rgbStr(c2);
        ctx.beginPath();
        ctx.arc(cx - 18, cy - 8, 7, 0, Math.PI * 2);
        ctx.arc(cx + 18, cy - 8, 7, 0, Math.PI * 2);
        ctx.fill();
      }

      if (prims.has('parabola_curve')) {
        ctx.strokeStyle = rgbStr(c1);
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        const cx = w / 2;
        const cy = h * 0.78;
        for (let dx = -90; dx <= 90; dx += 4) {
          const y = cy - (dx * dx) * 0.015;
          if (dx === -90) ctx.moveTo(cx + dx, y);
          else ctx.lineTo(cx + dx, y);
        }
        ctx.stroke();
      }

      if (prims.has('heart_shape')) {
        const cx = w / 2;
        const cy = h * 0.48;
        ctx.fillStyle = rgbStr(c1);
        ctx.beginPath();
        ctx.arc(cx - 26, cy - 16, 28, 0, Math.PI * 2);
        ctx.arc(cx + 26, cy - 16, 28, 0, Math.PI * 2);
        ctx.moveTo(cx - 52, cy - 4);
        ctx.lineTo(cx, cy + 56);
        ctx.lineTo(cx + 52, cy - 4);
        ctx.fill();
      }

      if (prims.has('solar_eclipse')) {
        const cx = w * 0.5;
        const cy = h * 0.46;
        const rad = Math.min(w, h) * 0.17;
        const corona = ctx.createRadialGradient(cx, cy, rad * 0.9, cx, cy, rad * 2.5);
        corona.addColorStop(0, rgbStr(c2, 0.95));
        corona.addColorStop(0.4, rgbStr(c1, 0.55));
        corona.addColorStop(1, rgbStr(c1, 0));
        ctx.fillStyle = corona;
        ctx.beginPath();
        ctx.arc(cx, cy, rad * 2.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#030712';
        ctx.beginPath();
        ctx.arc(cx, cy, rad, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = rgbStr(c2, 0.9);
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(cx, cy, rad + 1, 0, Math.PI * 2);
        ctx.stroke();
        // Diamond ring flare
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(cx + rad * 0.72, cy - rad * 0.68, 5, 0, Math.PI * 2);
        ctx.fill();
      }

      if (prims.has('suspension_bridge')) {
        const deckY = h * 0.64;
        const t1 = w * 0.28;
        const t2 = w * 0.72;
        const towerTop = h * 0.26;
        ctx.strokeStyle = rgbStr(c1);
        ctx.lineWidth = 3;
        // Main suspension cables
        ctx.beginPath();
        ctx.moveTo(0, deckY);
        ctx.quadraticCurveTo(t1 * 0.5, deckY - 12, t1, towerTop);
        ctx.quadraticCurveTo(w * 0.5, deckY - 16, t2, towerTop);
        ctx.quadraticCurveTo(t2 + (w - t2) * 0.5, deckY - 12, w, deckY);
        ctx.stroke();
        // Vertical suspender cables
        ctx.strokeStyle = rgbStr(c2, 0.7);
        ctx.lineWidth = 1.2;
        for (let x = t1 + 18; x < t2; x += 22) {
          const u = (x - w * 0.5) / ((t2 - t1) * 0.5);
          const cableY = towerTop + (deckY - 16 - towerTop) * (1 - u * u) * 0.55;
          ctx.beginPath();
          ctx.moveTo(x, cableY);
          ctx.lineTo(x, deckY);
          ctx.stroke();
        }
        // Bridge towers and deck
        ctx.fillStyle = rgbStr(c1);
        ctx.fillRect(t1 - 6, towerTop, 12, h * 0.76 - towerTop);
        ctx.fillRect(t2 - 6, towerTop, 12, h * 0.76 - towerTop);
        ctx.fillRect(0, deckY, w, 7);
      }

      if (prims.has('butterfly_wings')) {
        const cx = w * 0.5;
        const cy = h * 0.48;
        for (const side of [-1, 1]) {
          // Upper wing
          ctx.fillStyle = rgbStr(c1, 0.9);
          ctx.beginPath();
          ctx.ellipse(cx + side * 46, cy - 22, 48, 30, side * -0.35, 0, Math.PI * 2);
          ctx.fill();
          // Lower wing
          ctx.fillStyle = rgbStr(c2, 0.85);
          ctx.beginPath();
          ctx.ellipse(cx + side * 34, cy + 26, 32, 24, side * 0.35, 0, Math.PI * 2);
          ctx.fill();
          // Wing accent spot
          ctx.fillStyle = '#f8fafc';
          ctx.beginPath();
          ctx.arc(cx + side * 58, cy - 26, 6, 0, Math.PI * 2);
          ctx.fill();
        }
        // Body and antennae
        ctx.fillStyle = '#0f172a';
        ctx.beginPath();
        ctx.ellipse(cx, cy, 7, 36, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#cbd5e1';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(cx - 2, cy - 34);
        ctx.quadraticCurveTo(cx - 18, cy - 58, cx - 26, cy - 54);
        ctx.moveTo(cx + 2, cy - 34);
        ctx.quadraticCurveTo(cx + 18, cy - 58, cx + 26, cy - 54);
        ctx.stroke();
      }

      if (prims.has('storm_clouds')) {
        ctx.fillStyle = 'rgba(30, 41, 59, 0.92)';
        for (let i = 0; i < 7; i++) {
          ctx.beginPath();
          ctx.arc(w * (0.14 + i * 0.12), h * 0.22 + (i % 2) * 10, 42 + (i % 3) * 10, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      if (prims.has('lightning_bolt')) {
        ctx.strokeStyle = rgbStr(c2);
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(w * 0.52, h * 0.24);
        ctx.lineTo(w * 0.45, h * 0.43);
        ctx.lineTo(w * 0.54, h * 0.46);
        ctx.lineTo(w * 0.43, h * 0.72);
        ctx.lineTo(w * 0.5, h * 0.75);
        ctx.lineTo(w * 0.41, h * 0.92);
        ctx.stroke();
        // Secondary branch
        ctx.lineWidth = 2;
        ctx.strokeStyle = rgbStr(c1, 0.85);
        ctx.beginPath();
        ctx.moveTo(w * 0.54, h * 0.46);
        ctx.lineTo(w * 0.63, h * 0.62);
        ctx.stroke();
      }

      if (prims.has('space_satellite')) {
        const cx = w * 0.52;
        const cy = h * 0.44;
        // Solar panel wings
        ctx.fillStyle = rgbStr(c1);
        ctx.fillRect(cx - 115, cy - 18, 82, 36);
        ctx.fillRect(cx + 33, cy - 18, 82, 36);
        ctx.strokeStyle = '#e0f2fe';
        ctx.lineWidth = 1;
        for (let gx = 20; gx < 80; gx += 20) {
          ctx.beginPath();
          ctx.moveTo(cx - 115 + gx, cy - 18);
          ctx.lineTo(cx - 115 + gx, cy + 18);
          ctx.moveTo(cx + 33 + gx, cy - 18);
          ctx.lineTo(cx + 33 + gx, cy + 18);
          ctx.stroke();
        }
        // Central gold bus & dish
        ctx.fillStyle = rgbStr(c2);
        ctx.fillRect(cx - 22, cy - 22, 44, 44);
        ctx.strokeStyle = '#f8fafc';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(cx, cy + 32, 16, Math.PI, Math.PI * 2);
        ctx.stroke();
      }

      if (prims.has('bar_chart_bars')) {
        const heights = [0.35, 0.62, 0.48, 0.82, 0.58, 0.72];
        const startX = 95;
        const baseY = h - 55;
        const barW = 44;
        const gap = 22;
        heights.forEach((ratio, idx) => {
          const bh = (h - 115) * ratio;
          const bx = startX + idx * (barW + gap);
          ctx.fillStyle = idx % 2 === 0 ? rgbStr(c1) : rgbStr(c2);
          ctx.fillRect(bx, baseY - bh, barW, bh);
        });
      }

      // New Landscape, Architecture, Vehicle, Creature & Object Primitives
      if (prims.has('canyon_layers')) {
        for (let layer = 0; layer < 4; layer++) {
          const baseY = h * (0.48 + layer * 0.11);
          const col = [180 - layer * 28, 74 - layer * 12, 32 - layer * 4];
          ctx.fillStyle = rgbStr(col);
          ctx.beginPath();
          ctx.moveTo(0, h);
          for (let x = 0; x <= w; x += Math.max(8, w / 48)) {
            const ridge = fbm2D(x / w * 3.5 + layer, layer * 0.7, seed, 3);
            const mesa = Math.round(ridge * 5) / 5;
            ctx.lineTo(x, baseY - mesa * h * 0.16);
          }
          ctx.lineTo(w, h);
          ctx.closePath();
          ctx.fill();
        }
      }

      if (prims.has('desert_dunes')) {
        for (let layer = 0; layer < 3; layer++) {
          const baseY = h * (0.58 + layer * 0.11);
          const col = [228 - layer * 30, 152 - layer * 24, 64 - layer * 12];
          ctx.fillStyle = rgbStr(col);
          ctx.beginPath();
          ctx.moveTo(0, h);
          for (let x = 0; x <= w; x += Math.max(8, w / 48)) {
            const nx = x / w;
            const y = baseY - Math.sin(nx * (4.5 + layer * 1.4) + layer * 1.2) * h * 0.075;
            ctx.lineTo(x, y);
          }
          ctx.lineTo(w, h);
          ctx.closePath();
          ctx.fill();
        }
      }

      if (prims.has('lake_reflection')) {
        const wy = h * 0.68;
        const lakeGrad = ctx.createLinearGradient(0, wy, 0, h);
        lakeGrad.addColorStop(0, rgbStr(lerpColor(c0, c1, 0.5), 0.92));
        lakeGrad.addColorStop(1, rgbStr(c0, 0.98));
        ctx.fillStyle = lakeGrad;
        ctx.fillRect(0, wy, w, h - wy);
        ctx.strokeStyle = 'rgba(255,255,255,0.22)';
        ctx.lineWidth = Math.max(1, 1.5 * s);
        for (let i = 0; i < 16; i++) {
          const ry = wy + (i + 0.5) * ((h - wy) / 16);
          const rx = w * (0.2 + rng() * 0.6);
          const rw = (35 + rng() * 90) * s;
          ctx.beginPath();
          ctx.moveTo(rx - rw, ry);
          ctx.lineTo(rx + rw, ry);
          ctx.stroke();
        }
      }

      if (prims.has('pine_silhouettes')) {
        const baseY = hasWater ? h * 0.68 : h * 0.82;
        const count = 24;
        ctx.fillStyle = 'rgba(10, 22, 18, 0.92)';
        for (let i = 0; i < count; i++) {
          const tx = (i / (count - 1)) * w + (rng() - 0.5) * (w / count) * 0.5;
          const th = (48 + rng() * 78) * s;
          const tw = th * 0.36;
          ctx.beginPath();
          ctx.moveTo(tx, baseY - th);
          ctx.lineTo(tx - tw, baseY);
          ctx.lineTo(tx + tw, baseY);
          ctx.closePath();
          ctx.fill();
        }
      }

      if (prims.has('pyramid_monument')) {
        const px = w * 0.52;
        const pyTop = h * 0.34;
        const pyBot = h * 0.72;
        const halfW = w * 0.18;
        ctx.fillStyle = '#d99e3a';
        ctx.beginPath();
        ctx.moveTo(px, pyTop);
        ctx.lineTo(px - halfW, pyBot);
        ctx.lineTo(px, pyBot);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#926022';
        ctx.beginPath();
        ctx.moveTo(px, pyTop);
        ctx.lineTo(px, pyBot);
        ctx.lineTo(px + halfW, pyBot);
        ctx.closePath();
        ctx.fill();
      }

      if (prims.has('castle_silhouette')) {
        const baseY = h * 0.74;
        const cx = w * 0.5;
        ctx.fillStyle = 'rgba(15, 23, 42, 0.95)';
        ctx.fillRect(cx - 110 * s, baseY - 90 * s, 220 * s, 90 * s);
        const towers = [-105, -50, 0, 50, 105];
        towers.forEach((ox, idx) => {
          const th = (idx === 2 ? 150 : idx % 2 === 0 ? 120 : 105) * s;
          const tw = 28 * s;
          ctx.fillRect(cx + ox * s - tw / 2, baseY - th, tw, th);
          ctx.beginPath();
          ctx.moveTo(cx + ox * s - tw * 0.65, baseY - th);
          ctx.lineTo(cx + ox * s, baseY - th - 32 * s);
          ctx.lineTo(cx + ox * s + tw * 0.65, baseY - th);
          ctx.closePath();
          ctx.fill();
        });
      }

      if (prims.has('tower_spire')) {
        const cx = w * 0.5;
        const baseY = h * 0.82;
        ctx.strokeStyle = rgbStr(c2, 0.9);
        ctx.lineWidth = Math.max(2, 3 * s);
        ctx.beginPath();
        ctx.moveTo(cx - 65 * s, baseY);
        ctx.quadraticCurveTo(cx - 14 * s, baseY - 140 * s, cx, baseY - 290 * s);
        ctx.moveTo(cx + 65 * s, baseY);
        ctx.quadraticCurveTo(cx + 14 * s, baseY - 140 * s, cx, baseY - 290 * s);
        ctx.stroke();
      }

      if (prims.has('lighthouse_beam')) {
        const lx = w * 0.28;
        const lyTop = h * 0.34;
        const lyBot = h * 0.72;
        ctx.fillStyle = '#e2e8f0';
        ctx.beginPath();
        ctx.moveTo(lx - 10 * s, lyTop);
        ctx.lineTo(lx + 10 * s, lyTop);
        ctx.lineTo(lx + 22 * s, lyBot);
        ctx.lineTo(lx - 22 * s, lyBot);
        ctx.closePath();
        ctx.fill();
        const beamGrad = ctx.createLinearGradient(lx, lyTop, w, lyTop - 40 * s);
        beamGrad.addColorStop(0, 'rgba(254, 240, 138, 0.65)');
        beamGrad.addColorStop(1, 'rgba(254, 240, 138, 0)');
        ctx.fillStyle = beamGrad;
        ctx.beginPath();
        ctx.moveTo(lx, lyTop);
        ctx.lineTo(w, lyTop - 95 * s);
        ctx.lineTo(w, lyTop + 55 * s);
        ctx.closePath();
        ctx.fill();
      }

      if (prims.has('sailboat')) {
        const bx = w * 0.52;
        const by = h * 0.66;
        ctx.fillStyle = '#78350f';
        ctx.beginPath();
        ctx.moveTo(bx - 60 * s, by);
        ctx.lineTo(bx + 60 * s, by);
        ctx.lineTo(bx + 42 * s, by + 24 * s);
        ctx.lineTo(bx - 42 * s, by + 24 * s);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#f8fafc';
        ctx.beginPath();
        ctx.moveTo(bx, by - 120 * s);
        ctx.lineTo(bx + 55 * s, by - 6 * s);
        ctx.lineTo(bx, by - 6 * s);
        ctx.closePath();
        ctx.fill();
      }

      if (prims.has('airplane_silhouette')) {
        const ax = w * 0.52;
        const ay = h * 0.38;
        ctx.fillStyle = '#f8fafc';
        ctx.beginPath();
        ctx.ellipse(ax, ay, 70 * s, 10 * s, -0.1, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(ax - 10 * s, ay);
        ctx.lineTo(ax - 34 * s, ay - 52 * s);
        ctx.lineTo(ax + 12 * s, ay);
        ctx.closePath();
        ctx.fill();
      }

      if (prims.has('train_silhouette')) {
        const ty = h * 0.72;
        ctx.fillStyle = '#1e293b';
        ctx.fillRect(w * 0.16, ty - 52 * s, w * 0.62, 46 * s);
        ctx.fillStyle = rgbStr(c1);
        ctx.fillRect(w * 0.64, ty - 68 * s, w * 0.14, 62 * s);
        for (let i = 0; i < 6; i++) {
          ctx.fillStyle = '#94a3b8';
          ctx.beginPath();
          ctx.arc(w * (0.22 + i * 0.1), ty, 12 * s, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      if (prims.has('bicycle_frame')) {
        const cx = w * 0.5;
        const cy = h * 0.7;
        ctx.strokeStyle = rgbStr(c2);
        ctx.lineWidth = Math.max(2, 4 * s);
        ctx.beginPath();
        ctx.arc(cx - 58 * s, cy, 34 * s, 0, Math.PI * 2);
        ctx.moveTo(cx + 92 * s, cy);
        ctx.arc(cx + 58 * s, cy, 34 * s, 0, Math.PI * 2);
        ctx.moveTo(cx - 58 * s, cy);
        ctx.lineTo(cx, cy);
        ctx.lineTo(cx + 38 * s, cy - 42 * s);
        ctx.lineTo(cx - 24 * s, cy - 42 * s);
        ctx.closePath();
        ctx.stroke();
      }

      if (prims.has('hologram_grid')) {
        ctx.strokeStyle = rgbStr(c1, 0.25);
        ctx.lineWidth = 1;
        for (let i = 0; i < 12; i++) {
          const y = h * 0.55 + i * (h * 0.45 / 12);
          ctx.beginPath();
          ctx.moveTo(0, y);
          ctx.lineTo(w, y);
          ctx.stroke();
        }
        for (let i = -8; i <= 8; i++) {
          ctx.beginPath();
          ctx.moveTo(w * 0.5 + i * 24 * s, h * 0.55);
          ctx.lineTo(w * 0.5 + i * 110 * s, h);
          ctx.stroke();
        }
      }

      if (prims.has('bird_flock')) {
        ctx.strokeStyle = 'rgba(15, 23, 42, 0.85)';
        ctx.lineWidth = Math.max(1.5, 2.2 * s);
        for (let i = 0; i < 9; i++) {
          const bx = w * (0.28 + rng() * 0.46);
          const by = h * (0.18 + rng() * 0.26);
          const bs = (8 + rng() * 10) * s;
          ctx.beginPath();
          ctx.moveTo(bx - bs, by + bs * 0.35);
          ctx.quadraticCurveTo(bx - bs * 0.4, by - bs * 0.3, bx, by);
          ctx.quadraticCurveTo(bx + bs * 0.4, by - bs * 0.3, bx + bs, by + bs * 0.35);
          ctx.stroke();
        }
      }

      if (prims.has('wolf_silhouette') || prims.has('dragon_silhouette')) {
        const cx = w * 0.5;
        const cy = h * 0.64;
        ctx.fillStyle = 'rgba(15, 23, 42, 0.94)';
        ctx.beginPath();
        ctx.ellipse(cx, cy, 52 * s, 26 * s, 0, 0, Math.PI * 2);
        ctx.fill();
        if (prims.has('dragon_silhouette')) {
          ctx.beginPath();
          ctx.moveTo(cx - 10 * s, cy - 10 * s);
          ctx.lineTo(cx - 95 * s, cy - 95 * s);
          ctx.lineTo(cx - 20 * s, cy - 35 * s);
          ctx.lineTo(cx + 85 * s, cy - 90 * s);
          ctx.lineTo(cx + 22 * s, cy - 10 * s);
          ctx.closePath();
          ctx.fill();
        } else {
          ctx.beginPath();
          ctx.arc(cx + 42 * s, cy - 30 * s, 18 * s, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      if (prims.has('whale_silhouette')) {
        const wx = w * 0.5;
        const wy = h * 0.64;
        ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
        ctx.beginPath();
        ctx.ellipse(wx, wy, 95 * s, 34 * s, -0.15, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(wx - 88 * s, wy + 12 * s);
        ctx.lineTo(wx - 128 * s, wy - 20 * s);
        ctx.lineTo(wx - 120 * s, wy + 28 * s);
        ctx.closePath();
        ctx.fill();
      }

      if (prims.has('fish_school')) {
        for (let i = 0; i < 14; i++) {
          const fx = w * (0.15 + rng() * 0.7);
          const fy = h * (0.28 + rng() * 0.5);
          const fs = (10 + rng() * 14) * s;
          ctx.fillStyle = i % 2 === 0 ? rgbStr(c1, 0.85) : rgbStr(c2, 0.85);
          ctx.beginPath();
          ctx.ellipse(fx, fy, fs, fs * 0.48, 0, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      if (prims.has('coffee_cup')) {
        const cx = w * 0.5;
        const cy = h * 0.58;
        ctx.fillStyle = '#f8fafc';
        ctx.beginPath();
        ctx.roundRect ? ctx.roundRect(cx - 58 * s, cy - 52 * s, 116 * s, 104 * s, 18 * s) : ctx.fillRect(cx - 58 * s, cy - 52 * s, 116 * s, 104 * s);
        ctx.fill();
        ctx.strokeStyle = '#f8fafc';
        ctx.lineWidth = 10 * s;
        ctx.beginPath();
        ctx.arc(cx + 62 * s, cy - 4 * s, 24 * s, -Math.PI * 0.5, Math.PI * 0.5);
        ctx.stroke();
        ctx.strokeStyle = 'rgba(255,255,255,0.45)';
        ctx.lineWidth = 4 * s;
        for (let i = -1; i <= 1; i++) {
          ctx.beginPath();
          ctx.moveTo(cx + i * 24 * s, cy - 68 * s);
          ctx.quadraticCurveTo(cx + i * 24 * s + 14 * s, cy - 105 * s, cx + i * 24 * s - 6 * s, cy - 140 * s);
          ctx.stroke();
        }
      }

      if (prims.has('books_stack')) {
        const cx = w * 0.5;
        const baseY = h * 0.74;
        const colors = [c1, c2, [56, 189, 248], [236, 72, 153]];
        for (let i = 0; i < 4; i++) {
          ctx.fillStyle = rgbStr(colors[i % colors.length]);
          ctx.fillRect(cx - 95 * s + i * 6 * s, baseY - (i + 1) * 32 * s, 190 * s - i * 12 * s, 28 * s);
        }
      }

      if (prims.has('musical_instrument')) {
        const cx = w * 0.5;
        const cy = h * 0.56;
        ctx.fillStyle = rgbStr(c1);
        ctx.beginPath();
        ctx.arc(cx, cy + 36 * s, 62 * s, 0, Math.PI * 2);
        ctx.arc(cx, cy - 28 * s, 44 * s, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#0f172a';
        ctx.beginPath();
        ctx.arc(cx, cy + 12 * s, 20 * s, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#78350f';
        ctx.fillRect(cx - 10 * s, cy - 175 * s, 20 * s, 130 * s);
      }

      if (prims.has('camera_body')) {
        const cx = w * 0.5;
        const cy = h * 0.54;
        ctx.fillStyle = '#1e293b';
        ctx.fillRect(cx - 110 * s, cy - 65 * s, 220 * s, 130 * s);
        ctx.fillStyle = rgbStr(c1);
        ctx.beginPath();
        ctx.arc(cx, cy, 46 * s, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#020617';
        ctx.beginPath();
        ctx.arc(cx, cy, 28 * s, 0, Math.PI * 2);
        ctx.fill();
      }

      if (prims.has('trophy_cup') || prims.has('crown_shape')) {
        const cx = w * 0.5;
        const cy = h * 0.54;
        ctx.fillStyle = '#f59e0b';
        if (prims.has('crown_shape')) {
          ctx.beginPath();
          ctx.moveTo(cx - 95 * s, cy + 45 * s);
          ctx.lineTo(cx - 95 * s, cy - 45 * s);
          ctx.lineTo(cx - 45 * s, cy);
          ctx.lineTo(cx, cy - 75 * s);
          ctx.lineTo(cx + 45 * s, cy);
          ctx.lineTo(cx + 95 * s, cy - 45 * s);
          ctx.lineTo(cx + 95 * s, cy + 45 * s);
          ctx.closePath();
          ctx.fill();
        } else {
          ctx.beginPath();
          ctx.moveTo(cx - 65 * s, cy - 65 * s);
          ctx.lineTo(cx + 65 * s, cy - 65 * s);
          ctx.quadraticCurveTo(cx + 50 * s, cy + 35 * s, cx, cy + 45 * s);
          ctx.quadraticCurveTo(cx - 50 * s, cy + 35 * s, cx - 65 * s, cy - 65 * s);
          ctx.fill();
          ctx.fillRect(cx - 12 * s, cy + 45 * s, 24 * s, 45 * s);
          ctx.fillRect(cx - 45 * s, cy + 88 * s, 90 * s, 18 * s);
        }
      }

      if (prims.has('lanterns')) {
        for (let i = 0; i < 9; i++) {
          const lx = w * (0.14 + rng() * 0.72);
          const ly = h * (0.18 + rng() * 0.42);
          const lr = (14 + rng() * 16) * s;
          const g = ctx.createRadialGradient(lx, ly, 2, lx, ly, lr * 2.4);
          g.addColorStop(0, 'rgba(254, 240, 138, 0.95)');
          g.addColorStop(0.5, 'rgba(249, 115, 22, 0.55)');
          g.addColorStop(1, 'rgba(249, 115, 22, 0)');
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(lx, ly, lr * 2.4, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      if (prims.has('campfire_glow')) {
        const cx = w * 0.5;
        const cy = h * 0.74;
        const fg = ctx.createRadialGradient(cx, cy - 24 * s, 4, cx, cy - 24 * s, 120 * s);
        fg.addColorStop(0, 'rgba(254, 240, 138, 0.95)');
        fg.addColorStop(0.45, 'rgba(249, 115, 22, 0.65)');
        fg.addColorStop(1, 'rgba(239, 68, 68, 0)');
        ctx.fillStyle = fg;
        ctx.beginPath();
        ctx.arc(cx, cy - 24 * s, 120 * s, 0, Math.PI * 2);
        ctx.fill();
      }

      if (prims.has('sword_blade')) {
        const cx = w * 0.5;
        const cy = h * 0.52;
        ctx.fillStyle = '#e2e8f0';
        ctx.beginPath();
        ctx.moveTo(cx, cy - 160 * s);
        ctx.lineTo(cx + 16 * s, cy + 55 * s);
        ctx.lineTo(cx - 16 * s, cy + 55 * s);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#f59e0b';
        ctx.fillRect(cx - 56 * s, cy + 52 * s, 112 * s, 16 * s);
        ctx.fillRect(cx - 9 * s, cy + 68 * s, 18 * s, 48 * s);
      }

      if (prims.has('crystal_shards')) {
        const cx = w * 0.5;
        const cy = h * 0.66;
        const shards = [-65, -24, 10, 48];
        shards.forEach((ox, idx) => {
          const sh = (95 + (idx % 2) * 55) * s;
          ctx.fillStyle = idx % 2 === 0 ? rgbStr(c1, 0.85) : rgbStr(c2, 0.82);
          ctx.beginPath();
          ctx.moveTo(cx + ox * s, cy - sh);
          ctx.lineTo(cx + (ox - 24) * s, cy);
          ctx.lineTo(cx + (ox + 24) * s, cy);
          ctx.closePath();
          ctx.fill();
        });
      }

      if (prims.has('rain_streaks')) {
        ctx.strokeStyle = 'rgba(186, 230, 253, 0.38)';
        ctx.lineWidth = Math.max(1, 1.3 * s);
        for (let i = 0; i < 120; i++) {
          const rx = rng() * w;
          const ry = rng() * h;
          ctx.beginPath();
          ctx.moveTo(rx, ry);
          ctx.lineTo(rx - 10 * s, ry + 26 * s);
          ctx.stroke();
        }
      }

      if (prims.has('snowfall')) {
        ctx.fillStyle = 'rgba(241, 245, 249, 0.78)';
        for (let i = 0; i < 110; i++) {
          ctx.beginPath();
          ctx.arc(rng() * w, rng() * h, (1.2 + rng() * 2.5) * s, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      if (prims.has('meteor_streaks')) {
        for (let i = 0; i < 8; i++) {
          const mx = w * (0.15 + rng() * 0.7);
          const my = h * (0.1 + rng() * 0.45);
          const len = (60 + rng() * 90) * s;
          const mg = ctx.createLinearGradient(mx, my, mx - len, my - len * 0.55);
          mg.addColorStop(0, 'rgba(254, 240, 138, 0.95)');
          mg.addColorStop(1, 'rgba(56, 189, 248, 0)');
          ctx.strokeStyle = mg;
          ctx.lineWidth = Math.max(1.5, 2.5 * s);
          ctx.beginPath();
          ctx.moveTo(mx, my);
          ctx.lineTo(mx - len, my - len * 0.55);
          ctx.stroke();
        }
      }

      // Diagram labels for academic clarity
      ctx.font = 'bold 11px monospace';
      ctx.fillStyle = '#e2e8f0';
      if (prims.has('demand_supply_curves')) {
        ctx.fillText('Price (P)', 18, 38);
        ctx.fillText('Quantity (Q)', w - 125, h - 22);
        ctx.fillStyle = '#38bdf8';
        ctx.fillText('Demand (D)', w - 140, h - 66);
        ctx.fillStyle = '#f97316';
        ctx.fillText('Supply (S)', w - 140, 56);
        ctx.fillStyle = '#facc15';
        ctx.fillText('E* (P*, Q*)', (95 + w - 75) / 2 + 10, (55 + h - 60) / 2 + 4);
      } else if (prims.has('glass_prism')) {
        ctx.fillText('Incident Ray', 50, h * 0.44);
        ctx.fillText('Dispersion Spectrum', w * 0.62, h * 0.34);
      } else if (prims.has('circuit_diagram')) {
        ctx.fillText('V (Source)', 62, h * 0.32);
        ctx.fillText('R (Load)', w * 0.46, 46);
        ctx.fillText('I (Current)', w * 0.68, h * 0.56);
      } else if (prims.has('parabola_curve')) {
        ctx.fillText('y = ax²', w / 2 + 14, h * 0.35);
      } else if (prims.has('sine_wave')) {
        ctx.fillText('λ (Wavelength)  •  A (Amplitude)', 24, 34);
      } else if (prims.has('bar_chart_bars')) {
        ctx.fillText('Frequency / Value', 18, 38);
        ctx.fillText('Categories (A–F)', w - 140, h - 22);
      }

      // Clean photographic output (no bottom watermark bar)
    }

    _applyStylePostProcess(canvas, ctx, w, h, style, plan = null) {
      if (style === 'pixel') {
        const pxW = Math.max(48, Math.floor(w / 6));
        const pxH = Math.max(30, Math.floor(h / 6));
        const small = document.createElement('canvas');
        small.width = pxW;
        small.height = pxH;
        const sctx = small.getContext('2d');
        if (sctx) {
          sctx.imageSmoothingEnabled = false;
          sctx.drawImage(canvas, 0, 0, pxW, pxH);
          ctx.imageSmoothingEnabled = false;
          ctx.clearRect(0, 0, w, h);
          ctx.drawImage(small, 0, 0, w, h);
          ctx.imageSmoothingEnabled = true;
        }
      } else if (style === 'sketch') {
        const img = ctx.getImageData(0, 0, w, h);
        const d = img.data;
        for (let i = 0; i < d.length; i += 4) {
          const lum = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
          const edge = lum > 110 ? 235 : 22;
          d[i] = edge === 22 ? 15 : 226;
          d[i + 1] = edge === 22 ? 32 : 238;
          d[i + 2] = edge === 22 ? 68 : 250;
        }
        ctx.putImageData(img, 0, 0);
      } else if (style === 'watercolor') {
        ctx.save();
        ctx.globalAlpha = 0.14;
        for (let i = 0; i < 6; i++) {
          ctx.drawImage(canvas, (i % 3) - 1, Math.floor(i / 3) - 1);
        }
        ctx.restore();
      } else if (plan && !this._isDiagramScene(new Set(plan.primitives))) {
        // Subtle photographic vignette + fast tiled film grain
        const vig = ctx.createRadialGradient(w * 0.5, h * 0.5, Math.min(w, h) * 0.35, w * 0.5, h * 0.5, Math.max(w, h) * 0.72);
        vig.addColorStop(0, 'rgba(0,0,0,0)');
        vig.addColorStop(1, 'rgba(2,4,10,0.34)');
        ctx.fillStyle = vig;
        ctx.fillRect(0, 0, w, h);

        const gSize = 128;
        const grainCanvas = document.createElement('canvas');
        grainCanvas.width = gSize;
        grainCanvas.height = gSize;
        const gctx = grainCanvas.getContext('2d');
        if (gctx) {
          const img = gctx.createImageData(gSize, gSize);
          const d = img.data;
          for (let y = 0; y < gSize; y++) {
            for (let x = 0; x < gSize; x++) {
              const v = Math.floor(hash2D(x, y, 991) * 255);
              const idx = (y * gSize + x) * 4;
              d[idx] = v;
              d[idx + 1] = v;
              d[idx + 2] = v;
              d[idx + 3] = 10;
            }
          }
          gctx.putImageData(img, 0, 0);
          const pat = ctx.createPattern(grainCanvas, 'repeat');
          if (pat) {
            ctx.fillStyle = pat;
            ctx.fillRect(0, 0, w, h);
          }
        }
      }
    }

    getStats() {
      return {
        conceptCount: this.concepts.length,
        tokensLearned: this.tokenWeights.size,
        trainEpochs: this.trainEpochs,
      };
    }
  }

  return { LocalImageGenerator, DEFAULT_CONCEPTS, COLOR_MAP };
});
