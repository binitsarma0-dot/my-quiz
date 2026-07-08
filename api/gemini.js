const { GoogleGenerativeAI } = require("@google/generative-ai");

module.exports = async (req, res) => {
  // Set CORS headers
  res.setHeader('Access-Control-Allow-Credentials', true);
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,OPTIONS,PATCH,DELETE,POST,PUT');
  res.setHeader(
    'Access-Control-Allow-Headers',
    'X-CSRF-Token, X-Requested-With, Accept, Accept-Version, Content-Length, Content-MD5, Content-Type, Date, X-Api-Version'
  );

  if (req.method === 'OPTIONS') {
    res.status(200).end();
    return;
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method Not Allowed' });
  }

  const { notes, count, difficulty, type } = req.body;

  if (!notes || notes.trim() === '') {
    return res.status(400).json({ error: 'Notes are required' });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return res.status(500).json({ error: 'Gemini API key is not configured in Vercel environment variables' });
  }

  const genAI = new GoogleGenerativeAI(apiKey);
  const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });

  const prompt = `
    Generate a quiz based on the following notes:
    ---
    ${notes}
    ---
    Requirements:
    - Number of questions: ${count || 10}
    - Difficulty: ${difficulty || 'Medium'}
    - Question Type: ${type || 'Mixed'}
    - Language: Same as the input notes.
    
    Return ONLY a valid JSON object with the following structure:
    {
      "questions": [
        {
          "question": "The question text",
          "options": ["Option A", "Option B", "Option C", "Option D"],
          "correct": 0, // Index of the correct option (0-3)
          "explanation": "Brief explanation of why this answer is correct"
        }
      ]
    }
    
    Ensure the JSON is perfectly formatted and contains no extra text or markdown blocks.
  `;

  let retryCount = 0;
  const maxRetries = 3;

  while (retryCount < maxRetries) {
    try {
      const result = await model.generateContent(prompt);
      const response = await result.response;
      let text = response.text();
      
      // Clean up potential markdown formatting
      text = text.replace(/```json/g, '').replace(/```/g, '').trim();
      
      const quizData = JSON.parse(text);
      
      if (!quizData.questions || !Array.isArray(quizData.questions)) {
        throw new Error('Invalid response format from Gemini');
      }

      return res.status(200).json(quizData);
    } catch (error) {
      console.error(`Attempt ${retryCount + 1} failed:`, error);
      retryCount++;
      if (retryCount === maxRetries) {
        return res.status(500).json({ 
          error: 'Failed to generate quiz after multiple attempts', 
          details: error.message 
        });
      }
      // Small delay before retry
      await new Promise(resolve => setTimeout(resolve, 1000));
    }
  }
};
