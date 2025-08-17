import { useState, useCallback } from 'react';
import { DownsellVariant } from '../lib/cancellationService';

export type FlowType = 'initial' | 'jobFound' | 'stillLooking';
export type StepNumber = 1 | 2 | 3 | 'final' | 'offerAccepted';
export type VisaType = 'h1b' | 'o1' | 'eb1' | 'eb2' | 'tn' | 'other';

export interface CancellationFormData {
  flowType: FlowType;
  currentStep: StepNumber;
  viaMigrateMate: boolean | null;
  rolesAppliedCount: string | null;
  companiesEmailedCount: string | null;
  companiesInterviewedCount: string | null;
  feedback: string;
  companyProvidesLawyer: boolean | null;
  visaType: VisaType | null;
  offerAccepted: boolean | null;
  stillLookingRolesApplied: string | null;
  stillLookingCompaniesEmailed: string | null;
  stillLookingCompaniesInterviewed: string | null;
  cancellationReason: string | null;
  cancellationDescription: string;
  downsellVariant: DownsellVariant | null;
  timestamp: Date;
  completedAt?: Date;
}

const initialFormData: CancellationFormData = {
  flowType: 'initial',
  currentStep: 1,
  viaMigrateMate: null,
  rolesAppliedCount: null,
  companiesEmailedCount: null,
  companiesInterviewedCount: null,
  feedback: '',
  companyProvidesLawyer: null,
  visaType: null,
  offerAccepted: null,
  stillLookingRolesApplied: null,
  stillLookingCompaniesEmailed: null,
  stillLookingCompaniesInterviewed: null,
  cancellationReason: null,
  cancellationDescription: '',
  downsellVariant: null,
  timestamp: new Date()
};

export function useCancellationForm() {
  const [formData, setFormData] = useState<CancellationFormData>(initialFormData);

  const resetForm = useCallback(() => {
    setFormData({
      ...initialFormData,
      timestamp: new Date()
    });
  }, []);

  const updateFormData = useCallback((updates: Partial<CancellationFormData>) => {
    setFormData(prev => ({ ...prev, ...updates }));
  }, []);

  // Job Found flow field updates
  const updateViaMigrateMate = useCallback((value: boolean) => {
    updateFormData({ viaMigrateMate: value });
  }, [updateFormData]);

  const updateRolesApplied = useCallback((value: string) => {
    updateFormData({ rolesAppliedCount: value });
  }, [updateFormData]);

  const updateCompaniesEmailed = useCallback((value: string) => {
    updateFormData({ companiesEmailedCount: value });
  }, [updateFormData]);

  const updateCompaniesInterviewed = useCallback((value: string) => {
    updateFormData({ companiesInterviewedCount: value });
  }, [updateFormData]);

  const updateFeedback = useCallback((value: string) => {
    updateFormData({ feedback: value });
  }, [updateFormData]);

  const updateCompanyProvidesLawyer = useCallback((value: boolean) => {
    updateFormData({ companyProvidesLawyer: value });
  }, [updateFormData]);

  const updateVisaType = useCallback((value: VisaType) => {
    updateFormData({ visaType: value });
  }, [updateFormData]);

  // Still Looking flow field updates
  const updateOfferAccepted = useCallback((value: boolean) => {
    updateFormData({ offerAccepted: value });
  }, [updateFormData]);

  const updateStillLookingRolesApplied = useCallback((value: string) => {
    updateFormData({ stillLookingRolesApplied: value });
  }, [updateFormData]);

  const updateStillLookingCompaniesEmailed = useCallback((value: string) => {
    updateFormData({ stillLookingCompaniesEmailed: value });
  }, [updateFormData]);

  const updateStillLookingCompaniesInterviewed = useCallback((value: string) => {
    updateFormData({ stillLookingCompaniesInterviewed: value });
  }, [updateFormData]);

  const updateCancellationReason = useCallback((value: string) => {
    updateFormData({ 
      cancellationReason: value,
      cancellationDescription: '' // Reset description when changing reason
    });
  }, [updateFormData]);

  const updateCancellationDescription = useCallback((value: string) => {
    updateFormData({ cancellationDescription: value });
  }, [updateFormData]);

  const updateDownsellVariant = useCallback((value: DownsellVariant) => {
    updateFormData({ downsellVariant: value });
  }, [updateFormData]);

  // Flow type updates
  const setJobFoundFlow = useCallback(() => {
    updateFormData({
      flowType: 'jobFound',
      currentStep: 1
    });
  }, [updateFormData]);

  const setStillLookingFlow = useCallback(() => {
    updateFormData({
      flowType: 'stillLooking',
      currentStep: 1
    });
  }, [updateFormData]);

  const setInitialFlow = useCallback(() => {
    updateFormData({ flowType: 'initial' });
  }, [updateFormData]);

  // Step management
  const setCurrentStep = useCallback((step: StepNumber) => {
    updateFormData({ currentStep: step });
  }, [updateFormData]);

  const setCompletedState = useCallback(() => {
    updateFormData({
      currentStep: 'final',
      completedAt: new Date()
    });
  }, [updateFormData]);

  const setOfferAcceptedState = useCallback(() => {
    updateFormData({
      offerAccepted: true,
      currentStep: 'offerAccepted',
      completedAt: new Date()
    });
  }, [updateFormData]);

  return {
    formData,
    setFormData,
    resetForm,
    updateFormData,
    
    // Job Found flow updates
    updateViaMigrateMate,
    updateRolesApplied,
    updateCompaniesEmailed,
    updateCompaniesInterviewed,
    updateFeedback,
    updateCompanyProvidesLawyer,
    updateVisaType,
    
    // Still Looking flow updates
    updateOfferAccepted,
    updateStillLookingRolesApplied,
    updateStillLookingCompaniesEmailed,
    updateStillLookingCompaniesInterviewed,
    updateCancellationReason,
    updateCancellationDescription,
    updateDownsellVariant,
    
    // Flow management
    setJobFoundFlow,
    setStillLookingFlow,
    setInitialFlow,
    
    // Step management
    setCurrentStep,
    setCompletedState,
    setOfferAcceptedState
  };
}