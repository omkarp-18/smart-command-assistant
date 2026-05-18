// Clipboard Monitor
document.addEventListener('copy', () => {
    const selectedText = window.getSelection().toString().trim();
    if (selectedText) {
        chrome.storage.local.get({ clipboardHistory: [] }, (result) => {
            let history = result.clipboardHistory;
            if (history.length > 0 && history[0].text === selectedText) return;
            history.unshift({ text: selectedText, timestamp: new Date().getTime() });
            if (history.length > 50) history.pop();
            chrome.storage.local.set({ clipboardHistory: history });
        });
    }
});

let activeRecognition = null;

// Listener for active tab commands
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
    
    // 1. Dark Mode Logic
    if (request.type === 'TOGGLE_DARK_MODE') {
        const existing = document.getElementById('smart-dark-mode-style');
        if (existing) {
            existing.remove();
            sendResponse({ success: true, status: 'disabled' });
        } else {
            const style = document.createElement('style');
            style.id = 'smart-dark-mode-style';
            style.innerHTML = 'html { filter: invert(1) hue-rotate(180deg) !important; background: #000 !important; } img, video, iframe { filter: invert(1) hue-rotate(180deg) !important; }';
            document.head.appendChild(style);
            sendResponse({ success: true, status: 'enabled' });
        }
        return true;
    }

    // 2. Speech Recognition Logic
    if (request.type === 'START_SPEECH') {
        console.log("Smart Panel: Mic request received in tab.");
        const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
        
        if (!SpeechRecognition) {
            sendResponse({ error: 'not-supported' });
            return true;
        }

        // Abort any existing session
        if (activeRecognition) {
            try { activeRecognition.abort(); } catch(e) {}
        }

        activeRecognition = new SpeechRecognition();
        activeRecognition.lang = 'en-US';
        
        activeRecognition.onresult = (event) => {
            const transcript = event.results[0][0].transcript;
            console.log("Smart Panel: Speech Result ->", transcript);
            chrome.runtime.sendMessage({ type: 'SPEECH_RESULT', transcript: transcript });
        };

        activeRecognition.onerror = (event) => {
            let errorMsg = event.error;
            if (errorMsg === 'audio-capture') {
                errorMsg = "audio-capture (Mic might be muted or used by another app)";
            }
            console.error("Smart Panel: Speech Error ->", errorMsg);
            chrome.runtime.sendMessage({ type: 'SPEECH_ERROR', error: errorMsg });
        };

        activeRecognition.onend = () => {
            activeRecognition = null;
        };

        try {
            activeRecognition.start();
            sendResponse({ success: true });
        } catch (err) {
            console.error("Smart Panel: Start Error ->", err);
            sendResponse({ error: err.message });
        }
        return true;
    }
});
