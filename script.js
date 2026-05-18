document.addEventListener('DOMContentLoaded', () => {
    // -------------------------
    // 1. Chat Logic & Commands
    // -------------------------
    const chatArea = document.getElementById('chat-area');
    const cmdInput = document.getElementById('command-input');
    const sendBtn = document.getElementById('send-btn');
    
    // To-Do list state
    let todos = JSON.parse(localStorage.getItem('smart_todos_chat')) || [];
    function saveTodos() {
        localStorage.setItem('smart_todos_chat', JSON.stringify(todos));
    }
    
    function addMessage(text, sender, isHTML = false) {
        const msgDiv = document.createElement('div');
        msgDiv.classList.add('message');
        if (sender === 'user') {
            msgDiv.classList.add('user-msg');
            msgDiv.innerText = text;
        } else {
            msgDiv.classList.add('bot-msg');
            if (isHTML) {
                msgDiv.innerHTML = text;
            } else {
                msgDiv.innerText = text;
            }
        }
        chatArea.appendChild(msgDiv);
        chatArea.scrollTop = chatArea.scrollHeight;
    }

    // Helper for AI-like responses for general talk
    function generateAIResponse(input) {
        const lower = input.toLowerCase();
        if (lower.includes('hello') || lower.includes('hi ')) {
            return "Hello! How can I assist you today?";
        }
        if (lower.includes('how are you')) {
            return "I'm just a bundle of code, but I'm doing great! How can I help you?";
        }
        if (lower.includes('who are you') || lower.includes('what are you')) {
            return "I am Smart Chat, your personal assistant. I can open websites, calculate things, and manage your tasks!";
        }
        if (lower.includes('joke')) {
            return "Why do programmers prefer dark mode? Because light attracts bugs!";
        }
        return `I'm not completely sure how to answer that yet, but I am learning! Try asking me to 'open youtube', 'calculate 10/2', or 'add task buy groceries'.`;
    }

    function handleChat(cmd) {
        if (!cmd.trim()) return;
        addMessage(cmd, 'user');
        cmdInput.value = '';

        const lowerCmd = cmd.toLowerCase().trim();

        // 1. Check Frontend-only Commands (To-Do List)
        if (lowerCmd.startsWith('add task ')) {
            const task = cmd.substring(9).trim();
            if (task) {
                todos.push(task);
                saveTodos();
                addMessage(`I've added "${task}" to your to-do list.`, 'bot');
                speak("Task added.");
            }
            return;
        }
        if (lowerCmd === 'show tasks' || lowerCmd === 'list tasks') {
            if (todos.length === 0) {
                addMessage("You have no tasks in your list.", 'bot');
            } else {
                let html = `Here are your tasks:<ul class="chat-task-list">`;
                todos.forEach((t, i) => {
                    html += `<li>[${i + 1}] ${t}</li>`;
                });
                html += `</ul><br>Say "delete task <number>" to remove one.`;
                addMessage(html, 'bot', true);
            }
            return;
        }
        if (lowerCmd.startsWith('delete task ')) {
            const numStr = lowerCmd.substring(12).trim();
            const num = parseInt(numStr);
            if (!isNaN(num) && num > 0 && num <= todos.length) {
                const removed = todos.splice(num - 1, 1);
                saveTodos();
                addMessage(`Deleted task: "${removed[0]}"`, 'bot');
            } else {
                addMessage(`Invalid task number. Use "show tasks" to see the list.`, 'bot');
            }
            return;
        }

        // 2. Determine if it's a backend command or general chat
        const isCommand = lowerCmd.startsWith('open ') || 
                          lowerCmd.startsWith('search ') || 
                          lowerCmd.startsWith('calculate ') || 
                          lowerCmd === 'time' || 
                          lowerCmd === 'what time is it' ||
                          lowerCmd === 'help';

        if (isCommand) {
            // Note: For a Chrome Extension, we use the absolute URL to your backend server.
            fetch('http://localhost:8080/smartcommand/process-command', { 
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ command: cmd })
            })
            .then(res => res.json())
            .then(data => {
                if (data.action === 'REDIRECT') {
                    addMessage(`Opening ${data.url}...`, 'bot');
                    speak(`Opening website.`);
                    setTimeout(() => {
                        window.open(data.url, '_blank');
                    }, 1000);
                } else if (data.action === 'DISPLAY') {
                    addMessage(data.message, 'bot');
                    speak(data.message);
                } else if (data.action === 'ERROR') {
                    addMessage(data.message, 'bot');
                    speak("I couldn't process that command.");
                }
            })
            .catch(err => {
                console.error(err);
                addMessage("Backend error. Ensure your Tomcat server is running at localhost:8080/smartcommand.", 'bot');
            });
        } else {
            // Generate AI-like response locally for general chat
            const response = generateAIResponse(cmd);
            setTimeout(() => {
                addMessage(response, 'bot');
                speak(response);
            }, 500); 
        }
    }

    sendBtn.addEventListener('click', () => handleChat(cmdInput.value));
    cmdInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') handleChat(cmdInput.value);
    });

    // -------------------------
    // 2. Voice Input & TTS
    // -------------------------
    const voiceBtn = document.getElementById('voice-btn');
    const isExtension = typeof chrome !== 'undefined' && chrome.runtime && chrome.runtime.id;

    // Listen for speech results from Content Script (Tab Proxy)
    if (isExtension) {
        chrome.runtime.onMessage.addListener((msg) => {
            if (msg.type === 'SPEECH_RESULT') {
                voiceBtn.classList.remove('recording');
                handleChat(msg.transcript);
            } else if (msg.type === 'SPEECH_ERROR') {
                voiceBtn.classList.remove('recording');
                if (msg.error !== 'aborted') {
                    addMessage("🎤 Mic Error: " + msg.error, "bot");
                }
            }
        });
    }

    function startTabMicProxy() {
        chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
            const activeTab = tabs[0];
            if (!activeTab || !activeTab.id || activeTab.url.startsWith('chrome://')) {
                addMessage("🎤 Cannot use mic on this page. Please switch to a normal website (like google.com).", "bot");
                return;
            }

            voiceBtn.classList.add('recording');
            chrome.tabs.sendMessage(activeTab.id, { type: 'START_SPEECH' }, (res) => {
                if (chrome.runtime.lastError) {
                    addMessage("🎤 Extension not ready on this tab. Refresh the page and try again.", "bot");
                    voiceBtn.classList.remove('recording');
                }
            });
        });
    }

    voiceBtn.addEventListener('click', () => {
        if (isExtension) {
            startTabMicProxy();
        } else {
            // Standard web behavior
            const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
            if (SpeechRecognition) {
                const recognition = new SpeechRecognition();
                recognition.onstart = () => voiceBtn.classList.add('recording');
                recognition.onresult = (e) => handleChat(e.results[0][0].transcript);
                recognition.onerror = () => voiceBtn.classList.remove('recording');
                recognition.onend = () => voiceBtn.classList.remove('recording');
                recognition.start();
            } else {
                addMessage("Voice recognition not supported in this browser.", "bot");
            }
        }
    });

    function speak(text) {
        if ('speechSynthesis' in window) {
            const cleanText = text.replace(/<[^>]*>?/gm, '');
            const utterance = new SpeechSynthesisUtterance(cleanText);
            window.speechSynthesis.speak(utterance);
        }
    }
});
