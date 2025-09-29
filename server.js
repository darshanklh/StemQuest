require('dotenv').config();
const express = require('express');
const path = require('path');
const fetch = require('node-fetch');

const app = express();
const port = 3001;

// Serve static files from the 'public' folder
app.use(express.static(path.join(__dirname, 'public')));
// Middleware to parse large JSON payloads (for image data)
app.use(express.json({ limit: '10mb' }));

// --- API Endpoint for generating quizzes ---
app.post('/generate-quiz', async (req, res) => {
    const { transcript, title } = req.body;
    const HF_API_TOKEN = process.env.HF_API_TOKEN;

    const prompt = `
    Based on the following transcript, generate a 5-question multiple-choice quiz.
    TRANSCRIPT: """${transcript}"""
    Your entire response MUST be a single, valid JSON object. The JSON must have a "title" key (use this title: "${title}") and a "questions" key (an array of 5 question objects). Each question object must have "q" (question), "o" (array of 4 options), and "a" (0-indexed correct answer).`;

    try {
        const response = await fetch(
            "https://api-inference.huggingface.co/models/google/flan-t5-large",
            {
                method: 'POST',
                headers: {
                    "Authorization": `Bearer ${HF_API_TOKEN}`,
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({ inputs: prompt }),
            }
        );

        if (!response.ok) {
            throw new Error(`Hugging Face API error: ${response.statusText}`);
        }

        const result = await response.json();
        res.json(result); // Send the result back to the frontend

    } catch (error) {
        console.error("Error in /generate-quiz:", error);
        res.status(500).json({ error: 'Failed to generate quiz.' });
    }
});


// --- API Endpoint for verifying images ---
app.post('/verify-image', async (req, res) => {
    const { image } = req.body; // Expecting a base64 string
    const HF_API_TOKEN = process.env.HF_API_TOKEN;

    if (!image) {
        return res.status(400).json({ error: 'No image data provided.' });
    }
    
    // Convert base64 string to binary buffer
    const imageBuffer = Buffer.from(image, 'base64');

    try {
        const response = await fetch(
            "https://api-inference.huggingface.co/models/openai/clip-vit-large-patch14?candidate_labels=photo of a plant or sapling,not a plant",
            {
                method: 'POST',
                headers: {
                    "Authorization": `Bearer ${HF_API_TOKEN}`,
                    "Content-Type": "image/jpeg",
                },
                body: imageBuffer,
            }
        );
        
        if (!response.ok) {
            throw new Error(`Hugging Face API error: ${response.statusText}`);
        }

        const result = await response.json();
        res.json(result); // Send the result back to the frontend

    } catch (error) {
        console.error("Error in /verify-image:", error);
        res.status(500).json({ error: 'Failed to verify image.' });
    }
});


app.listen(port, () => {
    console.log(`EcoQuest server listening on http://localhost:${port}`);
});