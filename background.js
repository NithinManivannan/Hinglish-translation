// Listen for messages from content script and popup
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === 'translate') {
    translateText(request.text)
      .then(translatedText => {
        sendResponse({success: true, translation: translatedText});
      })
      .catch(error => {
        sendResponse({success: false, error: error.message});
      });
    return true; // Required to use sendResponse asynchronously
  } else if (request.action === 'translateToHinglish') {
    translateToHinglish(request.text)
      .then(translatedText => {
        sendResponse({success: true, translation: translatedText});
      })
      .catch(error => {
        sendResponse({success: false, error: error.message});
      });
    return true; // Required to use sendResponse asynchronously
  }
});

// Function to translate text to English using Google Gemini API
async function translateText(text) {
  try {
    // Get API key from storage
    const data = await chrome.storage.sync.get('geminiApiKey');
    
    if (!data.geminiApiKey) {
      throw new Error('API key not found. Please set your Gemini API key in the extension popup.');
    }
    
    const apiKey = data.geminiApiKey;
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${apiKey}`;
    
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        "contents": [{
          "parts":[{"text": `Only translate this text to English without any explanations or additional context. Return just the direct translation and nothing else: "${text}"`}]
        }],
        "generationConfig": {
          "temperature": 0.2,
          "maxOutputTokens": 1000
        }
      })
    });
    
    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(`API Error: ${errorData.error?.message || response.statusText}`);
    }
    
    const result = await response.json();
    
    // Extract the translated text from the API response
    if (result.candidates && result.candidates.length > 0 && 
        result.candidates[0].content && result.candidates[0].content.parts && 
        result.candidates[0].content.parts.length > 0) {
      return result.candidates[0].content.parts[0].text;
    } else {
      throw new Error('Failed to parse translation from API response');
    }
  } catch (error) {
    console.error('Translation error:', error);
    throw error;
  }
}

// Function to translate English text to Hinglish using Google Gemini API
async function translateToHinglish(text) {
  try {
    // Get API key from storage
    const data = await chrome.storage.sync.get('geminiApiKey');
    
    if (!data.geminiApiKey) {
      throw new Error('API key not found. Please set your Gemini API key in the extension popup.');
    }
    
    const apiKey = data.geminiApiKey;
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${apiKey}`;
    
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        "contents": [{
          "parts":[{"text": `Translate this English text to Hinglish (Hindi written in English/Roman script). Keep it natural and conversational. Only return the Hinglish translation without any explanations: "${text}"`}]
        }],
        "generationConfig": {
          "temperature": 0.4,
          "maxOutputTokens": 1000
        }
      })
    });
    
    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(`API Error: ${errorData.error?.message || response.statusText}`);
    }
    
    const result = await response.json();
    
    // Extract the translated text from the API response
    if (result.candidates && result.candidates.length > 0 && 
        result.candidates[0].content && result.candidates[0].content.parts && 
        result.candidates[0].content.parts.length > 0) {
      return result.candidates[0].content.parts[0].text;
    } else {
      throw new Error('Failed to parse translation from API response');
    }
  } catch (error) {
    console.error('Translation error:', error);
    throw error;
  }
}