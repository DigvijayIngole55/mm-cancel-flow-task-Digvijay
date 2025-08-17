import { useState, useCallback } from 'react';
import { validateInput, ValidationRule, ValidationRules, sanitizeInput, checkRateLimit } from '../lib/security';
import { CancellationFormData } from './useCancellationForm';

interface ValidationError {
  field: string;
  errors: string[];
}

interface UseSecureFormValidationReturn {
  errors: ValidationError[];
  hasFieldError: (field: string) => boolean;
  getFieldErrors: (field: string) => string[];
  validateField: (field: string, value: string, rules?: ValidationRule) => boolean;
  validateAllFields: (formData: CancellationFormData) => boolean;
  clearFieldError: (field: string) => void;
  clearAllErrors: () => void;
  sanitizeAndValidate: (field: string, value: string, rules?: ValidationRule) => { isValid: boolean; sanitizedValue: string };
  checkSubmissionRateLimit: (userId?: string) => boolean;
}

export function useSecureFormValidation(): UseSecureFormValidationReturn {
  const [errors, setErrors] = useState<ValidationError[]>([]);

  const setFieldError = useCallback((field: string, fieldErrors: string[]) => {
    setErrors(prev => {
      const filtered = prev.filter(error => error.field !== field);
      if (fieldErrors.length > 0) {
        return [...filtered, { field, errors: fieldErrors }];
      }
      return filtered;
    });
  }, []);

  const hasFieldError = useCallback((field: string) => {
    return errors.some(error => error.field === field);
  }, [errors]);

  const getFieldErrors = useCallback((field: string) => {
    const fieldError = errors.find(error => error.field === field);
    return fieldError?.errors || [];
  }, [errors]);

  const clearFieldError = useCallback((field: string) => {
    setErrors(prev => prev.filter(error => error.field !== field));
  }, []);

  const clearAllErrors = useCallback(() => {
    setErrors([]);
  }, []);

  const validateField = useCallback((field: string, value: string, customRules?: ValidationRule) => {
    // Get validation rules for the field
    const rules = customRules || getValidationRulesForField(field);
    if (!rules) return true;

    const result = validateInput(value, rules);
    setFieldError(field, result.errors);
    
    return result.isValid;
  }, [setFieldError]);

  const sanitizeAndValidate = useCallback((field: string, value: string, customRules?: ValidationRule) => {
    const rules = customRules || getValidationRulesForField(field);
    if (!rules) {
      return { isValid: true, sanitizedValue: sanitizeInput(value) };
    }

    const result = validateInput(value, rules);
    setFieldError(field, result.errors);
    
    return {
      isValid: result.isValid,
      sanitizedValue: result.sanitizedValue
    };
  }, [setFieldError]);

  const validateAllFields = useCallback((formData: CancellationFormData) => {
    const validationResults: boolean[] = [];

    // Validate based on current flow and step
    if (formData.flowType === 'jobFound') {
      if (typeof formData.currentStep === 'number' && formData.currentStep >= 2) {
        // Validate feedback field
        validationResults.push(validateField('feedback', formData.feedback));
      }
      if (typeof formData.currentStep === 'number' && formData.currentStep >= 3 && formData.viaMigrateMate) {
        // Validate visa type field
        validationResults.push(validateField('visaType', formData.visaType || ''));
      }
    } else if (formData.flowType === 'stillLooking') {
      if (typeof formData.currentStep === 'number' && formData.currentStep >= 3) {
        // Validate cancellation reason
        validationResults.push(validateField('cancellationReason', formData.cancellationReason || ''));
        
        // Validate cancellation description based on reason
        if (formData.cancellationReason && formData.cancellationReason !== 'Too expensive') {
          validationResults.push(validateField('cancellationDescription', formData.cancellationDescription));
        } else if (formData.cancellationReason === 'Too expensive') {
          validationResults.push(validateField('priceInput', formData.cancellationDescription));
        }
      }
    }

    return validationResults.every(result => result);
  }, [validateField]);

  const checkSubmissionRateLimit = useCallback((userId?: string) => {
    const identifier = userId || 'anonymous';
    return checkRateLimit(`form_submission_${identifier}`, 10, 15 * 60 * 1000); // 10 attempts per 15 minutes
  }, []);

  return {
    errors,
    hasFieldError,
    getFieldErrors,
    validateField,
    validateAllFields,
    clearFieldError,
    clearAllErrors,
    sanitizeAndValidate,
    checkSubmissionRateLimit
  };
}

// Helper function to get validation rules for specific fields
function getValidationRulesForField(field: string): ValidationRule | null {
  switch (field) {
    case 'feedback':
      return ValidationRules.feedback;
    case 'cancellationReason':
      return ValidationRules.cancellationReason;
    case 'cancellationDescription':
      return ValidationRules.cancellationDescription;
    case 'visaType':
      return ValidationRules.visaType;
    case 'priceInput':
      return ValidationRules.priceInput;
    default:
      return null;
  }
}

// Enhanced validation functions for specific form steps
export const SecureValidationHelpers = {
  // Job Found flow validations
  canJobFoundStep1Continue: (formData: CancellationFormData) => {
    return formData.viaMigrateMate !== null &&
           formData.rolesAppliedCount !== null &&
           formData.companiesEmailedCount !== null &&
           formData.companiesInterviewedCount !== null;
  },

  canJobFoundStep2Continue: (formData: CancellationFormData, validator: UseSecureFormValidationReturn) => {
    const isValid = validator.validateField('feedback', formData.feedback);
    return isValid && formData.feedback.trim().length >= 25;
  },

  canJobFoundStep3Continue: (formData: CancellationFormData, validator: UseSecureFormValidationReturn) => {
    const hasLawyer = formData.companyProvidesLawyer !== null;
    
    if (formData.viaMigrateMate && formData.companyProvidesLawyer !== null) {
      const visaTypeValid = validator.validateField('visaType', formData.visaType || '');
      return hasLawyer && visaTypeValid;
    }
    
    return hasLawyer;
  },

  // Still Looking flow validations
  canStillLookingStep2Continue: (formData: CancellationFormData) => {
    return formData.stillLookingRolesApplied !== null &&
           formData.stillLookingCompaniesEmailed !== null &&
           formData.stillLookingCompaniesInterviewed !== null;
  },

  canStillLookingStep3Continue: (formData: CancellationFormData, validator: UseSecureFormValidationReturn) => {
    if (!formData.cancellationReason) {
      validator.validateField('cancellationReason', '');
      return false;
    }

    if (formData.cancellationReason === 'Too expensive') {
      return validator.validateField('priceInput', formData.cancellationDescription);
    } else {
      return validator.validateField('cancellationDescription', formData.cancellationDescription);
    }
  }
};