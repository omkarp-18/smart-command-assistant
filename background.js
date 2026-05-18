// Enable side panel on icon click
chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: true })
    .catch((error) => console.error(error));

// Listen for tab management and open commands from panel.js
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
    if (request.type === 'TAB_COMMAND') {
        const cmd = request.command.toLowerCase().trim();
        
        if (cmd === 'open new tab' || cmd === 'new tab') {
            chrome.tabs.create({});
            sendResponse({ success: true, message: 'Opened new tab' });
        } 
        else if (cmd.startsWith('open ') && !cmd.includes('tab')) {
            // Support opening specific websites easily (e.g., "open github")
            let url = cmd.replace('open ', '').trim();
            
            // Basic URL formatting
            if (!url.includes('.')) { url = url + '.com'; }
            if (!url.startsWith('http')) { url = 'https://www.' + url; }
            
            chrome.tabs.create({ url: url });
            sendResponse({ success: true, message: `Opened ${url}` });
        }
        else if (cmd === 'close tab' || cmd === 'close current tab') {
            chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
                if (tabs[0]) chrome.tabs.remove(tabs[0].id);
            });
            sendResponse({ success: true, message: 'Closed current tab' });
        }
        else if (cmd === 'reload tab' || cmd === 'refresh tab') {
            chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
                if (tabs[0]) chrome.tabs.reload(tabs[0].id);
            });
            sendResponse({ success: true, message: 'Reloaded current tab' });
        }
        else if (cmd === 'switch to next tab' || cmd === 'next tab') {
            chrome.tabs.query({ currentWindow: true }, (tabs) => {
                const activeIndex = tabs.findIndex(t => t.active);
                const nextIndex = (activeIndex + 1) % tabs.length;
                chrome.tabs.update(tabs[nextIndex].id, { active: true });
            });
            sendResponse({ success: true, message: 'Switched to next tab' });
        }
        else if (cmd === 'switch to previous tab' || cmd === 'previous tab') {
            chrome.tabs.query({ currentWindow: true }, (tabs) => {
                const activeIndex = tabs.findIndex(t => t.active);
                const prevIndex = (activeIndex - 1 + tabs.length) % tabs.length;
                chrome.tabs.update(tabs[prevIndex].id, { active: true });
            });
            sendResponse({ success: true, message: 'Switched to previous tab' });
        }
        else if (cmd.startsWith('go to tab ') || cmd.startsWith('switch to tab ')) {
            const numStr = cmd.replace('go to tab ', '').replace('switch to tab ', '').trim();
            const num = parseInt(numStr);
            if (!isNaN(num) && num > 0) {
                chrome.tabs.query({ currentWindow: true }, (tabs) => {
                    if (num <= tabs.length) {
                        chrome.tabs.update(tabs[num - 1].id, { active: true });
                        sendResponse({ success: true, message: `Switched to tab ${num}` });
                    } else {
                        sendResponse({ success: false, message: `Tab ${num} does not exist` });
                    }
                });
            } else {
                sendResponse({ success: false, message: 'Invalid tab number' });
            }
        }
        else {
            sendResponse({ success: false, message: 'Unknown tab command' });
        }
        return true; // Keep message channel open for async response
    }
});
