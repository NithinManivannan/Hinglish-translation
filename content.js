// Create tooltip element
let tooltip = document.createElement('div');
tooltip.style.cssText = `
  position: absolute;
  background-color: rgba(0, 0, 0, 0.8);
  color: white;
  padding: 5px 10px;
  border-radius: 5px;
  font-size: 14px;
  max-width: 300px;
  z-index: 10000;
  display: none;
  box-shadow: 0 2px 5px rgba(0, 0, 0, 0.2);
`;
document.body.appendChild(tooltip);

// Track if we're currently fetching a translation
let isTranslating = false;
// Track the last translated text to avoid redundant translations
let lastTranslatedText = '';
// Track whether the tooltip should be shown
let shouldShowTooltip = false;
// Track whether the translator is enabled (default to true)
let isTranslatorEnabled = true;

// Check initial translator state from storage
chrome.storage.sync.get('translatorEnabled', function(data) {
  isTranslatorEnabled = data.translatorEnabled !== undefined ? data.translatorEnabled : true;
});

// Handle text selection
document.addEventListener('mouseup', function(event) {
  // Don't do anything if translator is disabled
  if (!isTranslatorEnabled) return;
  
  const selectedText = window.getSelection().toString().trim();
  
  if (selectedText && selectedText !== lastTranslatedText && selectedText.length > 1) {
    lastTranslatedText = selectedText;
    isTranslating = true;
    tooltip.textContent = 'Translating...';
    tooltip.style.display = 'block';
    tooltip.style.left = `${event.pageX + 10}px`;
    tooltip.style.top = `${event.pageY + 10}px`;
    
    // Send text to background script for translation
    chrome.runtime.sendMessage({
      action: 'translate',
      text: selectedText
    }, response => {
      isTranslating = false;
      
      if (response && response.success) {
        tooltip.textContent = response.translation;
      } else {
        tooltip.textContent = `Error: ${response?.error || 'Failed to translate'}`;
      }
    });
  } else if (!selectedText) {
    // Hide tooltip if no text is selected
    tooltip.style.display = 'none';
    lastTranslatedText = '';
  }
});

// Handle hover functionality
let hoverTimeout;
document.addEventListener('mouseover', function(event) {
  // Don't do anything if translator is disabled
  if (!isTranslatorEnabled || isTranslating) return;
  
  clearTimeout(hoverTimeout);
  hoverTimeout = setTimeout(() => {
    const element = event.target;
    
    // Only translate text elements
    if (element.nodeType === Node.TEXT_NODE || 
        ['P', 'H1', 'H2', 'H3', 'H4', 'H5', 'H6', 'SPAN', 'DIV', 'LI', 'A'].includes(element.tagName)) {
      
      // Get text either from the text node or the element's text content
      let text;
      if (element.nodeType === Node.TEXT_NODE) {
        text = element.nodeValue.trim();
      } else {
        text = element.innerText.trim();
      }
      
      // Only translate if there's meaningful text and it's different from last translated
      if (text && text !== lastTranslatedText && text.length > 1 && text.length < 200) {
        lastTranslatedText = text;
        isTranslating = true;
        
        shouldShowTooltip = true;
        
        tooltip.textContent = 'Translating...';
        tooltip.style.display = 'block';
        tooltip.style.left = `${event.pageX + 10}px`;
        tooltip.style.top = `${event.pageY + 10}px`;
        
        // Send text to background script for translation
        chrome.runtime.sendMessage({
          action: 'translate',
          text: text
        }, response => {
          isTranslating = false;
          
          if (shouldShowTooltip) {
            if (response && response.success) {
              tooltip.textContent = response.translation;
            } else {
              tooltip.textContent = `Error: ${response?.error || 'Failed to translate'}`;
            }
          }
        });
      }
    }
  }, 1000); // 1-second delay before translating on hover
});

// Hide tooltip when mouse moves away
document.addEventListener('mouseout', function() {
  clearTimeout(hoverTimeout);
  shouldShowTooltip = false;
  tooltip.style.display = 'none';
});

// Hide tooltip when clicking outside
document.addEventListener('click', function(event) {
  if (event.target !== tooltip) {
    tooltip.style.display = 'none';
    shouldShowTooltip = false;
  }
});

// Listen for messages from popup to toggle translator on/off
chrome.runtime.onMessage.addListener(function(request, sender, sendResponse) {
  if (request.action === 'toggleTranslator') {
    isTranslatorEnabled = request.enabled;
    
    // Hide tooltip when disabling
    if (!isTranslatorEnabled) {
      tooltip.style.display = 'none';
      shouldShowTooltip = false;
    }
  }
});