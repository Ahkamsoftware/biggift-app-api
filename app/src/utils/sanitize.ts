
export const sanitizeInput = (input: string): string => {
  if (typeof input !== 'string') return '';
  
  return input
    .replace(/[<>]/g, '') // Remove potential HTML tags
    .replace(/javascript:/gi, '') // Remove javascript: protocol
    .replace(/on\w+=/gi, '') // Remove event handlers
    .replace(/data:/gi, '') // Remove data: URLs
    .replace(/vbscript:/gi, '') // Remove vbscript: protocol
    .trim()
    .slice(0, 1000); // Limit length to prevent DoS
};

export const sanitizeHtml = (input: string): string => {
  if (typeof input !== 'string') return '';
  
  const div = document.createElement('div');
  div.textContent = input;
  return div.innerHTML;
};

// Enhanced rate limiting with multiple strategies
export const createRateLimiter = (maxAttempts: number, windowMs: number) => {
  const attempts = new Map<string, number[]>();
  
  // Clean up old entries periodically
  setInterval(() => {
    const now = Date.now();
    attempts.forEach((times, key) => {
      const validTimes = times.filter(time => now - time < windowMs);
      if (validTimes.length === 0) {
        attempts.delete(key);
      } else {
        attempts.set(key, validTimes);
      }
    });
  }, windowMs);
  
  return (identifier: string): boolean => {
    // Sanitize identifier
    const sanitizedId = sanitizeInput(identifier);
    if (!sanitizedId) return false;
    
    const now = Date.now();
    const userAttempts = attempts.get(sanitizedId) || [];
    
    // Remove attempts outside the window
    const validAttempts = userAttempts.filter(time => now - time < windowMs);
    
    if (validAttempts.length >= maxAttempts) {
      return false; // Rate limited
    }
    
    validAttempts.push(now);
    attempts.set(sanitizedId, validAttempts);
    return true; // Allowed
  };
};

// URL validation
export const validateUrl = (url: string): boolean => {
  try {
    const parsed = new URL(url);
    return ['http:', 'https:'].includes(parsed.protocol);
  } catch {
    return false;
  }
};

// Email validation
export const validateEmail = (email: string): boolean => {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email) && email.length <= 254;
};

// Phone validation
export const validatePhone = (phone: string): boolean => {
  const phoneRegex = /^[\+]?[0-9\s\-\(\)]{1,20}$/;
  return phoneRegex.test(phone);
};

// Prevent XSS in dynamic content
export const escapeHtml = (text: string): string => {
  const map: Record<string, string> = {
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#039;'
  };
  return text.replace(/[&<>"']/g, (m) => map[m]);
};
