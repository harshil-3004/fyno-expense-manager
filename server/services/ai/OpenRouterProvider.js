const https = require('https');
const AIProvider = require('./AIProvider');
const config = require('../../config');

/**
 * OpenRouter Provider
 * Fallback provider implementing AIProvider interface via OpenRouter chat completions API.
 * Uses model configured in config.openrouterModel by default.
 */
class OpenRouterProvider extends AIProvider {
  constructor(options = {}) {
    super();
    const rawKey = options.apiKey || config.openrouterApiKey || '';
    this.apiKey = rawKey.split('#')[0].trim();
    this.modelName = options.modelName || config.openrouterModel || 'qwen/qwen-2.5-7b-instruct';
  }

  _getApiKey() {
    const raw = this.apiKey || config.openrouterApiKey || process.env.OPENROUTER_API_KEY || '';
    return raw.split('#')[0].trim();
  }

  /**
   * Helper to execute HTTPS POST request to OpenRouter API
   */
  _request(payload, timeoutMs = 15000) {
    return new Promise((resolve, reject) => {
      const apiKey = this._getApiKey();
      if (!apiKey) {
        return reject(new Error('OpenRouter API key is not configured (OPENROUTER_API_KEY)'));
      }

      const url = 'https://openrouter.ai/api/v1/chat/completions';
      const postData = JSON.stringify(payload);

      const options = {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${apiKey}`,
          'HTTP-Referer': 'https://fyno.app',
          'X-Title': 'Fyno AI',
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
              reject(new Error('Failed to parse OpenRouter response as JSON'));
            }
          } else {
            let errorMsg = `OpenRouter API returned status ${res.statusCode}`;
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
        reject(new Error('OpenRouter API call timed out'));
      });

      req.on('error', (err) => {
        reject(err);
      });

      req.write(postData);
      req.end();
    });
  }

  /**
   * Helper to perform HTTPS SSE streaming POST request to OpenRouter
   */
  _streamRequest(payload, onChunk, timeoutMs = 15000) {
    return new Promise((resolve, reject) => {
      const apiKey = this._getApiKey();
      if (!apiKey) {
        return reject(new Error('OpenRouter API key is not configured (OPENROUTER_API_KEY)'));
      }

      const url = 'https://openrouter.ai/api/v1/chat/completions';
      const postData = JSON.stringify(payload);

      const options = {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${apiKey}`,
          'HTTP-Referer': 'https://fyno.app',
          'X-Title': 'Fyno AI',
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
          res.on('end', () => reject(new Error(`OpenRouter Stream API error ${res.statusCode}: ${errBody}`)));
          return;
        }

        res.on('data', (chunk) => {
          buffer += chunk.toString('utf8');
          const lines = buffer.split('\n');
          buffer = lines.pop() || '';

          for (const line of lines) {
            const trimmed = line.trim();
            if (trimmed.startsWith('data: ')) {
              const dataStr = trimmed.slice(6);
              if (dataStr === '[DONE]') continue;
              try {
                const parsed = JSON.parse(dataStr);
                const textChunk = parsed.choices?.[0]?.delta?.content;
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
        reject(new Error('OpenRouter Streaming API timed out'));
      });

      req.on('error', (err) => {
        reject(err);
      });

      req.write(postData);
      req.end();
    });
  }

  /**
   * Helper to safely parse JSON response
   */
  _parseJsonClean(rawText) {
    if (!rawText) throw new Error('Empty response received from OpenRouter');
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
          throw new Error(`Failed to parse OpenRouter extracted JSON block: ${innerErr.message}`);
        }
      }
      throw new Error('Failed to parse OpenRouter response as JSON');
    }
  }

  async generate(prompt, options = {}) {
    const model = options.model || this.modelName;
    const payload = {
      model,
      messages: [
        ...(options.systemInstruction ? [{ role: 'system', content: options.systemInstruction }] : []),
        { role: 'user', content: prompt }
      ],
      temperature: options.temperature || 0.7
    };

    const response = await this._request(payload);
    return response.choices?.[0]?.message?.content || '';
  }

  async generateStructured(prompt, systemInstruction, options = {}) {
    return this.generateStructuredResponse(prompt, systemInstruction, options);
  }

  async generateStructuredResponse(prompt, systemInstruction, options = {}) {
    const model = options.model || this.modelName;
    const payload = {
      model,
      messages: [
        { role: 'system', content: systemInstruction },
        { role: 'user', content: prompt }
      ],
      response_format: { type: 'json_object' },
      temperature: 0.2
    };

    const response = await this._request(payload);
    const content = response.choices?.[0]?.message?.content;
    if (!content) {
      throw new Error('OpenRouter returned empty choices content');
    }

    return this._parseJsonClean(content);
  }

  async streamStructured(prompt, systemInstruction, onChunk, options = {}) {
    const model = options.model || this.modelName;
    const payload = {
      model,
      messages: [
        { role: 'system', content: systemInstruction },
        { role: 'user', content: prompt }
      ],
      response_format: { type: 'json_object' },
      stream: true,
      temperature: 0.2
    };

    const fullText = await this._streamRequest(payload, onChunk);
    if (!fullText) {
      throw new Error('OpenRouter streaming returned empty response');
    }

    return this._parseJsonClean(fullText);
  }

  async generateChatResponse(history, systemInstruction) {
    const messages = [{ role: 'system', content: systemInstruction }];
    for (const item of history) {
      const role = item.role === 'model' ? 'assistant' : 'user';
      const text = item.parts?.[0]?.text || '';
      messages.push({ role, content: text });
    }

    const payload = {
      model: this.modelName,
      messages,
      temperature: 0.7
    };

    const response = await this._request(payload);
    return response.choices?.[0]?.message?.content || '';
  }

  /**
   * Generates a structured JSON response from an image (Vision) via OpenRouter.
   */
  async generateVisionResponse(imageBase64, mimeType, prompt, systemInstruction, options = {}) {
    const model = options.model || config.openrouterVisionModel || config.openrouterModel || 'qwen/qwen-2.5-7b-instruct';

    const cleanBase64 = typeof imageBase64 === 'string'
      ? imageBase64.replace(/^data:image\/\w+;base64,/, '').replace(/\s/g, '')
      : imageBase64;

    const imageUrl = `data:${mimeType || 'image/jpeg'};base64,${cleanBase64}`;

    const payload = {
      model,
      messages: [
        { role: 'system', content: systemInstruction },
        {
          role: 'user',
          content: [
            { type: 'text', text: prompt },
            {
              type: 'image_url',
              image_url: { url: imageUrl }
            }
          ]
        }
      ],
      response_format: { type: 'json_object' },
      temperature: 0.2
    };

    const response = await this._request(payload);
    const content = response.choices?.[0]?.message?.content;
    if (!content) {
      throw new Error('OpenRouter Vision returned empty response');
    }

    return this._parseJsonClean(content);
  }
}

module.exports = OpenRouterProvider;
