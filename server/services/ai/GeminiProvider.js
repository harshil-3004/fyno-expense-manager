const https = require('https');
const AIProvider = require('./AIProvider');

/**
 * Gemini Provider
 * Concrete implementation of AIProvider for Google's Gemini models using direct HTTPS REST calls.
 */
class GeminiProvider extends AIProvider {
  constructor(config = {}) {
    super();
    const rawKey = config.apiKey || '';
    this.apiKey = rawKey.split('#')[0].trim();
    this.modelName = config.modelName || 'gemini-2.0-flash';
  }

  /** Standard AIProvider interface methods */
  async generate(prompt, options = {}) {
    return this.generateChatResponse(
      [{ role: 'user', parts: [{ text: prompt }] }],
      options.systemInstruction || ''
    );
  }

  async generateStructured(prompt, systemInstruction, options = {}) {
    return this.generateStructuredResponse(prompt, systemInstruction);
  }

  async streamStructured(prompt, systemInstruction, onChunk, options = {}) {
    return this.streamStructuredResponse(prompt, systemInstruction, onChunk);
  }

  /**
   * Helper to perform HTTPS POST requests to the Gemini API with strict 10s timeout
   */
  _request(payload, timeoutMs = 10000) {
    return new Promise((resolve, reject) => {
      if (!this.apiKey) {
        return reject(new Error('API key is not configured'));
      }

      const url = `https://generativelanguage.googleapis.com/v1beta/models/${this.modelName}:generateContent?key=${this.apiKey}`;
      const postData = JSON.stringify(payload);

      const options = {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Content-Length': Buffer.byteLength(postData)
        },
        timeout: timeoutMs
      };

      const req = https.request(url, options, (res) => {
        let responseBody = '';

        res.on('data', (chunk) => {
          responseBody += chunk;
        });

        res.on('end', () => {
          if (res.statusCode >= 200 && res.statusCode < 300) {
            try {
              const data = JSON.parse(responseBody);
              resolve(data);
            } catch (err) {
              reject(new Error('Failed to parse Gemini response as JSON'));
            }
          } else {
            let errorMsg = `API returned status ${res.statusCode}`;
            try {
              const errData = JSON.parse(responseBody);
              errorMsg += `: ${errData.error?.message || responseBody}`;
            } catch (_) {}
            reject(new Error(errorMsg));
          }
        });
      });

      req.on('timeout', () => {
        req.destroy();
        reject(new Error('Gemini API call timed out after 10 seconds'));
      });

      req.on('error', (err) => {
        reject(err);
      });

      req.write(postData);
      req.end();
    });
  }

  /**
   * Helper to perform HTTPS SSE streaming POST requests to Gemini API
   */
  _streamRequest(payload, onChunk, timeoutMs = 10000) {
    return new Promise((resolve, reject) => {
      if (!this.apiKey) {
        return reject(new Error('API key is not configured'));
      }

      const url = `https://generativelanguage.googleapis.com/v1beta/models/${this.modelName}:streamGenerateContent?alt=sse&key=${this.apiKey}`;
      const postData = JSON.stringify(payload);

      const options = {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Content-Length': Buffer.byteLength(postData)
        },
        timeout: timeoutMs
      };

      let fullResponseText = '';
      let buffer = '';

      const req = https.request(url, options, (res) => {
        if (res.statusCode < 200 || res.statusCode >= 300) {
          let errBody = '';
          res.on('data', d => { errBody += d; });
          res.on('end', () => reject(new Error(`Stream API error ${res.statusCode}: ${errBody}`)));
          return;
        }

        res.on('data', (chunk) => {
          buffer += chunk.toString('utf8');
          const lines = buffer.split('\n');
          buffer = lines.pop() || ''; // Keep incomplete line in buffer

          for (const line of lines) {
            const trimmed = line.trim();
            if (trimmed.startsWith('data: ')) {
              const dataStr = trimmed.slice(6);
              if (dataStr === '[DONE]') continue;
              try {
                const parsed = JSON.parse(dataStr);
                const textChunk = parsed.candidates?.[0]?.content?.parts?.[0]?.text;
                if (textChunk) {
                  fullResponseText += textChunk;
                  if (onChunk) onChunk(textChunk);
                }
              } catch (_) {}
            }
          }
        });

        res.on('end', () => {
          resolve(fullResponseText);
        });
      });

      req.on('timeout', () => {
        req.destroy();
        reject(new Error('Gemini Streaming API timed out after 10 seconds'));
      });

      req.on('error', (err) => {
        reject(err);
      });

      req.write(postData);
      req.end();
    });
  }

  /**
   * Helper to safely parse JSON response even if wrapped in markdown code blocks or explanatory text
   */
  _parseJsonClean(rawText) {
    if (!rawText) throw new Error('Empty response received');
    let cleaned = rawText
      .replace(/^```json\s*/i, '')
      .replace(/^```\s*/, '')
      .replace(/\s*```$/, '')
      .trim();

    try {
      return JSON.parse(cleaned);
    } catch (_) {
      const match = cleaned.match(/\{[\s\S]*\}/);
      if (match) {
        try {
          return JSON.parse(match[0]);
        } catch (innerErr) {
          throw new Error(`Failed to parse extracted JSON block: ${innerErr.message}`);
        }
      }
      throw new Error('Failed to parse Gemini response as JSON');
    }
  }

  /**
   * Generate a conversational chat response
   */
  async generateChatResponse(history, systemInstruction) {
    const modelsToTry = Array.from(new Set([this.modelName, 'gemini-2.0-flash', 'gemini-2.0-flash-lite', 'gemini-flash-latest']));
    let lastError = null;

    const contents = history.map(item => ({
      role: item.role === 'model' ? 'model' : 'user',
      parts: [{ text: item.parts[0].text }]
    }));

    for (const model of modelsToTry) {
      try {
        const payload = {
          contents,
          systemInstruction: {
            parts: [{ text: systemInstruction }]
          },
          generationConfig: {
            temperature: 0.7,
            maxOutputTokens: 1000
          }
        };

        const originalModel = this.modelName;
        this.modelName = model.replace('models/', '');
        const response = await this._request(payload);
        this.modelName = originalModel;

        const responseText = response.candidates?.[0]?.content?.parts?.[0]?.text;
        if (responseText) {
          return responseText;
        }
      } catch (err) {
        console.warn(`GeminiProvider: Failed chat request with model "${model}". Error: ${err.message}`);
        lastError = err;
        const msg = String(err.message || '').toLowerCase();
        if (msg.includes('429') || msg.includes('quota') || msg.includes('rate limit') || msg.includes('resource_exhausted')) {
          break;
        }
      }
    }

    throw lastError || new Error('All model attempts failed');
  }

  /**
   * Generate structured JSON response
   */
  async generateStructuredResponse(prompt, systemInstruction) {
    const modelsToTry = Array.from(new Set([this.modelName, 'gemini-2.0-flash', 'gemini-2.0-flash-lite', 'gemini-flash-latest']));
    let lastError = null;

    for (const model of modelsToTry) {
      try {
        const payload = {
          contents: [
            {
              role: 'user',
              parts: [{ text: prompt }]
            }
          ],
          systemInstruction: {
            parts: [{ text: systemInstruction }]
          },
          generationConfig: {
            responseMimeType: 'application/json',
            temperature: 0.2
          }
        };

        const originalModel = this.modelName;
        this.modelName = model.replace('models/', '');
        const response = await this._request(payload);
        this.modelName = originalModel;

        const responseText = response.candidates?.[0]?.content?.parts?.[0]?.text;
        if (responseText) {
          return this._parseJsonClean(responseText);
        }
      } catch (err) {
        console.warn(`GeminiProvider: Failed structured request with model "${model}". Error: ${err.message}`);
        lastError = err;
        const msg = String(err.message || '').toLowerCase();
        if (msg.includes('429') || msg.includes('quota') || msg.includes('rate limit') || msg.includes('resource_exhausted')) {
          break;
        }
      }
    }

    throw lastError || new Error('All structured model attempts failed');
  }

  /**
   * Generate structured JSON response with streaming support
   */
  async streamStructuredResponse(prompt, systemInstruction, onChunk) {
    const modelsToTry = Array.from(new Set([this.modelName, 'gemini-2.0-flash', 'gemini-2.0-flash-lite', 'gemini-flash-latest']));
    let lastError = null;

    for (const model of modelsToTry) {
      try {
        const payload = {
          contents: [
            {
              role: 'user',
              parts: [{ text: prompt }]
            }
          ],
          systemInstruction: {
            parts: [{ text: systemInstruction }]
          },
          generationConfig: {
            responseMimeType: 'application/json',
            temperature: 0.2
          }
        };

        const originalModel = this.modelName;
        this.modelName = model.replace('models/', '');
        const fullText = await this._streamRequest(payload, onChunk);
        this.modelName = originalModel;

        if (fullText) {
          return this._parseJsonClean(fullText);
        }
      } catch (err) {
        console.warn(`GeminiProvider: Failed streaming structured request with model "${model}". Error: ${err.message}`);
        lastError = err;
        const msg = String(err.message || '').toLowerCase();
        if (msg.includes('429') || msg.includes('quota') || msg.includes('rate limit') || msg.includes('resource_exhausted')) {
          break;
        }
      }
    }

    throw lastError || new Error('All streaming structured model attempts failed');
  }

  /**
   * Generate structured JSON response from an image (Gemini Vision)
   */
  async generateVisionResponse(imageBase64, mimeType, prompt, systemInstruction) {
    const modelsToTry = Array.from(new Set([this.modelName, 'gemini-2.0-flash', 'gemini-2.0-flash-lite', 'gemini-flash-latest']));
    let lastError = null;

    const cleanBase64 = typeof imageBase64 === 'string'
      ? imageBase64.replace(/^data:image\/\w+;base64,/, '').replace(/\s/g, '')
      : imageBase64;

    for (const model of modelsToTry) {
      try {
        const payload = {
          contents: [
            {
              role: 'user',
              parts: [
                { text: prompt },
                {
                  inlineData: {
                    mimeType,
                    data: cleanBase64
                  }
                }
              ]
            }
          ],
          systemInstruction: {
            parts: [{ text: systemInstruction }]
          },
          generationConfig: {
            responseMimeType: 'application/json',
            temperature: 0.2
          }
        };

        const originalModel = this.modelName;
        this.modelName = model.replace('models/', '');
        const response = await this._request(payload);
        this.modelName = originalModel;

        const responseText = response.candidates?.[0]?.content?.parts?.[0]?.text;
        if (responseText) {
          return this._parseJsonClean(responseText);
        }
      } catch (err) {
        console.warn(`GeminiProvider: Failed vision request with model "${model}". Trying fallback... Error: ${err.message}`);
        lastError = err;
      }
    }

    throw lastError || new Error('All vision model attempts failed');
  }
}

module.exports = GeminiProvider;
