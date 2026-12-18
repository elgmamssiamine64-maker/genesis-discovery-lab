# GENESIS Discovery Lab

A deployable starter for a cautious AI-assisted research ideation tool.

## What is included
- Mobile-friendly web interface.
- English, Arabic, Moroccan Darija, and French interface translations.
- Server-side OpenAI Responses API integration.
- API key is read only from the server environment; it is never placed in browser code.
- Basic request-size limits, per-IP rate limiting, and a health endpoint.

## Important limitations
This is a starter application, not a verified scientific discovery engine. It does not search scientific literature, verify novelty, or prove hypotheses. AI output can be wrong and must be checked against reliable sources and qualified experts.

## Run it
Requires Node.js 20 or newer.

1. Upload this project to a hosting provider that supports Node.js.
2. Set the server environment variables:
   - `OPENAI_API_KEY`: secret API key created and stored by the account owner.
   - `OPENAI_MODEL`: a model name currently supported by the OpenAI API for the Responses endpoint.
3. Install dependencies with `npm install`.
4. Start with `npm start`.
5. Check `/health`.

Do not paste API keys into chat, commit them to source control, or put them in browser JavaScript. API usage may be billed separately from a ChatGPT subscription. Account creation, billing, and deployment may require an adult account holder and their supervision.

## Before public launch
Add proper authentication, persistent abuse protection, privacy policy, data retention controls, monitoring, and security review. This starter does not store research questions in a database.
