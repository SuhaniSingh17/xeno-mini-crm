# Xeno Mini CRM — Campaign Copilot

An AI-native Mini CRM that helps brands intelligently reach their shoppers.

## Features

- **Dashboard** — live stats, revenue charts, recent campaign activity
- **Customers** — searchable/filterable shopper database with segment tags
- **Segments** — rule-based audience builder with AI-generated segments
- **Campaigns** — create, send, and track campaigns across WhatsApp/Email/SMS
- **Analytics** — delivery rate, open rate, click rate, revenue attribution charts
- **AI Copilot** — describe your campaign in plain English → AI builds the segment + message

## Tech Stack

- React + Vite
- Tailwind CSS
- Recharts (data visualisation)
- React Router
- Anthropic Claude API (claude-sonnet-4-20250514)

## Setup

```bash
npm install
cp .env.example .env
# Add your Anthropic API key to .env
npm run dev
```

## AI Copilot

The Copilot works in two modes:
- **Demo mode** (no API key): smart pre-built responses for common campaign intents
- **Live mode** (with API key): fully powered by Claude — understands any natural language campaign request

## Architecture

```
Frontend (React) ←→ CRM Backend (Node/Express) ←→ Channel Service (stub)
                              ↕
                      Anthropic Claude API
```

The channel service simulates delivery asynchronously — it receives a send request, waits a random delay, then POSTs a callback to the CRM receipt endpoint with a simulated outcome (delivered/opened/clicked/failed).
