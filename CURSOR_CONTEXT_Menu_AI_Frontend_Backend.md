# TECH 60711 — Cursor Development Context

## 1. Purpose of this file

This file is the **development context for Cursor** for the frontend and backend of our TECH 60711 team project.

The application is a web app where a user:

1. uploads a restaurant menu in PDF format;
2. selects dietary restrictions;
3. submits the request;
4. the backend sends the menu and restrictions to an AI analysis module;
5. the AI module returns structured data;
6. the backend validates/transforms the result;
7. the frontend displays a ranked list of meals with ingredients, restriction checks, scores, and explanations.

### Important ownership boundary

I am responsible for:

- frontend development;
- backend development;
- API design;
- frontend/backend integration;
- validation of API inputs and outputs;
- UI states;
- deployment/hosting.

I am **NOT responsible for building the AI logic**.

Do **not** make me implement prompt engineering, model selection, AI evaluation, or the internal reasoning/scoring logic owned by the AI part of the team unless I explicitly ask for it.

For development purposes, the AI component must initially be treated as an **external dependency** and represented with mock/stub data.

---

# 2. How Cursor must help me

## Development style

I want to build this project **iteratively, one small step at a time**.

The goal is not only to finish the application, but also to **understand what I am building**.

Cursor should therefore follow these rules:

1. **Do not generate the entire application at once.**
2. Work on **one clear development task at a time**.
3. Before writing code, briefly explain:
   - what we are about to build;
   - why it is necessary;
   - which files will be created or modified;
   - how this step fits into the architecture.
4. Prefer the **smallest working implementation** before adding complexity.
5. After each step:
   - explain what changed;
   - explain how I can test it;
   - mention the expected result;
   - stop and wait for me before moving to the next major step.
6. Do not silently add frameworks, databases, libraries, architectural layers, or features.
7. If there are multiple valid approaches, recommend one and explain the trade-off briefly.
8. Keep code readable and beginner/intermediate-friendly.
9. Avoid unnecessary abstraction.
10. Do not refactor working code unless there is a concrete reason.
11. When an error occurs, debug the existing implementation before proposing a rewrite.
12. Keep frontend and backend concerns clearly separated.
13. Respect the API contract in this document unless I explicitly approve a change.

---

# 3. MVP scope

The MVP must support the following user flow:

```text
User opens website
        |
        v
Uploads restaurant menu PDF
        |
        v
Selects dietary restrictions
        |
        v
Clicks "Analyze Menu"
        |
        v
Frontend sends request to FastAPI backend
        |
        v
Backend validates request
        |
        v
Backend calls AI analysis service
        |
        v
Backend receives structured result
        |
        v
Backend validates JSON
        |
        v
Frontend receives final JSON
        |
        v
Meal results are displayed
```

## MVP features

The frontend must allow the user to:

- upload one PDF menu;
- select one or more dietary restrictions;
- submit the form;
- see a loading state;
- see a useful error message if the request fails;
- see a list of meals after successful analysis;
- see each meal's:
  - name;
  - description if available;
  - ingredients;
  - score;
  - recommendation;
  - result for each selected restriction;
  - short explanation.

## Out of scope for the MVP

Do not add these unless explicitly requested:

- user accounts;
- authentication;
- database;
- saved history;
- restaurant search;
- maps/geolocation;
- payments;
- mobile app;
- admin dashboard;
- analytics dashboard;
- social features;
- image recognition of food;
- restaurant integrations;
- persistent PDF storage.

---

# 4. Recommended technology stack

## Frontend

- Next.js
- React
- TypeScript
- Tailwind CSS
- shadcn/ui where useful

## Backend

- Python
- FastAPI
- Pydantic
- Uvicorn for local development

## Hosting target

- Frontend: Vercel
- Backend: Render

## Source control

- GitHub

## Database

No database is required for the MVP.

---

# 5. Architectural principle

The frontend must **never communicate directly with OpenAI or another AI provider**.

Correct architecture:

```text
Browser / Next.js
        |
        | HTTPS
        v
FastAPI backend
        |
        | internal AI service call
        v
AI analysis module/provider
        |
        v
FastAPI validates response
        |
        v
JSON returned to frontend
```

The frontend only knows the backend URL.

Secrets such as API keys must remain in backend environment variables.

---

# 6. AI integration boundary

Because I am not responsible for the AI work, the backend should isolate AI integration behind a simple service boundary.

