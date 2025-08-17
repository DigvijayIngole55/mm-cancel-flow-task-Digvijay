import { useCallback, useState, useEffect } from 'react';
import { CancellationFormData, StepNumber, FlowType } from './useCancellationForm';
import { useCancellationLogging } from './useCancellationLogging';
import { saveCancellation, updateSubscriptionStatus, getUserSubscription, calculateDownsellOffer, getUserVariantOrAssign, DownsellOffer, calculateDaysUntilNextBilling, calculateNextBillingDate, formatBillingDate } from '../lib/cancellationService';

interface UseCancellationFlowProps {
  formData: CancellationFormData;
  setCurrentStep: (step: StepNumber) => void;
  setInitialFlow: () => void;
  setCompletedState: () => void;
  setOfferAcceptedState: () => void;
  updateFormData: (updates: Partial<CancellationFormData>) => void;
  updateDownsellVariant: (variant: 'A' | 'B') => void;
  userId?: string;
}

export function useCancellationFlow({
  formData,
  setCurrentStep,
  setInitialFlow,
  setCompletedState,
  setOfferAcceptedState,
  updateFormData,
  updateDownsellVariant,
  userId
}: UseCancellationFlowProps) {
  const { logStepCompletion, logOfferAcceptance, logJobFoundFlowData, logStillLookingFlowData } = useCancellationLogging();
  
  // State for subscription and downsell offer
  const [subscription, setSubscription] = useState<any>(null);
  const [downsellOffer, setDownsellOffer] = useState<DownsellOffer | null>(null);
  const [billingInfo, setBillingInfo] = useState<{
    daysUntilNextBilling: number;
    nextBillingDate: string;
  } | null>(null);

  // Load subscription data and generate downsell offer when user starts still looking flow
  useEffect(() => {
    if (formData.flowType === 'stillLooking' && userId && !subscription) {
      const loadSubscriptionAndOffer = async () => {
        try {
          const userSubscription = await getUserSubscription(userId);
          if (userSubscription) {
            setSubscription(userSubscription);
            
            // Calculate billing information
            const daysUntilNext = calculateDaysUntilNextBilling(userSubscription.created_at);
            const nextBillingDate = calculateNextBillingDate(userSubscription.created_at);
            const formattedDate = formatBillingDate(nextBillingDate);
            
            setBillingInfo({
              daysUntilNextBilling: daysUntilNext,
              nextBillingDate: formattedDate
            });
            
            // Get persistent variant for this user (or assign if first time)
            const variant = await getUserVariantOrAssign(userId);
            const offer = calculateDownsellOffer(userSubscription.monthly_price, variant);
            
            setDownsellOffer(offer);
            updateDownsellVariant(variant);
          }
        } catch (error) {
          console.error('Error loading subscription for downsell offer:', error);
        }
      };
      
      loadSubscriptionAndOffer();
    }
  }, [formData.flowType, userId, subscription, updateDownsellVariant]);

  // Save cancellation data to database
  const saveCancellationData = useCallback(async (flowType: 'jobFound' | 'stillLooking') => {
    if (!userId) {
      console.warn('No userId provided, skipping database save');
      return;
    }

    try {
      // Get user's subscription
      const subscription = await getUserSubscription(userId);
      
      if (!subscription) {
        console.error('No active subscription found for user:', userId);
        return;
      }
      
      // Prepare cancellation data
      const cancellationData = {
        user_id: userId,
        subscription_id: subscription.id,
        downsell_variant: formData.downsellVariant || 'A' as const, // Use assigned variant or default to A
        flow_type: flowType,
        accepted_downsell: formData.offerAccepted || false,
        roles_applied_count: (flowType === 'jobFound' ? formData.rolesAppliedCount : formData.stillLookingRolesApplied) || undefined,
        companies_emailed_count: (flowType === 'jobFound' ? formData.companiesEmailedCount : formData.stillLookingCompaniesEmailed) || undefined,
        companies_interviewed_count: (flowType === 'jobFound' ? formData.companiesInterviewedCount : formData.stillLookingCompaniesInterviewed) || undefined,
        feedback: formData.feedback || undefined,
        via_migrate_mate: formData.viaMigrateMate || undefined,
        company_provides_lawyer: formData.companyProvidesLawyer || undefined,
        visa_type: formData.visaType || undefined,
        reason: formData.cancellationReason && formData.cancellationDescription 
          ? `${formData.cancellationReason} - ${formData.cancellationDescription}`
          : formData.cancellationReason || formData.cancellationDescription || undefined
      };

      // Save cancellation data
      await saveCancellation(cancellationData);
      
      // Update subscription status to pending_cancellation
      await updateSubscriptionStatus(subscription.id);
      
      console.log('Cancellation data saved successfully for user:', userId);
    } catch (error) {
      console.error('Error saving cancellation data:', error);
    }
  }, [formData, userId]);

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
      
      // Save cancellation data to database
      saveCancellationData('jobFound');
      
      updateFormData(finalData);
    }
  }, [formData, setCurrentStep, updateFormData, logStepCompletion, logJobFoundFlowData, saveCancellationData]);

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
      
      // Save cancellation data to database
      saveCancellationData('stillLooking');
      
      updateFormData(finalData);
    }
  }, [formData, setCurrentStep, updateFormData, logStepCompletion, logStillLookingFlowData, saveCancellationData]);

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
    shouldShowBackButton,
    downsellOffer,
    billingInfo
  };
}