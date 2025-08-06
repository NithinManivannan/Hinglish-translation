document.addEventListener('DOMContentLoaded', function() {
  // Load saved API key and toggle state if exists
  chrome.storage.sync.get(['geminiApiKey', 'translatorEnabled'], function(data) {
    if (data.geminiApiKey) {
      document.getElementById('apiKey').value = data.geminiApiKey;
      document.getElementById('status').textContent = 'API Key is saved';
      document.getElementById('status').className = 'status success';
    }
    
    // Set toggle state based on saved value (default is true/enabled if not set)
    const isEnabled = data.translatorEnabled !== undefined ? data.translatorEnabled : true;
    document.getElementById('toggleTranslator').checked = isEnabled;
    document.getElementById('toggleStatus').textContent = isEnabled ? 'ON' : 'OFF';
    
    // Set initial state in storage if not set
    if (data.translatorEnabled === undefined) {
      chrome.storage.sync.set({translatorEnabled: true});
    }
  });

  // Save API key when button is clicked
  document.getElementById('saveBtn').addEventListener('click', function() {
    const apiKey = document.getElementById('apiKey').value.trim();
    
    if (apiKey === '') {
      document.getElementById('status').textContent = 'Please enter a valid API key';
      document.getElementById('status').className = 'status error';
      return;
    }
    
    chrome.storage.sync.set({geminiApiKey: apiKey}, function() {
      document.getElementById('status').textContent = 'API Key saved successfully!';
      document.getElementById('status').className = 'status success';
    });
  });
  
  // Handle toggle switch changes
  document.getElementById('toggleTranslator').addEventListener('change', function() {
    const isEnabled = this.checked;
    document.getElementById('toggleStatus').textContent = isEnabled ? 'ON' : 'OFF';
    
    // Save toggle state
    chrome.storage.sync.set({translatorEnabled: isEnabled}, function() {
      // Notify content script about the change
      chrome.tabs.query({active: true, currentWindow: true}, function(tabs) {
        if (tabs && tabs[0]) {
          chrome.tabs.sendMessage(tabs[0].id, {action: 'toggleTranslator', enabled: isEnabled});
        }
      });
    });
  });
  
  // Handle translation button click (English to Hinglish)
  document.getElementById('translateBtn').addEventListener('click', async function() {
    const englishText = document.getElementById('englishInput').value.trim();
    const resultDiv = document.getElementById('translationResult');
    
    if (!englishText) {
      resultDiv.textContent = 'Please enter some text to translate';
      resultDiv.className = '';
      return;
    }
    
    // Check if API key exists
    const data = await chrome.storage.sync.get('geminiApiKey');
    if (!data.geminiApiKey) {
      resultDiv.textContent = 'Please save your API key first';
      resultDiv.className = 'error';
      return;
    }
    
    // Show loading state
    resultDiv.textContent = 'Translating...';
    resultDiv.className = 'loading';
    
    // Send translation request to background script
    chrome.runtime.sendMessage({
      action: 'translateToHinglish',
      text: englishText
    }, response => {
      if (response && response.success) {
        resultDiv.textContent = response.translation;
        resultDiv.className = '';
      } else {
        resultDiv.textContent = `Error: ${response?.error || 'Failed to translate'}`;
        resultDiv.className = 'error';
      }
    });
  });
  
  // Handle translation button click (Hinglish to English)
  document.getElementById('translateHinglishBtn').addEventListener('click', async function() {
    const hinglishText = document.getElementById('hinglishInput').value.trim();
    const resultDiv = document.getElementById('hinglishTranslationResult');
    
    if (!hinglishText) {
      resultDiv.textContent = 'Please enter some text to translate';
      resultDiv.className = '';
      return;
    }
    
    // Check if API key exists
    const data = await chrome.storage.sync.get('geminiApiKey');
    if (!data.geminiApiKey) {
      resultDiv.textContent = 'Please save your API key first';
      resultDiv.className = 'error';
      return;
    }
    
    // Show loading state
    resultDiv.textContent = 'Translating...';
    resultDiv.className = 'loading';
    
    // Send translation request to background script (using the same 'translate' action as content script)
    chrome.runtime.sendMessage({
      action: 'translate',
      text: hinglishText
    }, response => {
      if (response && response.success) {
        resultDiv.textContent = response.translation;
        resultDiv.className = '';
      } else {
        resultDiv.textContent = `Error: ${response?.error || 'Failed to translate'}`;
        resultDiv.className = 'error';
      }
    });
  });
  
  // Allow Enter key to trigger translation for English input (Shift+Enter for new line)
  document.getElementById('englishInput').addEventListener('keydown', function(e) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      document.getElementById('translateBtn').click();
    }
  });
  
  // Allow Enter key to trigger translation for Hinglish input (Shift+Enter for new line)
  document.getElementById('hinglishInput').addEventListener('keydown', function(e) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      document.getElementById('translateHinglishBtn').click();
    }
  });
});