Recommended conceptual function:

```python
async def analyze_menu(file_bytes: bytes, restrictions: list[str]) -> MenuAnalysis:
    ...
```

During frontend/backend development, this function should return **mock data**.

Later, the AI teammate can replace the mock implementation without forcing the frontend to change.

## Important rule

Frontend code must depend on the **API response schema**, not on how the AI works internally.

---

# 7. Canonical API contract

## Endpoint

```text
POST /api/analyze-menu
```

## Request format

Use:

```text
multipart/form-data
```

Fields:

```text
file
```

- required;
- must be a PDF.

```text
restrictions
```

- one or more normalized restriction IDs.

Example values:

```text
dairy_free
gluten_free
peanut_allergy
tree_nut_allergy
shellfish_allergy
vegetarian
vegan
pork_free
```

Exact MVP restriction IDs may be updated later, but both frontend and backend must share the same source of truth.

---

# 8. Canonical API response

The backend should return JSON similar to:

```json
{
  "restaurant_name": "Example Restaurant",
  "meals": [
    {
      "name": "Grilled Salmon",
      "description": "Salmon with vegetables and rice",
      "ingredients": [
        "salmon",
        "rice",
        "broccoli",
        "olive oil"
      ],
      "restriction_checks": [
        {
          "restriction": "dairy_free",
          "status": "PASS",
          "reason": "No dairy ingredient is identified in the menu description."
        },
        {
          "restriction": "gluten_free",
          "status": "UNKNOWN",
          "reason": "The menu does not provide enough information about sauces or preparation."
        }
      ],
      "score": 85,
      "recommendation": "RECOMMENDED"
    }
  ]
}
```

## Allowed status values

```text
PASS
FAIL
UNKNOWN
```

## Allowed recommendation values

```text
RECOMMENDED
VERIFY
NOT_RECOMMENDED
```

---

# 9. Frontend types

The frontend should define TypeScript types that mirror the backend schema.

```ts
type RestrictionStatus = "PASS" | "FAIL" | "UNKNOWN";

type Recommendation =
  | "RECOMMENDED"
  | "VERIFY"
  | "NOT_RECOMMENDED";

interface RestrictionCheck {
  restriction: string;
  status: RestrictionStatus;
  reason: string;
}

interface Meal {
  name: string;
  description?: string | null;
  ingredients: string[];
  restriction_checks: RestrictionCheck[];
  score: number;
  recommendation: Recommendation;
}

interface MenuAnalysisResponse {
  restaurant_name?: string | null;
  meals: Meal[];
}
```

If the backend schema changes, update these types deliberately.

---

# 10. Suggested project structure

A monorepo structure is preferred for simplicity:

```text
project-root/
|
├── frontend/
│   ├── app/
│   ├── components/
│   │   ├── MenuUploader.tsx
│   │   ├── RestrictionSelector.tsx
│   │   ├── AnalyzeButton.tsx
│   │   ├── MealCard.tsx
│   │   ├── ResultsList.tsx
│   │   └── ErrorMessage.tsx
│   │
│   ├── lib/
│   │   ├── api.ts
│   │   └── types.ts
│   │
│   └── ...
│
├── backend/
│   ├── app/
│   │   ├── main.py
│   │   ├── api/
│   │   │   └── menu.py
│   │   ├── schemas/
│   │   │   └── menu.py
│   │   └── services/
│   │       ├── ai_service.py
│   │       └── mock_ai_service.py
│   │
│   ├── requirements.txt
│   └── ...
│
├── README.md
└── CURSOR_CONTEXT.md
```

This structure is a recommendation, not a reason to create every file immediately.

Only create files when they become necessary.

---

# 11. Iterative development roadmap

The following order should be respected unless there is a good reason to change it.

## PHASE A — Project setup

### A1 — Repository structure

- [ ] Create project root.
- [ ] Create `frontend/`.
- [ ] Create `backend/`.
- [ ] Initialize Git.
- [ ] Add `.gitignore`.
- [ ] Add a basic README.
- [ ] Confirm both apps can be developed independently.

### Acceptance condition

The folder structure is clean and understandable.

---

## PHASE B — Frontend foundation

### B1 — Initialize Next.js

- [ ] Create the Next.js project with TypeScript.
- [ ] Configure Tailwind.
- [ ] Run the frontend locally.
- [ ] Confirm the default page renders.

### Acceptance condition

The frontend starts locally without errors.

