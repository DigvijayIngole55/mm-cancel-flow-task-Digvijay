import { useState, useEffect, useCallback } from 'react';
import { generateCSRFToken, validateCSRFToken, CSRFToken } from '../lib/security';

interface UseCSRFProtectionReturn {
  csrfToken: string | null;
  isTokenValid: boolean;
  refreshToken: () => void;
  validateSubmission: (submittedToken?: string) => boolean;
}

export function useCSRFProtection(): UseCSRFProtectionReturn {
  const [tokenData, setTokenData] = useState<CSRFToken | null>(null);
  const [isTokenValid, setIsTokenValid] = useState(false);

  // Generate initial token
  useEffect(() => {
    const newToken = generateCSRFToken();
    setTokenData(newToken);
    setIsTokenValid(true);
    
    // Store in sessionStorage for persistence across component re-renders
    if (typeof window !== 'undefined') {
      sessionStorage.setItem('csrf_token', JSON.stringify(newToken));
    }
  }, []);

  // Refresh token manually
  const refreshToken = useCallback(() => {
    const newToken = generateCSRFToken();
    setTokenData(newToken);
    setIsTokenValid(true);
    
    if (typeof window !== 'undefined') {
      sessionStorage.setItem('csrf_token', JSON.stringify(newToken));
    }
  }, []);

  // Validate token on submission
  const validateSubmission = useCallback((submittedToken?: string) => {
    if (!tokenData) return false;
    
    // Use provided token or current token
    const tokenToValidate = submittedToken || tokenData.token;
    const isValid = validateCSRFToken(tokenData, tokenToValidate);
    
    if (!isValid) {
      setIsTokenValid(false);
      console.warn('CSRF token validation failed');
    }
    
    return isValid;
  }, [tokenData]);

  // Check token expiration periodically
  useEffect(() => {
    if (!tokenData) return;

    const checkExpiration = () => {
      if (Date.now() > tokenData.expires) {
        setIsTokenValid(false);
        refreshToken();
      }
    };

    const interval = setInterval(checkExpiration, 60000); // Check every minute
    return () => clearInterval(interval);
  }, [tokenData, refreshToken]);

  return {
    csrfToken: tokenData?.token || null,
    isTokenValid,
    refreshToken,
    validateSubmission
  };
}