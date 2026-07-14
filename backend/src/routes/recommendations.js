const express = require('express');
const router = express.Router();
const { executeQuery } = require('../config/db');
const { authenticate } = require('../middleware/auth');
const { uploadSingleImage } = require('../middleware/upload');
const logger = require('../utils/logger');

/**
 * GET /api/recommendations
 * Get AI/rule-based design recommendations for the user
 */
router.get('/', authenticate, async (req, res) => {
  try {
    // Rule-based recommendations: return featured portfolios and top-rated designers
    let recommendations = [];
    try {
      const result = await executeQuery(
        `SELECT TOP 10 p.*, u.name as designer_name
         FROM Portfolios p
         JOIN Designers d ON p.designer_id = d.id
         JOIN Users u ON d.user_id = u.id
         WHERE p.is_featured = 1
         ORDER BY p.created_at DESC`,
        {}
      );
      recommendations = result.recordset || [];
    } catch (e) {
      // table doesn't exist
    }
    res.json({ success: true, recommendations });
  } catch (error) {
    logger.error('Error fetching recommendations:', error);
    res.json({ success: true, recommendations: [] });
  }
});

/**
 * POST /api/recommendations/generate
 * Generate design recommendations based on user preferences
 */
router.post('/generate', authenticate, async (req, res) => {
  try {
    const { room_type, style_preference, budget } = req.body;
    // Rule-based engine response
    const suggestions = [
      { type: 'color_palette', value: 'Warm neutrals (beige, cream, terracotta)', reason: 'Creates cozy atmosphere' },
      { type: 'furniture_style', value: style_preference || 'Contemporary', reason: 'Matches your selected style' },
      { type: 'lighting', value: 'Layered warm lighting', reason: 'Enhances room ambiance' },
      { type: 'budget_tip', value: `Estimated budget: $${budget || '5000-10000'}`, reason: 'Based on room type and style' },
    ];
    res.json({ success: true, recommendations: suggestions });
  } catch (error) {
    logger.error('Error generating recommendations:', error);
    res.status(500).json({ success: false, message: 'Failed to generate recommendations' });
  }
});

/**
 * POST /api/recommendations/analyze
 * Simulated AI Style Match Engine
 * Receives an image and room_type, returns design suggestions based on the simulated photo analysis.
 */
router.post('/analyze', uploadSingleImage('room_image', 'ai-analysis'), async (req, res) => {
  try {
    const { room_type } = req.body;
    const uploadedFile = req.uploadedFile;
    
    if (!uploadedFile) {
      return res.status(400).json({ success: false, message: 'No image uploaded' });
    }

    // Simulated AI engine logic (since we don't have an active OpenAI API key)
    // In a real app, we would send the image URL to an LLM Vision model here.
    
    const styleThemes = {
      'Living Room': { style: 'Modern Minimalism', colors: ['#F5F5DC', '#2F4F4F', '#D3D3D3'], furniture: 'Low-profile sofas, glass coffee tables', lighting: 'Recessed LED and arched floor lamps', text: 'Based on the spatial layout in your photo, a modern minimalist style will maximize the natural light and make the room feel larger.' },
      'Bedroom': { style: 'Cozy Scandinavian', colors: ['#FFF8DC', '#E6E6FA', '#8FBC8F'], furniture: 'Platform bed with wooden textures, soft rugs', lighting: 'Warm pendant lights and bedside sconces', text: 'The image shows great potential for a Scandinavian retreat. Incorporating light woods and pastel tones will enhance the relaxing vibe.' },
      'Kitchen': { style: 'Industrial Chic', colors: ['#000000', '#A9A9A9', '#B22222'], furniture: 'Metal bar stools, exposed wood shelving', lighting: 'Edison bulb pendants', text: 'Your kitchen structure suits an industrial chic look perfectly. The exposed brick or concrete textures visible in similar spaces pair well with matte black fixtures.' },
      'Home Office': { style: 'Contemporary Focus', colors: ['#4682B4', '#FFFFFF', '#696969'], furniture: 'Ergonomic mesh chairs, minimalist desk', lighting: 'Task lighting with adjustable temperature', text: 'For a productive environment, we suggest a contemporary layout that minimizes distractions while maintaining a professional aesthetic.' },
      'Bathroom': { style: 'Spa Retreat', colors: ['#E0FFFF', '#F0FFF0', '#C0C0C0'], furniture: 'Floating vanity, bamboo accents', lighting: 'Soft backlit mirrors', text: 'Transforming this space into a spa-like retreat is achievable with the right moisture-resistant materials and calming color palette.' },
      'Dining Room': { style: 'Mid-Century Modern', colors: ['#CD853F', '#556B2F', '#FFD700'], furniture: 'Tapered leg wooden table, upholstered chairs', lighting: 'Statement brass chandelier', text: 'A Mid-Century modern approach will give your dining area a timeless, sophisticated look that is perfect for entertaining.' }
    };

    const recommendation = styleThemes[room_type] || styleThemes['Living Room'];

    // Return the mock AI result
    res.json({
      success: true,
      data: {
        imageUrl: uploadedFile.url,
        analysis: recommendation.text,
        suggestedStyle: recommendation.style,
        colorPalette: recommendation.colors,
        furnitureSuggestions: recommendation.furniture,
        lightingSuggestions: recommendation.lighting,
        confidenceScore: Math.floor(Math.random() * (99 - 85 + 1)) + 85 // random between 85 and 99
      }
    });

  } catch (error) {
    logger.error('Error analyzing image:', error);
    res.status(500).json({ success: false, message: 'Failed to analyze image' });
  }
});

module.exports = router;
