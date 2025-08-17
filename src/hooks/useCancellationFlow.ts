import { useCallback } from 'react';
import { CancellationFormData, StepNumber, FlowType } from './useCancellationForm';
import { useCancellationLogging } from './useCancellationLogging';

interface UseCancellationFlowProps {
  formData: CancellationFormData;
  setCurrentStep: (step: StepNumber) => void;
  setInitialFlow: () => void;
  setCompletedState: () => void;
  setOfferAcceptedState: () => void;
  updateFormData: (updates: Partial<CancellationFormData>) => void;
}

export function useCancellationFlow({
  formData,
  setCurrentStep,
  setInitialFlow,
  setCompletedState,
  setOfferAcceptedState,
  updateFormData
}: UseCancellationFlowProps) {
  const { logStepCompletion, logOfferAcceptance, logJobFoundFlowData, logStillLookingFlowData } = useCancellationLogging();

  // Handle back button navigation
  const handleBack = useCallback(() => {
    if (formData.currentStep === 1) {
      setInitialFlow();
    } else if (typeof formData.currentStep === 'number' && formData.currentStep > 1) {
      setCurrentStep((formData.currentStep - 1) as StepNumber);
    }
  }, [formData.currentStep, setInitialFlow, setCurrentStep]);

  // Handle next step navigation for Job Found flow
  const handleJobFoundNext = useCallback(() => {
    if (typeof formData.currentStep === 'number' && formData.currentStep < 3) {
      const nextStep = (formData.currentStep + 1) as StepNumber;
      
      // Log step completion for analytics
      logStepCompletion(formData.currentStep, {
        step: formData.currentStep,
        data: formData.currentStep === 1 ? {
          viaMigrateMate: formData.viaMigrateMate,
          rolesApplied: formData.rolesAppliedCount,
          companiesEmailed: formData.companiesEmailedCount,
          companiesInterviewed: formData.companiesInterviewedCount
        } : formData.currentStep === 2 ? {
          feedback: formData.feedback,
          feedbackLength: formData.feedback.length
        } : {}
      });
      
      setCurrentStep(nextStep);
    } else if (formData.currentStep === 3) {
      // Save data before moving to final step
      const finalData: Partial<CancellationFormData> = {
        currentStep: 'final' as StepNumber,
        completedAt: new Date()
      };
      
      // Log complete job found flow data
      logJobFoundFlowData({
        flowType: formData.flowType,
        viaMigrateMate: formData.viaMigrateMate,
        jobSearchData: {
          rolesApplied: formData.rolesAppliedCount,
          companiesEmailed: formData.companiesEmailedCount,
          companiesInterviewed: formData.companiesInterviewedCount
        },
        feedback: formData.feedback,
        visaData: {
          companyProvidesLawyer: formData.companyProvidesLawyer,
          visaType: formData.visaType
        },
        timestamps: {
          started: formData.timestamp,
          completed: new Date()
        }
      });
      
      updateFormData(finalData);
    }
  }, [formData, setCurrentStep, updateFormData, logStepCompletion, logJobFoundFlowData]);

  // Handle Still Looking offer acceptance
  const handleStillLookingOfferAccepted = useCallback(() => {
    // Log offer acceptance
    logOfferAcceptance({
      flowType: formData.flowType,
      offerAccepted: true,
      timestamp: formData.timestamp,
      completedAt: new Date()
    });
    
    setOfferAcceptedState();
  }, [formData, setOfferAcceptedState, logOfferAcceptance]);

  // Handle next step navigation for Still Looking flow
  const handleStillLookingNext = useCallback(() => {
    if (typeof formData.currentStep === 'number' && formData.currentStep < 3) {
      const nextStep = (formData.currentStep + 1) as StepNumber;
      
      // Log step completion for analytics
      logStepCompletion(formData.currentStep, {
        step: formData.currentStep,
        data: formData.currentStep === 1 ? {
          offerAccepted: formData.offerAccepted
        } : formData.currentStep === 2 ? {
          rolesApplied: formData.stillLookingRolesApplied,
          companiesEmailed: formData.stillLookingCompaniesEmailed,
          companiesInterviewed: formData.stillLookingCompaniesInterviewed
        } : {}
      });
      
      setCurrentStep(nextStep);
    } else if (formData.currentStep === 3) {
      // Save data before moving to final step
      const finalData: Partial<CancellationFormData> = {
        currentStep: 'final' as StepNumber,
        completedAt: new Date()
      };
      
      // Log complete still looking flow data
      logStillLookingFlowData({
        flowType: formData.flowType,
        offerAccepted: formData.offerAccepted,
        usageData: {
          rolesApplied: formData.stillLookingRolesApplied,
          companiesEmailed: formData.stillLookingCompaniesEmailed,
          companiesInterviewed: formData.stillLookingCompaniesInterviewed
        },
        cancellationReason: formData.cancellationReason,
        cancellationDescription: formData.cancellationDescription,
        timestamps: {
          started: formData.timestamp,
          completed: new Date()
        }
      });
      
      updateFormData(finalData);
    }
  }, [formData, setCurrentStep, updateFormData, logStepCompletion, logStillLookingFlowData]);

  // Handle offer declined in Still Looking step 1
  const handleStillLookingOfferDeclined = useCallback(() => {
    updateFormData({ 
      offerAccepted: false,
      currentStep: 2 
    });
  }, [updateFormData]);

  // Get dynamic step title based on current state
  const getStepTitle = useCallback(() => {
    if (formData.flowType === 'initial') return 'Subscription Cancellation';
    if (formData.currentStep === 'final') return 'Subscription Cancelled';
    if (formData.currentStep === 'offerAccepted') return 'Subscription Modified';
    return `Step ${formData.currentStep} of 3`;
  }, [formData.flowType, formData.currentStep]);

  // Check if we should show progress bar
  const shouldShowProgressBar = useCallback(() => {
    return ((formData.flowType === 'jobFound' || formData.flowType === 'stillLooking') && 
            typeof formData.currentStep === 'number');
  }, [formData.flowType, formData.currentStep]);

  // Check if back button should be shown
  const shouldShowBackButton = useCallback(() => {
    return formData.flowType !== 'initial';
  }, [formData.flowType]);

  return {
    handleBack,
    handleJobFoundNext,
    handleStillLookingNext,
    handleStillLookingOfferAccepted,
    handleStillLookingOfferDeclined,
    getStepTitle,
    shouldShowProgressBar,
    shouldShowBackButton
  };
}