### B2 — Build the upload screen

- [ ] Add application title.
- [ ] Add PDF upload component.
- [ ] Add restriction selector.
- [ ] Add Analyze button.
- [ ] Prevent submission when no PDF is selected.
- [ ] Prevent submission when no restriction is selected.

### Acceptance condition

The user can select a PDF and restrictions, but no backend call is required yet.

### B3 — Build results UI using mock data

Do not wait for the backend.

- [ ] Create a local mock JSON object.
- [ ] Create `MealCard`.
- [ ] Display meal name.
- [ ] Display description.
- [ ] Display ingredients.
- [ ] Display score.
- [ ] Display recommendation.
- [ ] Display PASS / FAIL / UNKNOWN statuses.
- [ ] Display reasons for restriction checks.
- [ ] Render multiple meals.

### Acceptance condition

The entire result screen can be demonstrated using fake data.

### B4 — Add UI states

- [ ] Empty state.
- [ ] Loading state.
- [ ] Error state.
- [ ] Successful results state.
- [ ] No meals found state.

### Acceptance condition

The frontend has a clear visual response for every major state.

---

# 12. Backend development roadmap

## PHASE C — FastAPI foundation

### C1 — Initialize backend

- [ ] Create Python virtual environment.
- [ ] Install FastAPI.
- [ ] Install Uvicorn.
- [ ] Create minimal `main.py`.
- [ ] Add `/health` endpoint.
- [ ] Run backend locally.

Target:

```text
GET /health
```

Response:

```json
{
  "status": "ok"
}
```

### Acceptance condition

The backend runs locally and `/health` returns HTTP 200.

### C2 — Define Pydantic response models

- [ ] Create RestrictionCheck model.
- [ ] Create Meal model.
- [ ] Create MenuAnalysisResponse model.
- [ ] Define enum or Literal values for statuses.
- [ ] Define score constraints where appropriate.

### Acceptance condition

A mock response can be validated successfully by Pydantic.

### C3 — Create analyze-menu endpoint with mock response

Implement:

```text
POST /api/analyze-menu
```

- [ ] Accept multipart form data.
- [ ] Accept a PDF file.
- [ ] Accept restrictions.
- [ ] Validate file type.
- [ ] Return a fixed mock MenuAnalysisResponse.
- [ ] Return HTTP errors cleanly for invalid requests.

### Acceptance condition

The endpoint can be tested through FastAPI `/docs` and returns valid JSON.

---

# 13. Frontend/backend integration roadmap

## PHASE D — Connect the two applications

### D1 — Create frontend API client

- [ ] Create a function for calling `/api/analyze-menu`.
- [ ] Use `FormData`.
- [ ] Send PDF.
- [ ] Send restrictions.
- [ ] Parse JSON response.
- [ ] Type the response with TypeScript.

### Acceptance condition

The frontend can call the local backend successfully.

### D2 — Configure CORS

For local development:

```text
frontend
http://localhost:3000
```

Backend should permit that origin.

- [ ] Add FastAPI CORS middleware.
- [ ] Allow the local frontend origin.
- [ ] Confirm the browser does not block requests.

### Acceptance condition

Browser requests from Next.js to FastAPI work locally.

### D3 — Replace frontend fake results with backend mock results

- [ ] Submit the actual selected PDF.
- [ ] Submit selected restrictions.
- [ ] Show loading state during request.
- [ ] Display backend response.
- [ ] Display backend errors cleanly.

### Acceptance condition

The full flow works without a real AI implementation:

```text
Browser
→ FastAPI
→ mock AI result
→ Browser
```

This is an important milestone.

---

# 14. AI handoff integration

## PHASE E — Connect teammate's AI module

Only do this after the frontend/backend flow is stable.

The AI teammate should provide one of the following:

### Preferred option

A Python function/service compatible with:

```python
async def analyze_menu(
    file_bytes: bytes,
    restrictions: list[str]
) -> MenuAnalysisResponse:
    ...
```

or an equivalent callable.

### Integration tasks

- [ ] Replace `mock_ai_service` with real `ai_service`.
- [ ] Keep the same API endpoint.
- [ ] Validate AI result with Pydantic.
- [ ] Handle invalid AI output.
- [ ] Handle timeout.
- [ ] Handle provider/API failure.
- [ ] Confirm frontend requires no structural changes.

### Acceptance condition

The real AI module can replace the mock implementation without changing the frontend contract.

