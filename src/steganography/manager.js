export class StegoPuzzleManager {
  constructor() {
    this.zeroWidthChars = {
      ZWSP: '\u200B',  // Zero width space
      ZWNJ: '\u200C',  // Zero width non-joiner
      ZWJ: '\u200D',   // Zero width joiner
      LRM: '\u200E',   // Left-to-right mark
      RLM: '\u200F',   // Right-to-left mark
      WJ: '\u2060',    // Word joiner
      ISS: '\u206A',   // Inhibit symmetric swapping
      ASS: '\u206B',   // Activate symmetric swapping
      IAFS: '\u206C',  // Inhibit arabic form shaping
      AAFS: '\u206D',  // Activate arabic form shaping
      NADS: '\u206E',  // National digit shapes
      NODS: '\u206F'   // Nominal digit shapes
    };

    this.patterns = {
      quantum: {
        prefix: '【𝚀𝚄𝙰𝙽𝚃𝚄𝙼】',
        separator: '∎∎∎',
        encoding: 'binary',
        delimiters: [
          { opening: '∎∎∎', closing: '∎∎∎' },
          { opening: '∎∎', closing: '∎∎' },
          { opening: '∎', closing: '∎' }
        ]
      },
      orbital: {
        prefix: '◉',
        separator: '◯',
        encoding: 'trinary',
        delimiters: [
          { opening: '◒', closing: '◓' },
          { opening: '◐', closing: '◑' },
          { opening: '◯', closing: '◯' }
        ]
      },
      glitch: {
        prefix: '[ERR0R]',
        separator: '',
        encoding: 'random',
        delimiters: [
          { opening: '▓▒░', closing: '░▒▓' },
          { opening: '▓▒', closing: '▒▓' },
          { opening: '█', closing: '█' }
        ]
      },
      void: {
        prefix: '✧･ﾟ:*',
        separator: '⋆⋆⋆',
        encoding: 'binary',
        delimiters: [
          { opening: '⋆⋆⋆', closing: '⋆⋆⋆' },
          { opening: '⋆⋆', closing: '⋆⋆' },
          { opening: '⋆', closing: '⋆' }
        ]
      }
    };
  }

  async createPuzzle({ template, message, secret, difficulty = 'medium' }) {
    const templateName = typeof template === 'string' ? template : template?.name;
    const pattern = this.patterns[templateName];
    if (!pattern) {
      throw new Error(`Unknown puzzle template: ${templateName}`);
    }

    const encodedText = await this.encodeSecret(message, secret, {
      pattern: pattern.encoding,
      difficulty
    });

    const templateObj = typeof template === 'string'
      ? { name: templateName, ...pattern }
      : template;

    return this.applyTemplate(encodedText, templateObj);
  }

  async encodeSecret(message, secret, options = {}) {
    const { pattern, difficulty = 'medium' } = options;
    const binarySecret = this.textToBinary(secret);

    switch (pattern) {
      case 'binary':
        return this.binaryEncode(message, binarySecret, difficulty);
      case 'trinary':
        return this.trinaryEncode(message, binarySecret, difficulty);
      case 'random':
        return this.randomEncode(message, binarySecret, difficulty);
      default:
        throw new Error('Invalid encoding pattern');
    }
  }

  getNoiseChars(excluded) {
    const excludedSet = new Set(excluded);
    return Object.values(this.zeroWidthChars).filter(char => !excludedSet.has(char));
  }

  pickRandomChar(chars) {
    return chars[Math.floor(Math.random() * chars.length)];
  }

  interleaveSecret(message, symbols, symbolMap, noiseChars, noiseChance = 0) {
    let encoded = '';
    let symbolIndex = 0;

    for (const char of message) {
      encoded += char;

      if (noiseChance > 0 && Math.random() < noiseChance) {
        encoded += this.pickRandomChar(noiseChars);
      }

      if (symbolIndex < symbols.length) {
        encoded += symbolMap[symbols[symbolIndex]];
        symbolIndex++;
      }
    }

    while (symbolIndex < symbols.length) {
      if (noiseChance > 0 && Math.random() < noiseChance) {
        encoded += this.pickRandomChar(noiseChars);
      }
      encoded += symbolMap[symbols[symbolIndex]];
      symbolIndex++;
    }

    return encoded;
  }

  binaryEncode(message, binarySecret, difficulty) {
    const symbolMap = {
      '1': this.zeroWidthChars.ZWSP,
      '0': this.zeroWidthChars.ZWNJ
    };
    const noiseChars = this.getNoiseChars(Object.values(symbolMap));
    const noiseChance = difficulty === 'hard' ? 0.3 : 0;
    return this.interleaveSecret(message, binarySecret, symbolMap, noiseChars, noiseChance);
  }

  trinaryEncode(message, binarySecret, difficulty) {
    const trinarySecret = this.binaryToTrinary(binarySecret);
    const symbolMap = {
      '0': this.zeroWidthChars.ZWSP,
      '1': this.zeroWidthChars.ZWNJ,
      '2': this.zeroWidthChars.ZWJ
    };
    const noiseChars = this.getNoiseChars(Object.values(symbolMap));
    const noiseChance = difficulty === 'hard' ? 0.3 : 0;
    return this.interleaveSecret(message, trinarySecret, symbolMap, noiseChars, noiseChance);
  }

  randomEncode(message, binarySecret, difficulty) {
    const symbolMap = {
      '1': this.zeroWidthChars.WJ,
      '0': this.zeroWidthChars.LRM
    };
    const noiseChars = this.getNoiseChars(Object.values(symbolMap));
    const noiseChance = difficulty === 'hard' ? 0.5 : 0.3;
    return this.interleaveSecret(message, binarySecret, symbolMap, noiseChars, noiseChance);
  }

  textToBinary(text) {
    const bytes = new TextEncoder().encode(text);
    return Array.from(bytes, byte => byte.toString(2).padStart(8, '0')).join('');
  }

  binaryToTrinary(binary) {
    if (!binary) {
      return '';
    }
    // Prefix '1' preserves leading zero bits across arbitrary bit lengths.
    return BigInt(`0b1${binary}`).toString(3);
  }

  trinaryToBinary(trinary) {
    if (!trinary) {
      return '';
    }
    let value = 0n;
    for (const digit of trinary) {
      value = value * 3n + BigInt(digit);
    }
    return value.toString(2).slice(1);
  }

  getRandomZeroWidth() {
    const chars = Object.values(this.zeroWidthChars);
    return this.pickRandomChar(chars);
  }

  applyTemplate(encodedText, template) {
    const patternConfig = this.patterns[template?.name];
    const prefix = template?.prefix ?? patternConfig?.prefix ?? '';
    const opening =
      template?.pattern?.opening ??
      template?.opening ??
      template?.separator ??
      patternConfig?.separator ??
      '';
    const closing =
      template?.pattern?.closing ??
      template?.closing ??
      template?.separator ??
      patternConfig?.separator ??
      '';
    return `${prefix}${opening}${encodedText}${closing}`;
  }

  // Decoding methods
  async decodePuzzle(encodedText) {
    const template = this.detectTemplate(encodedText);
    const stripped = this.stripTemplate(encodedText, template);
    return this.decodeSecret(stripped, template.encoding);
  }

  detectTemplate(encodedText) {
    for (const [name, pattern] of Object.entries(this.patterns)) {
      if (encodedText.startsWith(pattern.prefix)) {
        return { name, ...pattern };
      }
    }
    throw new Error('Unknown puzzle template');
  }

  stripTemplate(encodedText, template) {
    const body = encodedText.startsWith(template.prefix)
      ? encodedText.slice(template.prefix.length)
      : encodedText;

    const delimiters = template.delimiters || [
      { opening: template.separator, closing: template.separator }
    ];

    for (const { opening, closing } of delimiters) {
      if (
        opening &&
        closing &&
        body.startsWith(opening) &&
        body.endsWith(closing) &&
        body.length >= opening.length + closing.length
      ) {
        return body.slice(opening.length, body.length - closing.length);
      }
    }

    if (template.separator) {
      const parts = body.split(template.separator);
      if (parts.length >= 2) {
        return parts[1];
      }
    }

    return body;
  }

  decodeSecret(text, encoding) {
    const decoders = {
      binary: {
        [this.zeroWidthChars.ZWSP]: '1',
        [this.zeroWidthChars.ZWNJ]: '0'
      },
      trinary: {
        [this.zeroWidthChars.ZWSP]: '0',
        [this.zeroWidthChars.ZWNJ]: '1',
        [this.zeroWidthChars.ZWJ]: '2'
      },
      random: {
        [this.zeroWidthChars.WJ]: '1',
        [this.zeroWidthChars.LRM]: '0'
      }
    };

    const symbolMap = decoders[encoding];
    if (!symbolMap) {
      throw new Error(`Invalid encoding pattern: ${encoding}`);
    }

    const zwSet = new Set(Object.values(this.zeroWidthChars));
    let encoded = '';
    let visibleText = '';

    for (const char of text) {
      if (zwSet.has(char)) {
        if (symbolMap[char] !== undefined) {
          encoded += symbolMap[char];
        }
      } else {
        visibleText += char;
      }
    }

    const binary = encoding === 'trinary' ? this.trinaryToBinary(encoded) : encoded;

    return {
      visibleText,
      hiddenMessage: this.binaryToText(binary)
    };
  }

  binaryToText(binary) {
    if (!binary) {
      return '';
    }
    const bytes = (binary.match(/.{8}/g) || []).map(byte => parseInt(byte, 2));
    return new TextDecoder().decode(new Uint8Array(bytes));
  }
}