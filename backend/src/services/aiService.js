/**
 * AI Recommendation Service
 * Hybrid engine: rule-based (default) + OpenAI GPT-4 Vision (if API key provided).
 * Switch via AI_ENGINE env var: 'rule-based' or 'openai'
 */

const logger = require('../utils/logger');

// ─── Design Style Rules ──────────────────────────────────────────────────────
const DESIGN_STYLES = {
  modern: {
    name: 'Modern Minimalist',
    description: 'Clean lines, neutral palette, and functional furniture that eliminates clutter.',
    colorPalette: [
      { name: 'Cloud White', hex: '#F5F5F0' },
      { name: 'Warm Gray', hex: '#9E9E9E' },
      { name: 'Charcoal', hex: '#333333' },
      { name: 'Accent Gold', hex: '#C9A84C' },
    ],
    furniture: ['Low-profile sofa in neutral tones', 'Floating shelves', 'Glass dining table',
                'Platform bed frame', 'Minimalist desk', 'Pendant lighting'],
    lighting: ['Recessed LED downlights', 'Statement pendant over dining area', 'Under-cabinet LED strips'],
    flooring: ['Large-format porcelain tiles', 'Polished concrete', 'Light oak hardwood'],
    paint: ['Benjamin Moore White Dove', 'Sherwin-Williams Agreeable Gray', 'Pure White SW 7005'],
    budgetMultiplier: 1.2,
  },
  scandinavian: {
    name: 'Scandinavian',
    description: 'Hygge-inspired warmth with natural materials, light wood, and cozy textiles.',
    colorPalette: [
      { name: 'Snow White', hex: '#FAFAFA' },
      { name: 'Birch Beige', hex: '#E8DCC8' },
      { name: 'Forest Green', hex: '#4A7C59' },
      { name: 'Dusty Blue', hex: '#7EA7C4' },
    ],
    furniture: ['Rounded wood dining chairs', 'Natural linen sofa', 'Rattan accent chairs',
                'Pine bed frame', 'Wool throw blankets', 'Sheepskin rugs'],
    lighting: ['Fabric drum shades', 'Wooden table lamps', 'Candle holders'],
    flooring: ['Light blonde hardwood', 'Natural fiber rugs (jute/sisal)', 'White-washed oak'],
    paint: ['IKEA Inspired Off-White', 'Dusty Rose', 'Sage Green'],
    budgetMultiplier: 1.0,
  },
  industrial: {
    name: 'Industrial',
    description: 'Raw materials, exposed architecture, and warehouse-inspired aesthetic.',
    colorPalette: [
      { name: 'Raw Steel', hex: '#708090' },
      { name: 'Brick Red', hex: '#8B3A3A' },
      { name: 'Aged Copper', hex: '#B87333' },
      { name: 'Matte Black', hex: '#212121' },
    ],
    furniture: ['Leather Chesterfield sofa', 'Metal-and-wood coffee table', 'Bar-height dining set',
                'Iron bed frame', 'Open steel shelving', 'Factory-style pendant lights'],
    lighting: ['Edison bulb pendants', 'Exposed filament strips', 'Matte black wall sconces'],
    flooring: ['Polished concrete', 'Dark walnut planks', 'Reclaimed wood', 'Brushed metal tiles'],
    paint: ['Charcoal Gray', 'Deep Navy', 'Raw Umber', 'Brick Red'],
    budgetMultiplier: 1.1,
  },
  bohemian: {
    name: 'Bohemian',
    description: 'Eclectic, layered, and globally inspired with rich textures and vibrant colors.',
    colorPalette: [
      { name: 'Terracotta', hex: '#C87941' },
      { name: 'Jewel Teal', hex: '#008080' },
      { name: 'Marigold', hex: '#FCA04E' },
      { name: 'Plum', hex: '#8B5C8B' },
    ],
    furniture: ['Floor cushions and poufs', 'Rattan peacock chair', 'Vintage Moroccan rug',
                'Macramé wall hangings', 'Canopy bed with sheer draping', 'Eclectic side tables'],
    lighting: ['Wicker pendant lamps', 'Moroccan lanterns', 'String fairy lights', 'Tassel lampshades'],
    flooring: ['Layered area rugs', 'Terracotta tiles', 'Patterned encaustic cement'],
    paint: ['Warm Terracotta', 'Dusty Mauve', 'Burnt Sienna', 'Sage'],
    budgetMultiplier: 0.9,
  },
  contemporary: {
    name: 'Contemporary',
    description: 'Current trends blended with comfort — the best of today\'s design sensibilities.',
    colorPalette: [
      { name: 'Warm White', hex: '#F8F6F0' },
      { name: 'Taupe', hex: '#B5A89A' },
      { name: 'Slate Blue', hex: '#6B8CAE' },
      { name: 'Champagne', hex: '#F7E7CE' },
    ],
    furniture: ['Curved sectional sofa', 'Velvet accent chairs', 'Marble coffee table',
                'Upholstered platform bed', 'Floating TV unit', 'Brass accent pieces'],
    lighting: ['Sculptural floor lamps', 'Dimmable chandeliers', 'Backlit mirrors'],
    flooring: ['Wide-plank engineered wood', 'Large-format marble-look porcelain', 'Herringbone parquet'],
    paint: ['Warm Beige', 'Dusty Sage', 'Blush Pink', 'Navy Accent Wall'],
    budgetMultiplier: 1.15,
  },
};

