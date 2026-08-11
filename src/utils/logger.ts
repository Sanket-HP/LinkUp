const sanitizeLogArg = (arg: any): any => {
  if (typeof arg === 'string') {
    return arg
      .replace(/(privateKey|secretKey|sessionKey|password|token)\s*[:=]\s*["']?[^"'\s]+["']?/gi, '$1: [REDACTED]')
      .replace(/lk_sec_[a-zA-Z0-9_-]+/gi, '[REDACTED_KEY]');
  }
  if (typeof arg === 'object' && arg !== null) {
    try {
      const stringified = JSON.stringify(arg);
      if (stringified.includes('privateKey') || stringified.includes('sessionKey')) {
        return '[REDACTED_OBJECT]';
      }
    } catch {
      return arg;
    }
  }
  return arg;
};

export const logger = {
  info: (tag: string, ...args: any[]) => {
    const cleanArgs = args.map(sanitizeLogArg);
    console.log(`[LinkUp:${tag}]`, ...cleanArgs);
  },
  warn: (tag: string, ...args: any[]) => {
    const cleanArgs = args.map(sanitizeLogArg);
    console.warn(`[LinkUp:${tag}]`, ...cleanArgs);
  },
  error: (tag: string, ...args: any[]) => {
    const cleanArgs = args.map(sanitizeLogArg);
    console.error(`[LinkUp:${tag}]`, ...cleanArgs);
  },
  debug: (tag: string, ...args: any[]) => {
    if (__DEV__) {
      const cleanArgs = args.map(sanitizeLogArg);
      console.log(`[DEBUG:${tag}]`, ...cleanArgs);
    }
  },
};
