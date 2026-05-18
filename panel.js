document.addEventListener('DOMContentLoaded', () => {

    // --- Core Extension Check ---
    // This determines if we are running inside the Chrome Extension or as a normal Webpage
    const isExtension = typeof chrome !== 'undefined' && chrome.runtime && chrome.runtime.id;

    // --- State & DOM Elements ---
    const views = document.querySelectorAll('.view');
    const viewTitle = document.getElementById('current-view-title');
    const cmdInput = document.getElementById('command-input');
    const sendBtn = document.getElementById('btn-send');
    const homeBtn = document.getElementById('btn-home');
    const voiceBtn = document.getElementById('btn-voice');
    const chatArea = document.getElementById('chat-area');

    let todos = JSON.parse(localStorage.getItem('smart_todos')) || [];
    let cmdHistory = JSON.parse(localStorage.getItem('smart_history')) || [];

    // Web Clipboard Fallback Listener
    if (!isExtension) {
        document.addEventListener('copy', () => {
            const selectedText = window.getSelection().toString().trim();
            if (selectedText) {
                let history = JSON.parse(localStorage.getItem('web_clipboard') || '[]');
                if (history.length > 0 && history[0].text === selectedText) return;
                history.unshift({ text: selectedText, timestamp: new Date().getTime() });
                if (history.length > 50) history.pop();
                localStorage.setItem('web_clipboard', JSON.stringify(history));
            }
        });
    }

    // --- 1. Router Logic ---
    function switchView(viewId, title) {
        views.forEach(v => v.classList.remove('active'));
        document.getElementById(viewId).classList.add('active');
        viewTitle.innerText = title;

        if (viewId === 'view-todo') renderTodos();
        if (viewId === 'view-clipboard') renderClipboard();
        if (viewId === 'view-history') renderHistory();
    }

    homeBtn.addEventListener('click', () => switchView('view-dashboard', 'Dashboard'));

    // Dashboard Cards & Pills
    document.querySelectorAll('.card').forEach(card => {
        card.addEventListener('click', () => {
            const action = card.getAttribute('data-action');
            if (action === 'todo') switchView('view-todo', 'To-Do List');
            if (action === 'clipboard') switchView('view-clipboard', 'Clipboard');
            if (action === 'notes') switchView('view-notes', 'Quick Notes');
            if (action === 'calculator') switchView('view-calculator', 'Calculator');
            if (action === 'history') switchView('view-history', 'Command History');
            if (action === 'chat') switchView('view-chat', 'Chat');
            if (action === 'help') switchView('view-help', 'Commands Guide');
        });
    });

    document.querySelectorAll('.pill, .cmd-pill').forEach(pill => {
        pill.addEventListener('click', () => {
            const cmd = pill.getAttribute('data-cmd');
            cmdInput.value = cmd; // visually fill
            handleCommand(cmd);
        });
    });

    // --- 2. Chat & Command Router ---
    function addMessage(text, sender, isHTML = false) {
        const msgDiv = document.createElement('div');
        msgDiv.classList.add('message');
        if (sender === 'user') {
            msgDiv.classList.add('user-msg');
            msgDiv.innerText = text;
        } else {
            msgDiv.classList.add('bot-msg');
            if (isHTML) msgDiv.innerHTML = text;
            else msgDiv.innerText = text;
        }
        chatArea.appendChild(msgDiv);
        chatArea.scrollTop = chatArea.scrollHeight;
    }

    function saveHistory(cmd) {
        cmdHistory.unshift(cmd);
        if (cmdHistory.length > 50) cmdHistory.pop();
        localStorage.setItem('smart_history', JSON.stringify(cmdHistory));
    }

    function generateAIResponse(input) {
        const lower = input.toLowerCase();
        if (lower.includes('hello') || lower.includes('hi ')) return "Hello! I'm your Smart Assistant. Check the 'View All Commands' menu to see what I can do!";
        if (lower.includes('how are you')) return "I'm functioning perfectly. What do you need?";
        if (lower.includes('who are you')) return "I am Smart AI, your personal web and browser assistant.";
        return `I can help with tasks, math, notes, and web searching! Try saying 'show tasks' or 'calculate 5*5'.`;
    }

    function handleCommand(cmd) {
        if (!cmd.trim()) return;
        saveHistory(cmd);
        
        // Ensure chat is active if executing a command from outside chat
        if (document.querySelector('.view.active').id !== 'view-chat') {
            switchView('view-chat', 'Chat');
        }
        
        addMessage(cmd, 'user');
        cmdInput.value = '';

        const lowerCmd = cmd.toLowerCase().trim();

        // -- To-Do Logic --
        if (lowerCmd.startsWith('add task ')) {
            const task = cmd.substring(9).trim();
            if (task) {
                todos.push({ text: task, done: false });
                localStorage.setItem('smart_todos', JSON.stringify(todos));
                addMessage(`Added "${task}" to To-Do list.`, 'bot');
                speak("Task added.");
            }
            return;
        }
        if (lowerCmd === 'show tasks') {
            switchView('view-todo', 'To-Do List');
            return;
        }
        if (lowerCmd.startsWith('delete task ')) {
            const numStr = lowerCmd.substring(12).trim();
            const num = parseInt(numStr);
            if (!isNaN(num) && num > 0 && num <= todos.length) {
                const removed = todos.splice(num - 1, 1);
                localStorage.setItem('smart_todos', JSON.stringify(todos));
                addMessage(`Deleted task: "${removed[0].text}"`, 'bot');
            } else {
                addMessage(`Invalid task number.`, 'bot');
            }
            return;
        }

        // -- Clipboard Logic --
        if (lowerCmd === 'show clipboard') {
            switchView('view-clipboard', 'Clipboard');
            return;
        }
        if (lowerCmd === 'clear clipboard') {
            if (isExtension) {
                chrome.storage.local.set({ clipboardHistory: [] });
            } else {
                localStorage.setItem('web_clipboard', JSON.stringify([]));
            }
            addMessage('Clipboard history cleared.', 'bot');
            return;
        }

        // -- Notes Logic --
        if (lowerCmd === 'show notes' || lowerCmd === 'notes') {
            switchView('view-notes', 'Quick Notes');
            return;
        }
        if (lowerCmd.startsWith('save note ')) {
            const noteText = cmd.substring(10).trim();
            const currentNotes = localStorage.getItem('smart_notes') || '';
            const newNotes = currentNotes ? currentNotes + '\n- ' + noteText : '- ' + noteText;
            localStorage.setItem('smart_notes', newNotes);
            document.getElementById('notes-area').value = newNotes;
            addMessage("Note saved successfully!", 'bot');
            return;
        }

        // -- Calculator UI Command --
        if (lowerCmd === 'calculator' || lowerCmd === 'show calculator') {
            switchView('view-calculator', 'Calculator');
            return;
        }
        if (lowerCmd.startsWith('calculate ') || lowerCmd.startsWith('what is ')) {
            let expression = lowerCmd.startsWith('calculate ') ? cmd.substring(10) : cmd.substring(8);
            expression = expression.trim()
                .replace(/plus/g, '+')
                .replace(/minus/g, '-')
                .replace(/times/g, '*')
                .replace(/multiplied by/g, '*')
                .replace(/divided by/g, '/')
                .replace(/x/g, '*'); // handle '5 x 5'

            try {
                // Allow only math-safe characters
                if(/^[0-9+\-*/(). ]+$/.test(expression)) {
                    const result = eval(expression);
                    addMessage(`Result: ${result}`, 'bot');
                    speak(`The result is ${result}`);
                } else {
                    addMessage("Invalid math expression. Use numbers and operators like +, -, *, /", 'bot');
                }
            } catch {
                addMessage("Could not calculate that. Try something like 'calculate 5 + 5'", 'bot');
            }
            return;
        }

        // -- Web Search & Features --
        if (lowerCmd.startsWith('search ')) {
            let query = "";
            let url = "";
            let engine = "Google";

            if (lowerCmd.startsWith('search youtube for ')) {
                query = cmd.substring(19).trim();
                url = `https://www.youtube.com/results?search_query=${encodeURIComponent(query)}`;
                engine = "YouTube";
            } else if (lowerCmd.startsWith('search amazon for ')) {
                query = cmd.substring(18).trim();
                url = `https://www.amazon.com/s?k=${encodeURIComponent(query)}`;
                engine = "Amazon";
            } else if (lowerCmd.startsWith('search wikipedia for ')) {
                query = cmd.substring(21).trim();
                url = `https://en.wikipedia.org/wiki/Special:Search?search=${encodeURIComponent(query)}`;
                engine = "Wikipedia";
            } else if (lowerCmd.startsWith('search for ')) {
                query = cmd.substring(11).trim();
                url = `https://www.google.com/search?q=${encodeURIComponent(query)}`;
            }

            if (url) {
                if (isExtension && chrome.tabs) {
                    chrome.tabs.create({ url: url });
                } else {
                    window.open(url, '_blank');
                }
                addMessage(`Searching ${engine} for "${query}"`, 'bot');
                speak(`Searching ${engine}`);
                return;
            }
        }

        if (lowerCmd === 'toggle dark mode' || lowerCmd === 'dark mode') {
            if (isExtension && chrome.tabs) {
                chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
                    if (tabs[0]) {
                        chrome.tabs.sendMessage(tabs[0].id, { type: 'TOGGLE_DARK_MODE' }, (response) => {
                            if (chrome.runtime.lastError) {
                                addMessage("Could not toggle dark mode on this specific page. Some pages block extensions.", 'bot');
                            } else if (response && response.success) {
                                addMessage(`Dark mode ${response.status} on current page.`, 'bot');
                            }
                        });
                    }
                });
            } else {
                // Web Fallback: Toggle dark mode on the app itself
                document.body.style.filter = document.body.style.filter === 'invert(1) hue-rotate(180deg)' ? '' : 'invert(1) hue-rotate(180deg)';
                addMessage("Toggled Dark Mode Demo on this webpage!", 'bot');
            }
            return;
        }

        // -- Tab Management & Opening URLs --
        const isTabCommand = lowerCmd.startsWith('open ') || lowerCmd.includes('tab');
        if (isTabCommand) {
            if (isExtension && chrome.runtime && chrome.runtime.sendMessage) {
                chrome.runtime.sendMessage({ type: 'TAB_COMMAND', command: lowerCmd }, (response) => {
                    if (response && response.success) {
                        addMessage(response.message, 'bot');
                        speak('Done');
                    } else {
                        addMessage(response ? response.message : "Tab command failed.", 'bot');
                    }
                });
            } else {
                // Web Fallback
                if (lowerCmd.startsWith('open ')) {
                    let site = lowerCmd.substring(5).trim();
                    let url = site.includes('.') ? (site.startsWith('http') ? site : 'https://' + site) : 'https://www.' + site + '.com';
                    window.open(url, '_blank');
                    addMessage(`Opening ${url}...`, 'bot');
                    speak(`Opening ${site}`);
                } else {
                    addMessage("❌ Browser tab control (like closing tabs) requires the Chrome Extension.", 'bot');
                }
            }
            return;
        }

        // -- Backend Routing (Fallback) --
        const isBackendCmd = lowerCmd === 'time' || lowerCmd === 'help';

        if (isBackendCmd) {
            fetch('http://localhost:8080/smartcommand/process-command', { 
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ command: cmd })
            })
            .then(res => res.json())
            .then(data => {
                if (data.action === 'REDIRECT') {
                    addMessage(`Opening ${data.url}...`, 'bot');
                    setTimeout(() => window.open(data.url, '_blank'), 500);
                } else if (data.action === 'DISPLAY') {
                    addMessage(data.message, 'bot');
                    speak(data.message);
                } else {
                    addMessage(data.message, 'bot');
                }
            })
            .catch(err => {
                console.warn("Backend failed or not running:", err);
                const response = generateAIResponse(cmd);
                addMessage(response, 'bot');
                speak(response);
            });
        } else {
            // General AI Fallback
            const response = generateAIResponse(cmd);
            setTimeout(() => {
                addMessage(response, 'bot');
                speak(response);
            }, 400); 
        }
    }

    sendBtn.addEventListener('click', () => handleCommand(cmdInput.value));
    cmdInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') handleCommand(cmdInput.value);
    });

    // --- 3. View Logic: Notes ---
    const notesArea = document.getElementById('notes-area');
    notesArea.value = localStorage.getItem('smart_notes') || '';
    
    notesArea.addEventListener('input', () => {
        localStorage.setItem('smart_notes', notesArea.value);
    });
    
    document.getElementById('btn-save-note').addEventListener('click', () => {
        addMessage("Notes saved automatically.", 'bot');
        switchView('view-chat', 'Chat');
    });

    // --- 4. View Logic: To-Do ---
    const todoList = document.getElementById('todo-list');
    function renderTodos() {
        todoList.innerHTML = '';
        if (todos.length === 0) {
            todoList.innerHTML = '<div style="color:#888;text-align:center;">No tasks yet. Type "add task X".</div>';
            return;
        }
        todos.forEach((todo, i) => {
            const li = document.createElement('li');
            li.className = `todo-item ${todo.done ? 'done' : ''}`;
            li.innerHTML = `
                <input type="checkbox" ${todo.done ? 'checked' : ''} data-index="${i}">
                <span>${i+1}. ${todo.text}</span>
                <button class="del-todo" data-index="${i}">❌</button>
            `;
            todoList.appendChild(li);
        });
    }
    todoList.addEventListener('click', (e) => {
        const index = e.target.closest('[data-index]')?.getAttribute('data-index');
        if (index === undefined) return;
        if (e.target.closest('.del-todo')) {
            todos.splice(index, 1);
            localStorage.setItem('smart_todos', JSON.stringify(todos));
            renderTodos();
        } else if (e.target.type === 'checkbox') {
            todos[index].done = e.target.checked;
            localStorage.setItem('smart_todos', JSON.stringify(todos));
            renderTodos();
        }
    });

    // --- 5. View Logic: Clipboard ---
    const clipboardList = document.getElementById('clipboard-list');
    document.getElementById('btn-clear-clipboard').addEventListener('click', () => {
        if (isExtension) {
            chrome.storage.local.set({ clipboardHistory: [] }, renderClipboard);
        } else {
            localStorage.setItem('web_clipboard', JSON.stringify([]));
            renderClipboard();
        }
    });
    
    function buildClipboardDOM(history) {
        if (history.length === 0) {
            clipboardList.innerHTML = isExtension 
                ? '<div style="color:#888;text-align:center;">No copied items. Try copying some text on a website!</div>'
                : '<div style="color:#888;text-align:center;">Web Demo: Highlight and copy text on this page to see it appear here!</div>';
            return;
        }
        history.forEach((item, index) => {
            const li = document.createElement('li');
            li.className = 'clip-item';
            li.innerText = item.text.length > 100 ? item.text.substring(0, 100) + '...' : item.text;
            
            const btnContainer = document.createElement('div');
            btnContainer.className = 'clip-actions';

            const copyBtn = document.createElement('button');
            copyBtn.className = 'clip-btn';
            copyBtn.innerHTML = '📋';
            copyBtn.title = 'Copy';
            copyBtn.onclick = () => {
                navigator.clipboard.writeText(item.text);
                copyBtn.innerHTML = '✔️';
                setTimeout(() => copyBtn.innerHTML = '📋', 2000);
            };

            const delBtn = document.createElement('button');
            delBtn.className = 'clip-btn';
            delBtn.innerHTML = '❌';
            delBtn.title = 'Remove';
            delBtn.onclick = () => {
                history.splice(index, 1);
                if (isExtension) {
                    chrome.storage.local.set({ clipboardHistory: history }, renderClipboard);
                } else {
                    localStorage.setItem('web_clipboard', JSON.stringify(history));
                    renderClipboard();
                }
            };

            btnContainer.appendChild(copyBtn);
            btnContainer.appendChild(delBtn);
            li.appendChild(btnContainer);
            clipboardList.appendChild(li);
        });
    }

    function renderClipboard() {
        clipboardList.innerHTML = '';
        if (isExtension) {
            chrome.storage.local.get({ clipboardHistory: [] }, (result) => buildClipboardDOM(result.clipboardHistory));
        } else {
            const history = JSON.parse(localStorage.getItem('web_clipboard') || '[]');
            buildClipboardDOM(history);
        }
    }

    // --- 6. View Logic: History ---
    const historyList = document.getElementById('history-list');
    document.getElementById('btn-clear-history').addEventListener('click', () => {
        cmdHistory = [];
        localStorage.setItem('smart_history', JSON.stringify([]));
        renderHistory();
    });
    function renderHistory() {
        historyList.innerHTML = '';
        if (cmdHistory.length === 0) {
            historyList.innerHTML = '<div style="color:#888;text-align:center;">No command history.</div>';
            return;
        }
        cmdHistory.forEach(cmd => {
            const li = document.createElement('li');
            li.className = 'hist-item';
            li.innerHTML = `<span>💻</span><span>${cmd}</span>`;
            li.onclick = () => { cmdInput.value = cmd; };
            historyList.appendChild(li);
        });
    }

    // --- 7. View Logic: Calculator ---
    const calcInput = document.getElementById('calc-display');
    document.querySelectorAll('.calc-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            const val = btn.innerText;
            if (val === 'C') {
                calcInput.value = '';
            } else if (val === '=') {
                try { calcInput.value = eval(calcInput.value); } 
                catch { calcInput.value = 'Error'; }
            } else {
                calcInput.value += val;
            }
        });
    });

    // --- 8. Voice Logic & TTS ---
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    let recognition;

    // Listen for speech results from Content Script (Tab Proxy)
    if (isExtension) {
        chrome.runtime.onMessage.addListener((msg) => {
            if (msg.type === 'SPEECH_RESULT') {
                voiceBtn.classList.remove('recording');
                handleCommand(msg.transcript);
            } else if (msg.type === 'SPEECH_ERROR') {
                voiceBtn.classList.remove('recording');
                if (msg.error !== 'aborted') {
                    addMessage("🎤 Tab Mic Error: " + msg.error, "bot");
                }
            }
        });
    }

    function startLocalMic() {
        if (!SpeechRecognition) {
            addMessage("Voice recognition is not supported in this browser.", "bot");
            return;
        }
        if (!recognition) {
            recognition = new SpeechRecognition();
            recognition.continuous = false;
            recognition.interimResults = false;
            recognition.onstart = () => voiceBtn.classList.add('recording');
            recognition.onresult = (e) => handleCommand(e.results[0][0].transcript);
            recognition.onerror = (e) => {
                voiceBtn.classList.remove('recording');
                if (e.error === 'not-allowed' || e.error === 'audio-capture') {
                    if (isExtension) {
                        addMessage("🎤 <b>Mic access blocked.</b><br>1. Make sure you are on a <b>normal website</b> (like google.com).<br>2. <b>Refresh the page</b> (F5) if you just reloaded the extension.<br>3. Click 'Allow' on the popup that appears on the website!", "bot", true);
                    } else {
                        addMessage("🎤 Please allow microphone access in your browser popup.", "bot");
                    }
                } else if (e.error !== 'aborted') {
                    addMessage("🎤 Voice error: " + e.error, "bot");
                }
            };
            recognition.onend = () => voiceBtn.classList.remove('recording');
        }
        try { recognition.start(); } catch (err) { console.log(err); }
    }

    function startTabMicProxy() {
        chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
            const activeTab = tabs[0];
            if (!activeTab || !activeTab.id || activeTab.url.startsWith('chrome://')) {
                // Cannot inject into chrome:// pages, fallback to local
                startLocalMic();
                return;
            }

            voiceBtn.classList.add('recording');
            chrome.tabs.sendMessage(activeTab.id, { type: 'START_SPEECH' }, (res) => {
                if (chrome.runtime.lastError) {
                    // Content script not loaded or restricted page, fallback to local
                    startLocalMic();
                }
            });
        });
    }

    voiceBtn.addEventListener('click', () => {
        if (isExtension) {
            startTabMicProxy();
        } else {
            startLocalMic();
        }
    });

    let synth = window.speechSynthesis;
    function speak(text) {
        if (synth && text) {
            synth.cancel();
            
            const cleanText = text.replace(/<[^>]*>?/gm, '');
            if (!cleanText.trim()) return;
            
            const utterance = new SpeechSynthesisUtterance(cleanText);
            utterance.rate = 1.0;
            utterance.pitch = 1.0;
            
            const voices = synth.getVoices();
            if (voices.length > 0) {
                const enVoice = voices.find(v => v.lang.startsWith('en-') && !v.name.includes('Google'));
                if (enVoice) utterance.voice = enVoice;
            }
            
            synth.speak(utterance);
        }
    }

});
