# Smart AI Assistant Panel 🚀

A premium, feature-packed Chrome MV3 Extension featuring a persistent productivity Side Panel backed by an integrated Java Servlet control backend. It streamlines your web browsing experience with AI-like capabilities, voice controls, built-in widgets, and custom navigation search routes.

---

## 🌟 Key Features

### 1. 🎤 Voice Commands & TTS (Text-to-Speech)
- Speak your commands naturally! Built-in Speech-to-Text listens to your requests and routes them directly.
- The assistant speaks back to you using advanced in-browser Text-to-Speech (TTS).
- Uses a secure **Microphone Tab Proxy** (Content Script API) to request audio capture rights contextually without invading user privacy or failing on extension-isolated pages.

### 2. 📋 Smart Clipboard Tracker
- Keeps a persistent local history of all text snippets copied while browsing.
- Easily re-copy or remove old items with single-click dashboard buttons.
- Features a secure web fallback for normal browser page execution.

### 3. 📝 Persistent Auto-Saving Notes
- Keep track of important thoughts, links, and snippets.
- Integrated quick notepad area that auto-saves directly to your local storage in real-time.

### 4. 🎯 To-Do Checklist Manager
- Standard checklist UI to add, mark-done, and clear tasks.
- Can be operated completely hands-free via chat command routing (e.g. `add task Code README file` or `delete task 1`).

### 5. 🧮 Multi-Modal Calculator
- Complete interactive visual calculator on the dashboard.
- Evaluates written/spoken natural language expressions (e.g., `calculate 5 times 20` or `what is 10 plus 15`).

### 6. 🔍 Smart Search Routing & Shortcuts
- Instantly query target services straight from the input bar:
  - `search youtube for <query>`
  - `search amazon for <query>`
  - `search wikipedia for <query>`
  - `search for <query>` (Fallback to Google Search)

### 7. 🎨 Night-Mode / Dark Mode Injector
- Directly toggles a dark aesthetic filter onto standard websites (`toggle dark mode` or `dark mode`) using content scripts injected dynamically into active tabs.

### 8. 💻 Java Tomcat Servlet Integration
- Seamlessly resolves advanced system requests on a dedicated Java Tomcat backend server (`http://localhost:8080/smartcommand/process-command`).
- Serves as the processing fallback engine for complex routines, redirection, and fetching server-bound configurations (like checking Server Time).

---

## 📁 Project Structure

```bash
smartcommand/
├── manifest.json        # Extension Manifest V3 metadata
├── panel.html           # Sidepanel dashboard views (UI layout)
├── panel.js             # Sidepanel router, widgets controllers, voice & API proxy
├── style.css            # Premium custom CSS stylesheets and glassmorphic designs
├── content.js           # Dynamic injection script (handles tab-side speech proxy & dark mode)
├── background.js        # Service Worker facilitating chrome.tabs communication
├── build.ps1            # Automated build script for Java servlet compilation
├── src/                 # Java backend code directory
│   └── com/
│       └── smartcommand/
│           └── CommandServlet.java   # Backend command API resolver
└── WEB-INF/             # Standard Java EE configuration directory
    ├── web.xml          # Servlet mapping routes
    └── lib/             # Backend GSON and Servlet dependencies (added by build script)
```

---

## 🛠️ Installation & Setup

### A. Installing the Chrome Extension
1. Open Google Chrome.
2. Navigate to `chrome://extensions/`.
3. Enable **Developer mode** using the toggle switch in the top-right corner.
4. Click **Load unpacked** in the top-left corner.
5. Select the `smartcommand` folder from your local directory.
6. The extension is now loaded! Click the Extension puzzle icon in Chrome and **Pin** the *Smart AI Assistant Panel* to launch it as a persistent Sidebar panel!

---

### B. Building & Running the Java Servlet Backend
To enable backend operations (like the `time` query or backend commands):

1. **Prerequisites**: Ensure you have Java Development Kit (JDK) installed and available in your environment path, alongside PowerShell execution permissions.
2. **Build Compilation**: Run the automated build script in terminal:
   ```powershell
   ./build.ps1
   ```
   *This downloads the required dependencies (`Gson` & `Servlet API`) into `WEB-INF/lib` and compiles the Java classes into `WEB-INF/classes`.*
3. **Tomcat Deployment**:
   - Copy or link the entire `smartcommand` project folder into your Apache Tomcat `webapps/` directory.
   - Run Tomcat. The backend endpoint will be exposed on:
     `http://localhost:8080/smartcommand/process-command`

---

## 💻 Command Cheat Sheet

Try out these commands directly in the voice assistant or input box:

| Command | Action |
| --- | --- |
| `add task <Task Name>` | Appends a new item to your interactive To-Do Checklist |
| `delete task <Number>` | Deletes the specified checklist item |
| `show tasks` / `show clipboard` | Dynamically switches active view to the corresponding dashboard widget |
| `calculate 25 * 4` | Evaluates the mathematical calculation (supports `plus`, `minus`, `times`, `multiplied by`, `divided by`, `x`) |
| `search youtube for <query>` | Instantly launches a search page in Chrome for YouTube |
| `search amazon for <query>` | Launches an Amazon catalog search on the query |
| `toggle dark mode` | Contextually inverts page aesthetics on the active web page |
| `open <website>` | Opens target website (e.g., `open github` opens github.com in a new tab) |
| `time` / `what time is it` | Queries the Java Servlet API to return the Tomcat server's active system time |

---

## 🛠️ Technology Stack

- **Frontend Core**: Vanilla HTML5, premium responsive CSS3 (Glassmorphic dark styling), JavaScript (ES6+).
- **Chrome API integrations**: Chrome Extension MV3, `chrome.sidePanel`, `chrome.scripting` Injection, Background Service Workers, Tab Messages, and Clipboard History.
- **Microphone Utilities**: SpeechRecognition (Web Speech API) proxied through Tab injection.
- **Backend Core**: Java (Java EE Servlets API 4.0), Google Gson (JSON conversion library), Apache Tomcat 9.0+.
- **Build Scripts**: PowerShell automated script (`build.ps1`).

---

## 📄 License
This project is open source and available under the [MIT License](LICENSE).