// ─── Room Budget Baselines (USD) ──────────────────────────────────────────────
const ROOM_BUDGETS = {
  'Living Room':  { min: 5000,  max: 25000 },
  'Bedroom':      { min: 4000,  max: 18000 },
  'Kitchen':      { min: 8000,  max: 40000 },
  'Bathroom':     { min: 3000,  max: 15000 },
  'Office':       { min: 2000,  max: 12000 },
  'Dining Room':  { min: 3000,  max: 15000 },
  'default':      { min: 3000,  max: 15000 },
};

/**
 * Rule-based recommendation engine.
 * @param {Object} params
 * @param {string} params.roomType - e.g. 'Living Room'
 * @param {string} params.stylePreference - e.g. 'modern'
 * @param {string} params.budgetRange - e.g. '$5000-$10000'
 * @param {string} params.notes - User notes about the room
 */
const generateRuleBasedRecommendations = (params) => {
  const { roomType = 'Living Room', stylePreference = 'contemporary', budgetRange, notes } = params;

  // Pick style — default to contemporary
  const styleKey = Object.keys(DESIGN_STYLES).find(
    (k) => k === stylePreference?.toLowerCase()
  ) || 'contemporary';
  const style = DESIGN_STYLES[styleKey];

  // Budget calculation
  const budgetBase = ROOM_BUDGETS[roomType] || ROOM_BUDGETS.default;
  const estimatedBudget = Math.round(
    ((budgetBase.min + budgetBase.max) / 2) * style.budgetMultiplier
  );

  const budgetBreakdown = {
    furniture: Math.round(estimatedBudget * 0.45),
    lighting: Math.round(estimatedBudget * 0.10),
    flooring: Math.round(estimatedBudget * 0.20),
    paint: Math.round(estimatedBudget * 0.05),
    decor: Math.round(estimatedBudget * 0.10),
    labor: Math.round(estimatedBudget * 0.10),
  };

  return {
    styleName: style.name,
    styleDescription: style.description,
    colorPalette: style.colorPalette,
    furnitureSuggestions: style.furniture.map((item, i) => ({
      id: i + 1,
      name: item,
      priority: i < 3 ? 'essential' : 'optional',
      estimatedCost: Math.round((estimatedBudget * 0.45) / style.furniture.length),
    })),
    lightingSuggestions: style.lighting,
    flooringSuggestions: style.flooring,
    paintSuggestions: style.paint,
    estimatedBudget,
    budgetBreakdown,
    timelineWeeks: roomType === 'Kitchen' ? 8 : roomType === 'Bathroom' ? 6 : 4,
    aiEngineUsed: 'rule-based',
    confidenceScore: 0.78,
    roomType,
    notes: notes || '',
  };
};

/**
 * OpenAI GPT-4 Vision recommendation engine.
 * Only called when OPENAI_API_KEY is configured and AI_ENGINE=openai.
 */
const generateOpenAIRecommendations = async (params, imageUrls = []) => {
  const OpenAI = require('openai');
  const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

  const imageMessages = imageUrls.slice(0, 3).map((url) => ({
    type: 'image_url',
    image_url: { url, detail: 'high' },
  }));

  const prompt = `You are an expert interior designer AI. Analyze the provided room image(s) and user preferences to generate detailed design recommendations.

User Preferences:
- Room Type: ${params.roomType || 'Not specified'}
- Style Preference: ${params.stylePreference || 'Not specified'}
- Budget Range: ${params.budgetRange || 'Not specified'}
- Additional Notes: ${params.notes || 'None'}

Respond ONLY with a valid JSON object matching this exact structure:
{
  "styleName": "string",
  "styleDescription": "string",
  "colorPalette": [{"name": "string", "hex": "#XXXXXX"}],
  "furnitureSuggestions": [{"id": 1, "name": "string", "priority": "essential|optional", "estimatedCost": 0}],
  "lightingSuggestions": ["string"],
  "flooringSuggestions": ["string"],
  "paintSuggestions": ["string"],
  "estimatedBudget": 0,
  "budgetBreakdown": {"furniture": 0, "lighting": 0, "flooring": 0, "paint": 0, "decor": 0, "labor": 0},
  "timelineWeeks": 0,
  "roomAnalysis": "string - describe what you see in the room",
  "keyImprovements": ["string"],
  "confidenceScore": 0.95
}`;

  const response = await openai.chat.completions.create({
    model: 'gpt-4o',
    messages: [
      {
        role: 'user',
        content: [
          { type: 'text', text: prompt },
          ...imageMessages,
        ],
      },
    ],
    max_tokens: 2000,
    response_format: { type: 'json_object' },
  });

  const result = JSON.parse(response.choices[0].message.content);
  return { ...result, aiEngineUsed: 'openai-gpt4o', roomType: params.roomType };
};

/**
 * Main entry point — selects engine based on environment variable.
 */
const generateRecommendations = async (params, imageUrls = []) => {
  const engine = process.env.AI_ENGINE || 'rule-based';

  if (engine === 'openai' && process.env.OPENAI_API_KEY) {
    try {
      logger.info('Using OpenAI GPT-4 Vision for recommendations');
      return await generateOpenAIRecommendations(params, imageUrls);
    } catch (error) {
      logger.error('OpenAI recommendation failed, falling back to rule-based:', error.message);
      return generateRuleBasedRecommendations(params);
    }
  }

  logger.info('Using rule-based recommendation engine');
  return generateRuleBasedRecommendations(params);
};

module.exports = {
  generateRecommendations,
  generateRuleBasedRecommendations,
  generateOpenAIRecommendations,
  DESIGN_STYLES,
  ROOM_BUDGETS,
};
