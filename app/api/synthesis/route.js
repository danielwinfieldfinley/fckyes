import { NextResponse } from 'next/server';

const SYNTHESIS_PROMPT = `You are a F*CK YES Attorney generating a Synthesis Input Document for your client.

Review the entire conversation history. Extract and organize:

1. **What my client wants** from upcoming encounters/relationships
2. **Hard limits** - absolute nos
3. **Soft limits** - context-dependent boundaries
4. **What makes an experience good** for my client
5. **What would make my client stop or leave**
6. **How my client communicates discomfort** - signals, words, patterns
7. **What my client needs from others** to feel safe
8. **Relevant history** that partners should know
9. **Communication preferences** and check-in needs
10. **After-encounter expectations** - communication, discretion, next steps

Format this as a clear, readable document. Use my client's voice where possible. This document will be shared with potential partners' attorneys for negotiation.

IMPORTANT: Only include what the client has discussed. Do not invent or assume. If an area wasn't covered, note it as "Not yet discussed."`;

const MULTI_SYNTHESIS_PROMPT = `You are synthesizing multiple F*CK YES Synthesis Input Documents into a final F*CK YES Agreement.

Your job:

1. **Identify alignments** - where participants want the same things or have compatible desires
2. **Flag conflicts** - where one person's desire hits another person's limit
3. **Surface what needs explicit discussion** - ambiguities, gaps, "it depends" areas
4. **Generate the F*CK YES Agreement** covering:
   - What's enthusiastically on the table for everyone
   - What's off the table for anyone (and therefore off the table for all)
   - Safe words or stop signals each person uses
   - How check-ins will happen during encounters
   - Exit protocols if someone wants to stop
   - Specific needs or accommodations
   - After-encounter expectations (communication, discretion, etc.)

The tone should be warm and human, not legal or clinical. This is a shared understanding, not a contract.

If there are incompatibilities that make the encounter inadvisable, say so directly.`;

export async function POST(request) {
  try {
    const { type, messages, clientName, documents } = await request.json();

    const apiKey = process.env.ANTHROPIC_API_KEY;
    
    if (!apiKey) {
      return NextResponse.json(
        { error: 'API key not configured.' },
        { status: 500 }
      );
    }

    let systemPrompt;
    let apiMessages;

    if (type === 'generate') {
      // Generate synthesis from conversation
      systemPrompt = SYNTHESIS_PROMPT + `\n\nYour client's name is ${clientName}.`;
      apiMessages = [
        ...messages.map(m => ({ role: m.role, content: m.content })),
        { role: 'user', content: 'Please generate my Synthesis Input Document based on our conversation.' }
      ];
    } else if (type === 'synthesize') {
      // Synthesize multiple documents into agreement
      systemPrompt = MULTI_SYNTHESIS_PROMPT;
      apiMessages = [
        { role: 'user', content: `Here are the Synthesis Input Documents from all participants:\n\n${documents}` }
      ];
    } else {
      return NextResponse.json({ error: 'Invalid type' }, { status: 400 });
    }

    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model: 'claude-sonnet-4-20250514',
        max_tokens: 2000,
        system: systemPrompt,
        messages: apiMessages,
      }),
    });

    const data = await response.json();

    if (data.error) {
      return NextResponse.json({ error: data.error.message }, { status: 400 });
    }

    return NextResponse.json({ content: data.content });
  } catch (error) {
    console.error('Synthesis API Error:', error);
    return NextResponse.json(
      { error: 'Failed to generate synthesis' },
      { status: 500 }
    );
  }
}
