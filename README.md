# FlowPilot ✈️ — Production Conversational Flow Engine

**FlowPilot** is a production-grade conversational AI web application designed for lead qualification. Unlike generic chatbots that can easily hallucinate, lose track of goals, or derail, FlowPilot uses a **deterministic state machine (Flow Engine)** as the absolute controller of the conversation. 

Google's **Gemini 3.5 API** is utilized strictly as an intelligent utility for prompt copywriting, intent classification, entity extraction, and resolving out-of-flow inquiries. The Flow Engine remains the final source of truth for conversational state, collected variable validation, and structural routing.

---

## 🏗️ Architectural Overview

To ensure extreme predictability, safety, and natural conversational cadence, FlowPilot separates concerns modularly:

```
                  ┌──────────────────────────────┐
                  │      React App (Vite)        │
                  │  (Indigo Cream Modernism UI) │
                  └──────────────┬───────────────┘
                                 │ HTTP POST /api/chat
                                 ▼
                  ┌──────────────────────────────┐
                  │    Express API Router        │
                  │   (In-Memory Session Store)  │
                  └──────────────┬───────────────┘
                                 │
                        ┌────────┴────────┐
                        ▼                 ▼
          ┌────────────────────────┐   ┌────────────────────────┐
          │   Flow Engine (JSON)   │   │     Gemini Service     │
          │ (Prompt/Condition/Coll)│   │ (Extract/Classify/Q&A) │
          └────────────────────────┘   └────────────────────────┘
```

1. **Flow Engine (`flowEngine.ts` & `flowData.ts`)**: Manages session state and progress. Iterates over a deterministic directed graph:
   - **Prompt Node**: Merges variables into brackets templates (e.g., `{{company}}`) and asks Gemini to rephrase statements organically based on chat history.
   - **Condition Node**: Evaluates user input via intent classification to split into multiple logical conversation branches (e.g., Interested vs. Not Interested, Confirmation Success vs. Correction).
   - **Collect Node**: Gathers client-side data. Instead of raw text logging, it utilizes Gemini to extract structured, standardized entity values.
2. **Gemini Service (`geminiWrapper.ts`)**: Serves four specific tasks:
   - **Natural Language Generation**: Creates friendly, contextual, and dynamic prompt rephrasings.
   - **Intent Classification**: Classifies statements into branching choices (e.g., `yes`, `no`, `unclear`).
   - **Entity Extraction**: Isolates specific details (e.g., name, company name, email) from conversational user messages.
   - **Out-of-Flow Handling**: Provides precise answers to off-topic or informational user questions (e.g., *"What is Voice AI?"*), and seamlessly routes back to the current node without losing flow.
3. **Session State & Variable Store (`types.ts`)**: Safely stores in-memory user sessions, progress percentages, active variables, and history on the server-side to guarantee seamless flow resumption.

---

## 📋 Lead Qualification Flow Blueprint (15-20 Nodes)

FlowPilot implements a production-ready, highly granular 24-node lead qualification system supporting complex branches and variable captures:

1. **Greeting & Verification Branch**
   - **`node-1`** (Prompt): Greets the user, asks if they are interested in custom AI conversational systems.
   - **`node-2`** (Condition): Classifies response into `yes` (continues), `no` (routes to `node-exit-no`), or `unclear` (repeats question with polite rephrasing).
2. **Product Selection & Context**
   - **`node-3` & `node-4`** (Prompt & Collect): Displays product options (**AI Agents, Chatbots, Voice AI, Automation**) and extracts product choice as `product`.
   - **`node-5` & `node-6`** (Prompt & Collect): Gathers and extracts company name as `company`.
3. **Company & Market Demographics**
   - **`node-7` & `node-8`** (Prompt & Collect): Asks and extracts team size (e.g., *Under 10, 10-50, 50-250, 250+*) as `teamSize`.
   - **`node-9` & `node-10`** (Prompt & Collect): Asks and extracts industry sector as `industry` (substitutes `{{company}}` in prompt).
4. **Operational Pain Points & Finance**
   - **`node-11` & `node-12`** (Prompt & Collect): Inquires about current challenges with `{{product}}` and extracts challenges as `challenges`.
   - **`node-13` & `node-14`** (Prompt & Collect): Asks and extracts approximate annual budget as `budget`.
5. **Timeline & Scheduling**
   - **`node-15` & `node-16`** (Prompt & Collect): Captures deployment urgency (e.g., *Immediately, 1-3 months, 3-6 months*) as `timeline`.
   - **`node-17` & `node-18`** (Prompt & Collect): Offers a live 15-minute demo and extracts preferred day/date as `demoDate`.
6. **Lead Contact Registration**
   - **`node-19` & `node-20`** (Prompt & Collect): Gathers and extracts user's clean full name as `name`.
   - **`node-21` & `node-22`** (Prompt & Collect): Gathers and extracts business email address as `email` (substitutes `{{name}}` in prompt).
7. **Lead Summary & Intelligent Correction Loop**
   - **`node-23`** (Prompt): Displays a detailed lead summary showing all collected variables in a clean markdown table.
   - **`node-24`** (Condition): Checks if the details are correct.
     - **Yes**: Transitions to `node-confirm-yes` (registers profile, details final next steps, and moves to completion).
     - **No**: Activates the **Intelligent Correction Loop**.

---

## 🔄 Dynamic Correction Loop & Out-of-Flow Q&A

### 1. Intelligent Correction Loop
If the user states that a field is incorrect on the summary page (e.g., *"My company name is actually Acme Corp, not Acme"* or *"The email is incorrect"*):
* **Direct Correction**: Gemini parses the correction, matches it to the target variable (`company`), and extracts the corrected value (`Acme Corp`). The Flow Engine updates the variable store directly, alerts the user, and immediately regenerates and redisplays the summary, keeping them in the loop.
* **Targeted Back-Routing**: If the user says *"The budget is wrong"*, Gemini identifies the target variable (`budget`). The Flow Engine routes the flow back to the budget prompt (**`node-13`**), records a `correctionField` flag, captures the corrected input on the next response, and immediately hops straight back to the summary (**`node-23`**), skipping all intermediate nodes.
* **Open Correction Prompt**: If the user rejects the summary with no details, they are routed to **`node-confirm-no`** to specify what is wrong before resuming.

### 2. Out-of-Flow Question Handling (Seamless Interjections)
If the user asks an off-topic/informational question at *any* point in the conversation (e.g., *"What is Voice AI?"* or *"Why should I use chatbots?"*):
1. Gemini detects that the input is an out-of-flow query and generates a helpful, concise 1-2 sentence response.
2. The Flow Engine records the answer in the conversation history.
3. The Flow Engine then automatically re-prompts the user for the current node's question, ensuring the conversation flows seamlessly without resetting state or losing previous answers.

---

## 🚀 Running the Applet

### 1. Configure Secrets
Ensure your Gemini API Key is configured inside your environment:
```env
# .env.example
GEMINI_API_KEY=
```

### 2. Install and Dev
```bash
npm install
npm run dev
```

### 3. Verification & Testing
To ensure the flow system compile rules and unit tests pass cleanly:
```bash
npm run test
npm run lint
```
