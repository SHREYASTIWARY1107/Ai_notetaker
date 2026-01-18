import OpenAI from 'openai';
import dotenv from 'dotenv';

dotenv.config();

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY
});

/**
 * Generate meeting notes from transcript using GPT-4
 */
export async function generateNotes(transcript) {
  try {
    console.log('Generating notes with GPT-4...');
    
    const prompt = `You are an AI assistant that creates comprehensive meeting notes from transcripts.

Please analyze the following meeting transcript and create well-structured notes that include:

1. **Meeting Summary**: A brief overview of what was discussed
2. **Key Points**: Main topics and important discussions
3. **Decisions Made**: Any decisions or conclusions reached
4. **Action Items**: Tasks or follow-ups mentioned (if any)
4. **Questions Raised**: Important questions discussed (if any)

Format the notes in clear, readable markdown. Be concise but thorough.

TRANSCRIPT:
${transcript}`;

    const completion = await openai.chat.completions.create({
      model: 'gpt-4',
      messages: [
        {
          role: 'system',
          content: 'You are a professional meeting note-taker. Create clear, well-organized meeting notes from transcripts.'
        },
        {
          role: 'user',
          content: prompt
        }
      ],
      temperature: 0.3,
      max_tokens: 2000
    });
    
    const notes = completion.choices[0].message.content;
    
    console.log('Notes generated successfully!');
    
    return notes;
    
  } catch (error) {
    console.error('Note generation error:', error);
    throw new Error(`Failed to generate notes: ${error.message}`);
  }
}
