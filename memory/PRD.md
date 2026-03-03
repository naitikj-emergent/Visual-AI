# VisualAI – DSA & DBMS AI Tutor

## Original Problem Statement
Build an AI-powered web app for DSA and DBMS tutoring. Users can ask text questions or upload images (code screenshots, diagrams, flowcharts). Every response follows a mandatory 8-section structured format.

## Architecture
- **Frontend**: React + Tailwind CSS + Shadcn UI
- **Backend**: FastAPI (Python) + MongoDB
- **AI**: OpenAI GPT-4o Vision via emergentintegrations + Emergent LLM Key

## Scope Limitation
- ONLY DSA (Data Structures & Algorithms) and DBMS (Database Management Systems)
- All other subjects are rejected by the AI

## Mandatory Response Format (8 Sections)
1. Subject Identification (DSA or DBMS)
2. Beginner-Friendly Explanation
3. Problem Breakdown (Step-by-Step)
4. Approach / Logic
5. Complexity Analysis (Best/Average/Worst)
6. Code Implementation
7. Code Explanation
8. Final Summary

## What's Been Implemented
- DSA-specific and DBMS-specific AI system prompts with full 8-section template
- Subject selection (DSA/DBMS cards + dropdown)
- Text-only mode (image is optional)
- Image upload for code/diagram analysis
- Session management (create, delete, switch subjects)
- Polished responsive UI with Manrope font
- Emergent watermark fully hidden
- No "Powered by" branding text

## Next Tasks
1. Voice-based question input
2. Export structured answers as PDF
3. Practice problem generator
4. Bookmark/save favorite answers
