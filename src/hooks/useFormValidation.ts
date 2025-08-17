import { useState, useCallback } from 'react';
import { CancellationFormData } from './useCancellationForm';
import { useCancellationLogging } from './useCancellationLogging';

interface ValidationErrors {
  [key: string]: string | null;
}

export function useFormValidation() {
  const [errors, setErrors] = useState<ValidationErrors>({});
  const { logValidationError } = useCancellationLogging();

  // Clear specific field error
  const clearError = useCallback((field: string) => {
    setErrors(prev => ({ ...prev, [field]: null }));
  }, []);

  // Clear all errors
  const clearAllErrors = useCallback(() => {
    setErrors({});
  }, []);

  // Set error for specific field
  const setError = useCallback((field: string, message: string) => {
    setErrors(prev => ({ ...prev, [field]: message }));
    logValidationError(field, message);
  }, [logValidationError]);

  // Validate Job Found Step 1
  const validateJobFoundStep1 = useCallback((formData: CancellationFormData): boolean => {
    const newErrors: ValidationErrors = {};

    if (formData.viaMigrateMate === null) {
      newErrors.viaMigrateMate = 'Please select whether you found this job with MigrateMate';
    }

    if (!formData.rolesAppliedCount) {
      newErrors.rolesAppliedCount = 'Please select how many roles you applied for';
    }

    if (!formData.companiesEmailedCount) {
      newErrors.companiesEmailedCount = 'Please select how many companies you emailed';
    }

    if (!formData.companiesInterviewedCount) {
      newErrors.companiesInterviewedCount = 'Please select how many companies you interviewed with';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  }, []);

  // Validate Job Found Step 2 (Feedback)
  const validateJobFoundStep2 = useCallback((formData: CancellationFormData): boolean => {
    const newErrors: ValidationErrors = {};

    if (formData.feedback.trim().length < 25) {
      newErrors.feedback = 'Please enter at least 25 characters so we can understand your feedback';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  }, []);

  // Validate Job Found Step 3 (Visa)
  const validateJobFoundStep3 = useCallback((formData: CancellationFormData): boolean => {
    const newErrors: ValidationErrors = {};

    if (formData.companyProvidesLawyer === null) {
      newErrors.companyProvidesLawyer = 'Please select whether your company is providing an immigration lawyer';
    }

    if (formData.viaMigrateMate && !formData.visaType) {
      newErrors.visaType = 'Please enter the type of visa you need';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  }, []);

  // Validate Still Looking Step 2 (Usage data)
  const validateStillLookingStep2 = useCallback((formData: CancellationFormData): boolean => {
    const newErrors: ValidationErrors = {};

    if (!formData.stillLookingRolesApplied) {
      newErrors.stillLookingRolesApplied = 'Please select how many roles you applied for';
    }

    if (!formData.stillLookingCompaniesEmailed) {
      newErrors.stillLookingCompaniesEmailed = 'Please select how many companies you emailed';
    }

    if (!formData.stillLookingCompaniesInterviewed) {
      newErrors.stillLookingCompaniesInterviewed = 'Please select how many companies you interviewed with';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  }, []);

  // Validate Still Looking Step 3 (Cancellation reason)
  const validateStillLookingStep3 = useCallback((formData: CancellationFormData): boolean => {
    const newErrors: ValidationErrors = {};

    if (!formData.cancellationReason) {
      newErrors.cancellationReason = 'To help us understand your experience, please select a reason for cancelling';
    }

    if (formData.cancellationReason) {
      if (formData.cancellationReason === 'Too expensive') {
        if (formData.cancellationDescription.trim().length === 0) {
          newErrors.cancellationDescription = 'Please provide the maximum amount you would be willing to pay';
        }
      } else {
        if (formData.cancellationDescription.trim().length < 25) {
          newErrors.cancellationDescription = 'Please enter at least 25 characters so we can understand your feedback';
        }
      }
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  }, []);

  // Check if Job Found Step 1 can continue
  const canJobFoundStep1Continue = useCallback((formData: CancellationFormData): boolean => {
    return formData.viaMigrateMate !== null && 
           formData.rolesAppliedCount !== null && 
           formData.companiesEmailedCount !== null && 
           formData.companiesInterviewedCount !== null;
  }, []);

  // Check if Job Found Step 2 can continue
  const canJobFoundStep2Continue = useCallback((formData: CancellationFormData): boolean => {
    return formData.feedback.trim().length >= 25;
  }, []);

  // Check if Job Found Step 3 can continue
  const canJobFoundStep3Continue = useCallback((formData: CancellationFormData): boolean => {
    return formData.companyProvidesLawyer !== null && 
           (formData.viaMigrateMate ? formData.visaType !== null : true);
  }, []);

  // Check if Still Looking Step 2 can continue
  const canStillLookingStep2Continue = useCallback((formData: CancellationFormData): boolean => {
    return formData.stillLookingRolesApplied !== null && 
           formData.stillLookingCompaniesEmailed !== null && 
           formData.stillLookingCompaniesInterviewed !== null;
  }, []);

  // Check if Still Looking Step 3 can continue
  const canStillLookingStep3Continue = useCallback((formData: CancellationFormData): boolean => {
    return formData.cancellationReason !== null && 
           (formData.cancellationReason === 'Too expensive' 
             ? formData.cancellationDescription.trim().length > 0
             : formData.cancellationDescription.trim().length >= 25);
  }, []);

  // Validate current step based on flow type and step number
  const validateCurrentStep = useCallback((formData: CancellationFormData): boolean => {
    if (formData.flowType === 'jobFound') {
      switch (formData.currentStep) {
        case 1:
          return validateJobFoundStep1(formData);
        case 2:
          return validateJobFoundStep2(formData);
        case 3:
          return validateJobFoundStep3(formData);
        default:
          return true;
      }
    } else if (formData.flowType === 'stillLooking') {
      switch (formData.currentStep) {
        case 2:
          return validateStillLookingStep2(formData);
        case 3:
          return validateStillLookingStep3(formData);
        default:
          return true;
      }
    }
    return true;
  }, [validateJobFoundStep1, validateJobFoundStep2, validateJobFoundStep3, validateStillLookingStep2, validateStillLookingStep3]);

  // Check if current step can continue
  const canCurrentStepContinue = useCallback((formData: CancellationFormData): boolean => {
    if (formData.flowType === 'jobFound') {
      switch (formData.currentStep) {
        case 1:
          return canJobFoundStep1Continue(formData);
        case 2:
          return canJobFoundStep2Continue(formData);
        case 3:
          return canJobFoundStep3Continue(formData);
        default:
          return true;
      }
    } else if (formData.flowType === 'stillLooking') {
      switch (formData.currentStep) {
        case 2:
          return canStillLookingStep2Continue(formData);
        case 3:
          return canStillLookingStep3Continue(formData);
        default:
          return true;
      }
    }
    return true;
  }, [canJobFoundStep1Continue, canJobFoundStep2Continue, canJobFoundStep3Continue, canStillLookingStep2Continue, canStillLookingStep3Continue]);

  // Get error for specific field
  const getFieldError = useCallback((field: string): string | null => {
    return errors[field] || null;
  }, [errors]);

  // Check if field has error
  const hasFieldError = useCallback((field: string): boolean => {
    return !!errors[field];
  }, [errors]);

  return {
    errors,
    clearError,
    clearAllErrors,
    setError,
    validateCurrentStep,
    canCurrentStepContinue,
    getFieldError,
    hasFieldError,
    
    // Specific validation functions
    validateJobFoundStep1,
    validateJobFoundStep2,
    validateJobFoundStep3,
    validateStillLookingStep2,
    validateStillLookingStep3,
    
    // Continue check functions
    canJobFoundStep1Continue,
    canJobFoundStep2Continue,
    canJobFoundStep3Continue,
    canStillLookingStep2Continue,
    canStillLookingStep3Continue
  };
}