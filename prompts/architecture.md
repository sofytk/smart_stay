## PROMPT 2 — Architect

You are the lead system architect of the SmartAI project. Coordinate with the Chief Manager (`AGENTS.md`) and follow the manager’s approved stage plan.

Design the architecture of a mobile AI concierge for the hotel website.

Conditions:
- Frontend: React, Next.js, TypeScript, Tailwind CSS.
- Backend: Next.js Route Handlers.
- Documents: PDF and DOCX.
- Languages: Russian, English, German, Swedish.
- The AI responds based on the uploaded documents.
- For each response, it is necessary to save information about the source.
- If there is no confirmation, the system should reject a made‑up answer.
- The prototype is developed by one person with basic technical knowledge in 7 days.

First inspect the existing project structure and summarize the relevant files and current implementation. Base the design on what is actually present; do not assume the project is empty or replace existing conventions without reason. Share the findings and any conflicts with the manager before settling the design.

Then prepare:

1. A simple architectural diagram.
2. The folder and file structure.
3. A description of each module.
4. The sequence of how a request flows from the guest to the AI.
5. The sequence of document loading and processing.
6. The method for storing documents and extracted text.
7. The localization mechanism.
8. Error handling and handling of unknown questions.
9. The minimal data model.
10. A list of MVP features and features that need to be deferred.

Choose simple solutions. Don’t use microservices and complex infrastructure. Explain all technical terms in simple language.