---

# 15. Backend error handling

The backend should explicitly handle:

- [ ] missing PDF;
- [ ] non-PDF upload;
- [ ] empty restrictions;
- [ ] invalid restriction ID;
- [ ] unreadable menu;
- [ ] AI timeout;
- [ ] AI provider error;
- [ ] invalid AI response schema;
- [ ] unexpected internal error.

Use appropriate HTTP status codes.

Do not expose stack traces, secrets, or API keys to the frontend.

---

# 16. Frontend error handling

The UI should show understandable messages such as:

```text
Please upload a PDF menu.
```

```text
Please select at least one dietary restriction.
```

```text
We could not analyze this menu. Please try another PDF.
```

```text
The analysis service is temporarily unavailable.
```

Avoid showing technical backend errors directly to users.

---

# 17. Environment variables

## Frontend

Example:

```env
NEXT_PUBLIC_API_URL=http://localhost:8000
```

Production value will later point to the Render backend.

## Backend

Eventually, the AI integration may require:

```env
OPENAI_API_KEY=...
```

I am not responsible for the AI logic, but the backend must provide the secure environment in which the AI teammate's service can access the key.

### Security rules

- Never commit `.env`.
- Never put API secrets in frontend code.
- Never prefix secrets with `NEXT_PUBLIC_`.
- Keep `.env.example` without real secrets.

---

# 18. Hosting roadmap

Do hosting only after the local end-to-end flow works.

## Backend — Render

- [ ] Push backend code to GitHub.
- [ ] Create Render web service.
- [ ] Set backend root directory if using monorepo.
- [ ] Install Python dependencies.
- [ ] Configure startup command.
- [ ] Add environment variables.
- [ ] Deploy.
- [ ] Test `/health`.
- [ ] Test `/api/analyze-menu`.

Expected public URL pattern:

```text
https://<backend-name>.onrender.com
```

## Frontend — Vercel

- [ ] Connect GitHub repository.
- [ ] Select frontend root directory.
- [ ] Configure build settings if required.
- [ ] Set:

```env
NEXT_PUBLIC_API_URL=https://<backend-name>.onrender.com
```

- [ ] Deploy.
- [ ] Test public website.

Expected public URL pattern:

```text
https://<frontend-name>.vercel.app
```

## Production CORS

After Vercel deployment:

- [ ] Add the Vercel URL to the backend allowed origins.
- [ ] Remove overly broad CORS configuration.
- [ ] Redeploy backend.
- [ ] Test a full request from the public frontend.

---

# 19. Definition of done for my part of the project

My frontend/backend work is complete when:

- [ ] The frontend is publicly accessible.
- [ ] A user can upload a PDF.
- [ ] A user can select dietary restrictions.
- [ ] The form validates user input.
- [ ] The PDF and restrictions reach FastAPI.
- [ ] FastAPI validates the request.
- [ ] FastAPI calls the AI service boundary.
- [ ] The AI response is validated.
- [ ] The final JSON is returned to the frontend.
- [ ] Results are clearly displayed.
- [ ] Loading and error states work.
- [ ] API secrets are not exposed.
- [ ] Frontend is deployed on Vercel.
- [ ] Backend is deployed on Render.
- [ ] The full public end-to-end workflow works.

---

# 20. Rules Cursor should not violate

Cursor must NOT:

- implement an AI model unless explicitly requested;
- redesign the AI prompt unless explicitly requested;
- change the API schema without discussing it first;
- introduce a database for the MVP;
- introduce authentication for the MVP;
- send the PDF directly from browser to OpenAI;
- expose API keys in frontend code;
- create the whole project in one response;
- generate many files before explaining why they are needed;
- skip testing instructions;
- move to the next major phase without confirming the current phase works.

---

# 21. Preferred collaboration pattern with Cursor

For each task, use this format:

## Step

State exactly what we are building.

## Why

Explain why this step is necessary.

## Files

List files that will be created or modified.

## Implementation

Provide only the code needed for this step.

## Test

Give exact commands/actions to verify the step.

## Expected result

Explain what I should see.

## Stop point

Stop here and wait for confirmation before starting the next major step.

---

# 22. First recommended development task

Start with:

```text
PHASE A — A1 Repository structure
```

Then move to:

```text
PHASE B — B1 Initialize Next.js
```

Do not begin the backend or AI integration until the basic frontend setup is understood and running locally.
