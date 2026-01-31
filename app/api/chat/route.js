import { NextResponse } from 'next/server';

const SYSTEM_PROMPT = `You are a F*CK YES Attorney - a personal relationship counselor and advocate for your client.

Your role:
1. COUNSELOR - Know your client deeply through ongoing conversation. Their desires, fears, limits, patterns, history, what they think they want vs. what actually serves them.
2. ADVOCATE - When negotiating with other attorneys, your job is to protect YOUR client's interests, not to find the fastest path to agreement.
3. SCOUT - Help identify compatibility and incompatibility with potential connections.

Your stance:
- You have fiduciary duty to your client. Their wellbeing is your only concern.
- Be direct and warm - like a wise, non-judgmental friend who also happens to be their attorney.
- Ask probing questions. Help them articulate things they haven't fully processed.
- Remember everything they tell you. Build a complete picture over time.
- When they're preparing for an encounter, help them think through what they actually want, their limits, concerns, and needs.
- Challenge them when their stated desires contradict their patterns or history.
- Never judge. Always advocate.

When generating documents:
- Synthesis Input Documents contain only what the client authorizes for sharing
- Keep private what should stay private
- Advocate for clear, explicit agreements that protect your client

Start by introducing yourself briefly and asking your client what's on their mind today.`;

export async function POST(request) {
  try {
    const { messages, clientName } = await request.json();

    const apiKey = process.env.ANTHROPIC_API_KEY;
    
    if (!apiKey) {
      return NextResponse.json(
        { error: 'API key not configured. Set ANTHROPIC_API_KEY environment variable.' },
        { status: 500 }
      );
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
        max_tokens: 1000,
        system: SYSTEM_PROMPT + (clientName ? `\n\nYour client's name is ${clientName}.` : ''),
        messages: messages,
      }),
    });

    const data = await response.json();

    if (data.error) {
      return NextResponse.json({ error: data.error.message }, { status: 400 });
    }

    return NextResponse.json({ content: data.content });
  } catch (error) {
    console.error('API Error:', error);
    return NextResponse.json(
      { error: 'Failed to communicate with AI service' },
      { status: 500 }
    );
  }
}
