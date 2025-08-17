'use client';

import { useEffect } from 'react';
import { useCancellationForm, CancellationFormData, VisaType } from '../hooks/useCancellationForm';
import { useCancellationFlow } from '../hooks/useCancellationFlow';
import { useCancellationLogging } from '../hooks/useCancellationLogging';
import { useFormValidation } from '../hooks/useFormValidation';
import { useSecureFormValidation } from '../hooks/useSecureFormValidation';
// import { useCSRFProtection } from '../hooks/useCSRFProtection';
// import { sanitizeInput } from '../lib/security';

interface CancellationPopupProps {
  isOpen: boolean;
  onClose: () => void;
  userId?: string;
}

interface CancellationContentProps {
  onJobFound: () => void;
  onStillLooking: () => void;
  isMobile?: boolean;
}

// Initial content component - Shows "Have you found a job yet?" question
function CancellationContent({ onJobFound, onStillLooking, isMobile = false }: CancellationContentProps) {
  return (
    <>
      <h3 className={`${isMobile ? 'text-2xl' : 'text-3xl lg:text-4xl'} font-semibold text-gray-800 mb-4 leading-[1.1] font-[family-name:var(--font-dm-sans)]`}>
        Hey mate,<br />
        Quick one before you go.
      </h3>
      
      <h4 className={`${isMobile ? 'text-2xl' : 'text-3xl lg:text-4xl'} font-semibold text-gray-800 ${isMobile ? 'mb-6' : 'mb-8'} italic leading-relaxed font-[family-name:var(--font-dm-sans)]`}>
        Have you found a job yet?
      </h4>
      
      <p className={`text-base ${!isMobile && 'lg:text-lg'} font-semibold text-gray-700 ${isMobile ? 'mb-6' : 'mb-8'} leading-[1.3] font-[family-name:var(--font-dm-sans)]`}>
        Whatever your answer, we just want to help you take the next step.<br />
        With visa support, or by hearing how we can do better.
      </p>
      
      <hr className="border-gray-300 mb-6" />

      <div className="space-y-4">
        <GrayButton
          onClick={onJobFound}
          isMobile={isMobile}
        >
          Yes, I've found a job
        </GrayButton>
        
        <GrayButton
          onClick={onStillLooking}
          isMobile={isMobile}
        >
          Not yet – I'm still looking
        </GrayButton>
      </div>
    </>
  );
}

// Common button style function
const getButtonProps = (isSelected: boolean, additionalClasses = 'px-4 py-2') => ({
  className: `${additionalClasses} rounded-lg transition-colors font-medium ${
    isSelected ? 'text-white' : 'bg-gray-200 text-gray-700'
  }`,
  style: isSelected ? { backgroundColor: '#9A6FFF' } : {}
});

// Common Gray Button Component
function GrayButton({ 
  onClick, 
  children, 
  className = "",
  isMobile = false 
}: {
  onClick: () => void;
  children: React.ReactNode;
  className?: string;
  isMobile?: boolean;
}) {
  return (
    <button
      onClick={onClick}
      className={`w-full ${isMobile ? 'py-3' : 'py-2'} px-6 bg-white text-gray-700 border-2 border-gray-300 rounded-lg hover:bg-gray-50 transition-colors text-center text-base ${!isMobile && 'lg:text-lg'} font-medium leading-relaxed font-[family-name:var(--font-dm-sans)] ${className}`}
    >
      {children}
    </button>
  );
}

// Reusable Offer Button Component
function OfferButton({ 
  onAccept, 
  showPrice = false, 
  className = "",
  discountDescription = "50% off",
  discountedPrice,
  originalPrice
}: {
  onAccept: () => void;
  showPrice?: boolean;
  className?: string;
  discountDescription?: string;
  discountedPrice?: number;
  originalPrice?: number;
}) {
  const getButtonText = () => {
    if (showPrice && discountedPrice !== undefined) {
      return `Get ${discountDescription} | $${discountedPrice.toFixed(2)}`;
    }
    return `Get ${discountDescription}`;
  };

  return (
    <button
      onClick={onAccept}
      className={`w-full py-3 px-6 text-white rounded-lg transition-colors font-semibold font-[family-name:var(--font-dm-sans)] ${className}`}
      style={{ backgroundColor: '#4ABF71' }}
      onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#3DA55E'}
      onMouseLeave={(e) => e.currentTarget.style.backgroundColor = '#4ABF71'}
    >
      {getButtonText()}
    </button>
  );
}

// Reusable Textarea Field Component
function TextareaField({ 
  value, 
  onChange, 
  placeholder, 
  minLength = 25,
  height = "h-32",
  label 
}: {
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
  minLength?: number;
  height?: string;
  label?: string;
}) {
  return (
    <div>
      {label && (
        <label className="block text-base font-medium text-gray-800 mb-2 font-[family-name:var(--font-dm-sans)]">
          {label}
        </label>
      )}
      <div className="relative">
        <textarea
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          className={`w-full ${height} p-4 border border-gray-300 rounded-lg resize-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none font-[family-name:var(--font-dm-sans)] text-black`}
        />
        <div className="absolute bottom-3 right-3 text-sm text-gray-500 font-[family-name:var(--font-dm-sans)]">
          Min {minLength} characters ({value.length}/{minLength})
        </div>
      </div>
    </div>
  );
}

// Common button grid component
function ButtonGrid({ 
  question, 
  options, 
  selectedValue, 
  onSelect,
  gridCols = 'grid-cols-4 md:grid-cols-4'
}: { 
  question: string; 
  options: string[] | { value: string; label: string }[]; 
  selectedValue: string | null; 
  onSelect: (value: string) => void;
  gridCols?: string;
}) {
  return (
    <div className="pb-6">
      <p className="text-base md:text-lg font-medium text-gray-800 mb-3 font-[family-name:var(--font-dm-sans)]">
        {question}
      </p>
      <div className={`grid ${gridCols} gap-3`}>
        {options.map((option) => {
          const value = typeof option === 'string' ? option : option.value;
          const label = typeof option === 'string' ? option : option.label;
          return (
            <button
              key={value}
              onClick={() => onSelect(value)}
              {...getButtonProps(selectedValue === value, 'w-full py-2 text-center')}
            >
              {label}
            </button>
          );
        })}
      </div>
    </div>
  );
}

// Progress bar component for steps
function ProgressBar({ currentStep, totalSteps = 3 }: { currentStep: number; totalSteps?: number }) {
  return (
    <div className="flex items-center gap-2 mt-1">
      <div className="flex gap-1">
        {Array.from({ length: totalSteps }, (_, index) => (
          <div
            key={index}
            className={`w-6 h-2 rounded-full ${
              index < currentStep ? 'bg-green-500' : 'bg-gray-300'
            }`}
          />
        ))}
      </div>
      <span className="text-sm font-medium text-gray-600 font-[family-name:var(--font-dm-sans)]">Step {currentStep} of {totalSteps}</span>
    </div>
  );
}

// Bottom navigation component for mobile with action buttons only
function BottomNavigation({ 
  currentStep, 
  flowType, 
  actionButtons
}: { 
  currentStep: number | string; 
  flowType: string;
  actionButtons?: React.ReactNode;
}) {
  // Only show for step flows, not initial or final states
  const shouldShow = flowType !== 'initial' && 
                     currentStep !== 'final' && 
                     currentStep !== 'offerAccepted' &&
                     typeof currentStep === 'number';

  if (!shouldShow) return null;

  return (
    <div className="md:hidden bg-white border-t border-gray-200 flex-shrink-0">
      {/* Action buttons only */}
      {actionButtons && (
        <div className="p-4">
          {actionButtons}
        </div>
      )}
    </div>
  );
}

// Common step header component
function StepHeader({ title }: { title: string }) {
  return (
    <h3 className="text-3xl md:text-3xl lg:text-4xl font-semibold text-gray-800 mb-4 leading-[1.1] font-[family-name:var(--font-dm-sans)] pr-16">
      {title}
    </h3>
  );
}

// Yes/No button component (normal buttons)
function YesNoButtonGroup({ 
  question, 
  selectedValue, 
  onSelect 
}: { 
  question: string; 
  selectedValue: boolean | null; 
  onSelect: (value: boolean) => void; 
}) {
  return (
    <div>
      <div className="pb-6">
      <p className="text-base md:text-lg font-medium text-gray-800 mb-3 font-[family-name:var(--font-dm-sans)]">
        {question}
      </p>
      <div className="flex gap-3">
        <button
          onClick={() => onSelect(true)}
          {...getButtonProps(selectedValue === true, 'flex-1 py-2')}
        >
          Yes
        </button>
        <button
          onClick={() => onSelect(false)}
          {...getButtonProps(selectedValue === false, 'flex-1 py-2')}
        >
          No
        </button>
      </div>
      </div>
    </div>
  );
}

// Radio button component for Yes/No questions
function RadioButtonGroup({ 
  question, 
  selectedValue, 
  onSelect,
  name
}: { 
  question: string; 
  selectedValue: boolean | null; 
  onSelect: (value: boolean) => void;
  name: string;
}) {
  return (
    <div>
      <p className="text-base md:text-lg font-medium text-gray-800 mb-3 font-[family-name:var(--font-dm-sans)]">
        {question}
      </p>
      <div className="flex gap-6">
        <label className="flex items-center gap-3 cursor-pointer">
          <div className="relative">
            <input
              type="radio"
              name={name}
              checked={selectedValue === true}
              onChange={() => onSelect(true)}
              className="sr-only"
            />
            <div className={`w-6 h-6 rounded-full border-2 flex items-center justify-center transition-all ${
              selectedValue === true 
                ? 'bg-gray-800 border-gray-800' 
                : 'bg-gray-200 border-gray-300'
            }`}>
              {selectedValue === true && (
                <div className="w-2 h-2 bg-white rounded-full"></div>
              )}
            </div>
          </div>
          <span className="text-base font-medium text-gray-800 font-[family-name:var(--font-dm-sans)]">Yes</span>
        </label>
        <label className="flex items-center gap-3 cursor-pointer">
          <div className="relative">
            <input
              type="radio"
              name={name}
              checked={selectedValue === false}
              onChange={() => onSelect(false)}
              className="sr-only"
            />
            <div className={`w-6 h-6 rounded-full border-2 flex items-center justify-center transition-all ${
              selectedValue === false 
                ? 'bg-gray-800 border-gray-800' 
                : 'bg-gray-200 border-gray-300'
            }`}>
              {selectedValue === false && (
                <div className="w-2 h-2 bg-white rounded-full"></div>
              )}
            </div>
          </div>
          <span className="text-base font-medium text-gray-800 font-[family-name:var(--font-dm-sans)]">No</span>
        </label>
      </div>
    </div>
  );
}

// Image component - Shows Empire State Building background
function CancellationImage({ isMobile = false }: { isMobile?: boolean }) {
  return (
    <div 
      className={`${isMobile ? 'h-48' : 'flex-1'} bg-center rounded-2xl shadow-[0_20px_25px_-5px_rgba(0,0,0,0.1),0_10px_10px_-5px_rgba(0,0,0,0.04)] overflow-hidden`}
      style={{
        backgroundImage: `url('/assetImage/empire-state-compressed.jpg')`,
        backgroundSize: 'cover',
        backgroundPosition: 'center center',
        backgroundRepeat: 'no-repeat'
      }}
    >
    </div>
  );
}

// Step 1 Content - Job found congratulations + job search questions
function StepOneContent({ formData, updateViaMigrateMate, updateRolesApplied, updateCompaniesEmailed, updateCompaniesInterviewed, onNext, canContinue }: { 
  formData: any; 
  updateViaMigrateMate: (value: boolean) => void;
  updateRolesApplied: (value: string) => void;
  updateCompaniesEmailed: (value: string) => void;
  updateCompaniesInterviewed: (value: string) => void;
  onNext: () => void;
  canContinue: boolean;
}) {

  return (
    <>
      <StepHeader title="Congrats on the new role! 🎉" />
      
      <div className="space-y-6">
        <YesNoButtonGroup 
          question="Did you find this job with MigrateMate?*"
          selectedValue={formData.viaMigrateMate}
          onSelect={updateViaMigrateMate}
        />

        <ButtonGrid 
          question="How many roles did you apply for through Migrate Mate?*"
          options={['0', '1 - 5', '6 - 20', '20+']}
          selectedValue={formData.rolesAppliedCount}
          onSelect={updateRolesApplied}
        />

        <ButtonGrid 
          question="How many companies did you email directly?*"
          options={['0', '1 - 5', '6 - 20', '20+']}
          selectedValue={formData.companiesEmailedCount}
          onSelect={updateCompaniesEmailed}
        />

        <ButtonGrid 
          question="How many different companies did you interview with?*"
          options={['0', '1 - 2', '3 - 5', '5+']}
          selectedValue={formData.companiesInterviewedCount}
          onSelect={updateCompaniesInterviewed}
        />

        <hr className="border-gray-300 my-6 hidden md:block" />
        
        <button
          onClick={onNext}
          disabled={!canContinue}
          {...getButtonProps(canContinue, 'w-full py-3 px-6')}
          className={`${getButtonProps(canContinue, 'w-full py-3 px-6').className} ${
            !canContinue ? 'cursor-not-allowed opacity-50' : ''
          } hidden md:block`}
        >
          Continue
        </button>
      </div>
    </>
  );
}

// Step 2 Content - Feedback text area
function StepTwoContent({ formData, updateFeedback, onNext, canContinue, hasError, clearError }: { 
  formData: any; 
  updateFeedback: (value: string) => void;
  onNext: () => void;
  canContinue: boolean;
  hasError: boolean;
  clearError: () => void;
}) {
  const handleFeedbackChange = (value: string) => {
    updateFeedback(value);
    if (hasError) clearError(); // Clear error when typing
  };

  const handleContinue = () => {
    if (!canContinue) {
      // Validation will be handled by the validation hook
      return;
    }
    onNext();
  };

  return (
    <>
      <StepHeader title="What's one thing you wish we could've helped you with?" />
      
      <p className="text-base md:text-lg font-medium text-gray-700 mb-6 leading-[1.3] font-[family-name:var(--font-dm-sans)]">
        We're always looking to improve, your thoughts can help us make Migrate Mate more useful for others.*
      </p>

      <div className="space-y-4">
        <TextareaField 
          value={formData.feedback}
          onChange={handleFeedbackChange}
          placeholder="Tell us how we could improve..."
          minLength={25}
        />

        {hasError && formData.feedback.trim().length < 25 && (
          <p className="text-sm text-red-500 mt-2 font-[family-name:var(--font-dm-sans)]">
            Please enter at least 25 characters so we can understand your feedback*
          </p>
        )}

        <hr className="border-gray-300 my-6 hidden md:block" />
        
        <button
          onClick={handleContinue}
          className={`w-full py-3 px-6 rounded-lg transition-colors font-medium ${
            canContinue 
              ? 'text-white hover:opacity-90' 
              : 'bg-gray-400 text-white hover:bg-gray-400'
          } hidden md:block`}
          style={canContinue ? { backgroundColor: '#9A6FFF' } : {}}
        >
          Continue
        </button>
      </div>
    </>
  );
}

// Step 3 Content - Visa questions (lawyer + visa type)
function StepThreeContent({ formData, updateCompanyProvidesLawyer, updateVisaType, onNext, canContinue }: { 
  formData: CancellationFormData; 
  updateCompanyProvidesLawyer: (value: boolean) => void;
  updateVisaType: (value: VisaType) => void;
  onNext: () => void;
  canContinue: boolean;
}) {

  const getTitle = () => {
    if (formData.viaMigrateMate) {
      return "We helped you land the job, now let's help you secure your visa.";
    } else {
      return "You landed the job!\nThat's what we live for.";
    }
  };

  return (
    <>
      <StepHeader title={getTitle()} />
      
      {!formData.viaMigrateMate && (
        <p className="text-base md:text-lg font-medium text-gray-700 mb-6 leading-[1.3] font-[family-name:var(--font-dm-sans)]">
          Even if it wasn't through Migrate Mate, let us help get your visa sorted.
        </p>
      )}
      
      <div className="space-y-6">
        <RadioButtonGroup 
          question="Is your company providing an immigration lawyer to help with your visa?*"
          selectedValue={formData.companyProvidesLawyer}
          onSelect={updateCompanyProvidesLawyer}
          name="companyProvidesLawyer"
        />

        {formData.viaMigrateMate && (
          <div>
            <p className="text-base md:text-lg font-medium text-gray-800 mb-3 font-[family-name:var(--font-dm-sans)]">
              What type of visa do you need?*
            </p>
            <input
              type="text"
              value={formData.visaType || ''}
              onChange={(e) => updateVisaType(e.target.value as VisaType)}
              placeholder="e.g., H-1B, O-1, EB-1, EB-2, TN, etc."
              className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none font-[family-name:var(--font-dm-sans)] text-black"
            />
          </div>
        )}

        <hr className="border-gray-300 my-6 hidden md:block" />
        
        <button
          onClick={onNext}
          disabled={!canContinue}
          {...getButtonProps(canContinue, 'w-full py-3 px-6')}
          className={`${getButtonProps(canContinue, 'w-full py-3 px-6').className} ${
            !canContinue ? 'cursor-not-allowed opacity-50' : ''
          } hidden md:block`}
        >
          Complete cancellation
        </button>
      </div>
    </>
  );
}

// Final Content - Success pages (2 variants based on visa help)
function FinalContent({ formData, onFinish }: { 
  formData: CancellationFormData; 
  onFinish: () => void;
}) {
  const hasVisaHelp = formData.companyProvidesLawyer === true;

  if (hasVisaHelp) {
    return (
      <>
        <StepHeader title="All done, your cancellation's been processed." />
        
        <p className="text-base md:text-lg font-medium text-gray-700 mb-6 leading-[1.3] font-[family-name:var(--font-dm-sans)]">
          We're stoked to hear you've landed a job and sorted your visa. Big congrats from the team. 🙌
        </p>

        <hr className="border-gray-300 mb-6" />

        <button
          onClick={onFinish}
          className="w-full py-3 px-6 text-white rounded-lg hover:opacity-90 transition-colors font-medium"
          style={{ backgroundColor: '#9A6FFF' }}
        >
          Finish
        </button>
      </>
    );
  } else {
    return (
      <>
        <StepHeader title="Your cancellation's all sorted, mate, no more charges." />
        
        <div className="mb-6 bg-gray-100 rounded-lg p-4">
          <div className="flex gap-4">
            {/* Profile Image Column */}
            <div className="flex-shrink-0">
              <img 
                src="/assetImage/profile_photo.jpeg" 
                alt="Mihailo Bozic"
                className="w-12 h-12 rounded-full object-cover"
              />
            </div>
            
            {/* Text Content Column */}
            <div className="flex-1">
              <div className="mb-3">
                <p className="font-medium text-gray-800 font-[family-name:var(--font-dm-sans)]">Mihailo Bozic</p>
                <p className="text-sm text-gray-500 font-[family-name:var(--font-dm-sans)]">mihailo@migratemate.com</p>
              </div>
              
              <p className="text-base font-medium text-gray-700 mb-2 font-[family-name:var(--font-dm-sans)]">
                I'll be reaching out soon to help with the visa side of things.
              </p>
              
              <p className="text-base text-gray-700 mb-2 font-[family-name:var(--font-dm-sans)]">
                We've got your back, whether it's questions, paperwork, or just figuring out your options.
              </p>
              
              <p className="text-base text-gray-700 font-[family-name:var(--font-dm-sans)]">
                Keep an eye on your inbox, I'll be in touch <span className="underline cursor-pointer">shortly</span>.
              </p>
            </div>
          </div>
        </div>

        <hr className="border-gray-300 mb-6" />

        <button
          onClick={onFinish}
          className="w-full py-3 px-6 text-white rounded-lg hover:opacity-90 transition-colors font-medium"
          style={{ backgroundColor: '#9A6FFF' }}
        >
          Finish
        </button>
      </>
    );
  }
}

// Still Looking Step 1 Content - Offer content
function StillLookingStepOneContent({ 
  formData, 
  onOfferAccepted, 
  onOfferDeclined,
  downsellOffer
}: { 
  formData: any; 
  onOfferAccepted: () => void;
  onOfferDeclined: () => void;
  downsellOffer?: {
    discountDescription: string;
    originalPrice: number;
    discountedPrice: number;
  };
}) {
  // Fallback to hardcoded values if no downsell offer provided
  const offer = downsellOffer || {
    discountDescription: "50% off",
    originalPrice: 25,
    discountedPrice: 12.50
  };

  return (
    <>
      <StepHeader title="We built this to help you land the job, this makes it a little easier." />
      
      <p className="text-2xl md:text-2xl font-semibold text-gray-700 mb-6 leading-[1.3] font-[family-name:var(--font-dm-sans)]">
        We've been there and we're here to help you.
      </p>

      <div className="bg-purple-100 border-2 border-purple-300 rounded-lg p-6 mb-6 text-center">
        <h3 className="text-3xl font-semibold text-gray-800 mb-2 font-[family-name:var(--font-dm-sans)]">
          Here's <span className="font-bold underline decoration-1 underline-offset-2">{offer.discountDescription}</span> until you find a job.
        </h3>
        <div className="flex items-end justify-center gap-2 mb-2">
          <span className="text-3xl font-semibold text-purple-600 font-[family-name:var(--font-dm-sans)]">
            ${offer.discountedPrice.toFixed(2)}/month
          </span>
          <span className="text-sm text-gray-500 line-through ml-2 font-[family-name:var(--font-dm-sans)]">
            ${offer.originalPrice.toFixed(2)}/month
          </span>
        </div>
        
        <OfferButton 
          onAccept={onOfferAccepted}
          showPrice={false}
          discountDescription={offer.discountDescription}
          discountedPrice={offer.discountedPrice}
          originalPrice={offer.originalPrice}
          className="mb-1 mt-3"
        />
        <p className="text-sm text-gray-600 mb-1 font-[family-name:var(--font-dm-sans)]">You won't be charged until your next billing date.</p>

      </div>

      <hr className="border-gray-300 mb-6 hidden md:block" />

      <GrayButton
        onClick={onOfferDeclined}
        className="hidden md:block"
      >
        No thanks
      </GrayButton>
    </>
  );
}

// Still Looking Offer Accepted Content - Final state for accepted offers
function StillLookingOfferAcceptedContent({ 
  onFinish,
  downsellOffer,
  billingInfo
}: { 
  onFinish: () => void;
  downsellOffer?: {
    discountDescription: string;
    originalPrice: number;
    discountedPrice: number;
  };
  billingInfo?: {
    daysUntilNextBilling: number;
    nextBillingDate: string;
  };
}) {
  const offer = downsellOffer || {
    discountDescription: "50% off",
    originalPrice: 25,
    discountedPrice: 12.50
  };

  return (
    <>
      <StepHeader title="Great choice, mate!" />
      
      <div className="mb-6">
        <p className="text-2xl md:text-4xl font-semibold text-gray-700 mb-2 leading-[1.3] font-[family-name:var(--font-dm-sans)]">
          You're still on the path to your dream role. <span className="text-purple-600 font-semibold font-[family-name:var(--font-dm-sans)]">Let's make it happen together!</span>
        </p>
        
        <p className="text-lg md:text-lg font-semibold text-gray-700 mb-2 font-[family-name:var(--font-dm-sans)]">
          You've got {billingInfo?.daysUntilNextBilling || 'XX'} days left on your current plan.
        </p>
        <p className="text-lg md:text-lg font-semibold text-gray-700 mb-6 font-[family-name:var(--font-dm-sans)]">
          Starting from {billingInfo?.nextBillingDate || 'XX date'}, your monthly payment will be ${offer.discountedPrice.toFixed(2)}.
        </p>
        <p className="text-sm italic text-gray-700 mb-2 font-[family-name:var(--font-dm-sans)]">
          You can cancel anytime before then.
        </p>
      </div>

      <hr className="border-gray-300 mb-6" />

      <button
        onClick={onFinish}
        className="w-full py-3 px-6 text-white rounded-lg hover:opacity-90 transition-colors font-medium"
        style={{ backgroundColor: '#9A6FFF' }}
      >
        Land your dream role
      </button>
    </>
  );
}

// Still Looking Step 2 Content - Usage questions (if offer declined)
function StillLookingStepTwoContent({ 
  formData, 
  updateStillLookingRolesApplied, 
  updateStillLookingCompaniesEmailed, 
  updateStillLookingCompaniesInterviewed, 
  onNext, 
  onOfferAccepted, 
  canContinue,
  downsellOffer
}: { 
  formData: CancellationFormData; 
  updateStillLookingRolesApplied: (value: string) => void;
  updateStillLookingCompaniesEmailed: (value: string) => void;
  updateStillLookingCompaniesInterviewed: (value: string) => void;
  onNext: () => void;
  onOfferAccepted: () => void;
  canContinue: boolean;
  downsellOffer?: {
    discountDescription: string;
    originalPrice: number;
    discountedPrice: number;
  };
}) {
  // Fallback to hardcoded values if no downsell offer provided
  const offer = downsellOffer || {
    discountDescription: "50% off",
    originalPrice: 25,
    discountedPrice: 12.50
  };

  return (
    <>
      <StepHeader title="Help us understand how you were using Migrate Mate." />
      
      <div className="space-y-6">
        <ButtonGrid 
          question="How many roles did you apply for through Migrate Mate?"
          options={['0', '1 - 5', '6 - 20', '20+']}
          selectedValue={formData.stillLookingRolesApplied}
          onSelect={updateStillLookingRolesApplied}
        />

        <ButtonGrid 
          question="How many companies did you email directly?"
          options={['0', '1 - 5', '6 - 20', '20+']}
          selectedValue={formData.stillLookingCompaniesEmailed}
          onSelect={updateStillLookingCompaniesEmailed}
        />

        <ButtonGrid 
          question="How many different companies did you interview with?"
          options={['0', '1 - 2', '3 - 5', '5+']}
          selectedValue={formData.stillLookingCompaniesInterviewed}
          onSelect={updateStillLookingCompaniesInterviewed}
        />

        <hr className="border-gray-300 my-6 hidden md:block" />
        
        <div className="space-y-3 hidden md:block">
          <OfferButton 
            onAccept={onOfferAccepted}
            showPrice={true}
            discountDescription={offer.discountDescription}
            discountedPrice={offer.discountedPrice}
            originalPrice={offer.originalPrice}
          />
          
          <button
            onClick={onNext}
            disabled={!canContinue}
            className={`w-full py-3 px-6 rounded-lg transition-colors font-medium ${
              canContinue 
                ? 'bg-red-500 text-white hover:bg-red-600' 
                : 'bg-gray-300 text-gray-500 cursor-not-allowed'
            }`}
          >
            Continue
          </button>
        </div>
      </div>
    </>
  );
}

// Still Looking Step 3 Content - Cancellation reason
function StillLookingStepThreeContent({ 
  formData, 
  updateCancellationReason, 
  updateCancellationDescription, 
  onNext, 
  onOfferAccepted, 
  canContinue, 
  hasReasonError, 
  hasDescriptionError, 
  validateStep,
  downsellOffer
}: { 
  formData: CancellationFormData; 
  updateCancellationReason: (value: string) => void;
  updateCancellationDescription: (value: string) => void;
  onNext: () => void;
  onOfferAccepted: () => void;
  canContinue: boolean;
  hasReasonError: boolean;
  hasDescriptionError: boolean;
  validateStep: () => boolean;
  downsellOffer?: {
    discountDescription: string;
    originalPrice: number;
    discountedPrice: number;
  };
}) {
  const handleContinue = () => {
    if (!validateStep()) {
      return;
    }
    onNext();
  };

  const reasonOptions = [
    'Too expensive',
    'Platform not helpful',
    'Not enough relevant jobs',
    'Decided not to move',
    'Other'
  ];

  const selectedOption = formData.cancellationReason;

  const getDetailLabel = (reason: string | null) => {
    switch (reason) {
      case 'Too expensive':
        return 'What would be the maximum you would be willing to pay?*';
      case 'Platform not helpful':
        return 'What can we change to make the platform more helpful?*';
      case 'Not enough relevant jobs':
        return 'In which way can we make the jobs more relevant?*';
      case 'Decided not to move':
        return 'What changed for you to decide to not move?*';
      case 'Other':
        return 'What would have helped you the most?*';
      default:
        return 'Please provide more details*';
    }
  };

  return (
    <>
      <StepHeader title="What's the main reason for cancelling?" />
      
      <p className="text-base md:text-lg font-medium text-gray-700 mb-6 leading-[1.3] font-[family-name:var(--font-dm-sans)]">
        Please take a minute to let us know why:
      </p>

      {hasReasonError && !formData.cancellationReason && (
        <p className="text-sm text-red-500 mb-4 font-[family-name:var(--font-dm-sans)]">
          To help us understand your experience, please select a reason for cancelling*
        </p>
      )}
      
      <div className="space-y-6">
        {!formData.cancellationReason ? (
          // Show all options when none selected
          <div className="space-y-3">
            {reasonOptions.map((option) => (
              <label key={option} className="flex items-center gap-3 cursor-pointer p-3 rounded-lg hover:bg-gray-50 transition-colors">
                <div className="relative">
                  <input
                    type="radio"
                    name="cancellationReason"
                    checked={false}
                    onChange={() => updateCancellationReason(option)}
                    className="sr-only"
                  />
                  <div className="w-6 h-6 rounded-full border-2 bg-gray-200 border-gray-300 flex items-center justify-center transition-all">
                  </div>
                </div>
                <span className="text-base font-medium text-gray-800 font-[family-name:var(--font-dm-sans)]">
                  {option}
                </span>
              </label>
            ))}
          </div>
        ) : (
          // Show selected option and description field
          <div className="space-y-4">
            <div className="flex items-center gap-3 p-3 rounded-lg bg-gray-50">
              <div className="relative">
                <div className="w-6 h-6 rounded-full border-2 bg-gray-800 border-gray-800 flex items-center justify-center">
                  <div className="w-2 h-2 bg-white rounded-full"></div>
                </div>
              </div>
              <span className="text-base font-medium text-gray-800 font-[family-name:var(--font-dm-sans)] flex-1">
                {selectedOption}
              </span>
              <button
                onClick={() => updateCancellationReason('')}
                className="text-gray-400 hover:text-gray-600 p-1"
                aria-label="Change selection"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            {selectedOption === 'Too expensive' ? (
              <div>
                <label className="block text-base font-medium text-gray-800 mb-2 font-[family-name:var(--font-dm-sans)]">
                  {getDetailLabel(selectedOption)}
                </label>
                <input
                  type="text"
                  value={formData.cancellationDescription}
                  onChange={(e) => updateCancellationDescription(e.target.value)}
                  placeholder="e.g., $15/month"
                  className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none font-[family-name:var(--font-dm-sans)] text-black"
                />
              </div>
            ) : (
              <TextareaField 
                value={formData.cancellationDescription}
                onChange={updateCancellationDescription}
                placeholder="Help us understand your experience better..."
                minLength={25}
                height="h-32"
                label={getDetailLabel(selectedOption)}
              />
            )}

            {hasDescriptionError && formData.cancellationReason && formData.cancellationReason !== 'Too expensive' && formData.cancellationDescription.trim().length < 25 && (
              <p className="text-sm text-red-500 mt-2 font-[family-name:var(--font-dm-sans)]">
                Please enter at least 25 characters so we can understand your feedback*
              </p>
            )}
          </div>
        )}

        <hr className="border-gray-300 my-6 hidden md:block" />
        
        <div className="space-y-3 hidden md:block">
          <OfferButton 
            onAccept={onOfferAccepted}
            showPrice={true}
            discountDescription={downsellOffer?.discountDescription || "50% off"}
            discountedPrice={downsellOffer?.discountedPrice || 12.50}
            originalPrice={downsellOffer?.originalPrice || 25}
          />
          
          <button
            onClick={handleContinue}
            className={`w-full py-3 px-6 rounded-lg transition-colors font-medium font-[family-name:var(--font-dm-sans)] ${
              canContinue 
                ? 'text-white hover:opacity-90' 
                : 'bg-gray-400 text-white hover:bg-gray-400'
            }`}
            style={canContinue ? { backgroundColor: '#9A6FFF' } : {}}
          >
            Complete cancellation
          </button>
        </div>
      </div>
    </>
  );
}

// Still Looking Final Content - Cancellation complete
function StillLookingFinalContent({ 
  onFinish,
  billingInfo
}: { 
  onFinish: () => void;
  billingInfo?: {
    daysUntilNextBilling: number;
    nextBillingDate: string;
  };
}) {
  return (
    <div className="text-left">
      <StepHeader title="Sorry to see you go, mate." />
      
      <div className="mb-8 space-y-4">
        <p className="text-3xl font-semibold text-gray-800 leading-[1.3] font-[family-name:var(--font-dm-sans)]">
          Thanks for being with us, and you're always welcome back.
        </p>
        
        <div className="text-lg font-semibold font-semibold text-gray-700 font-[family-name:var(--font-dm-sans)]">
          <p>
            Your subscription is set to end on {billingInfo?.nextBillingDate || 'XX date'}. 
          </p>
          <p>
            You'll still have full access until then. No further charges after that.
          </p>
        </div>
        <div className="space-y-3 text-gray-700 font-[family-name:var(--font-dm-sans)]">

          
          <p>
            Changed your mind? You can reactivate anytime before your end date.
          </p>
        </div>
      </div>

      <hr className="border-gray-300 mb-6" />

      <button
        onClick={onFinish}
        className="w-full py-4 px-8 text-white rounded-lg hover:opacity-90 transition-colors font-semibold text-lg font-[family-name:var(--font-dm-sans)]"
        style={{ backgroundColor: '#9A6FFF' }}
      >
        Back to Jobs
      </button>
    </div>
  );
}

// Main popup component with state management
export default function CancellationPopup({ 
  isOpen, 
  onClose,
  userId
}: CancellationPopupProps) {
  
  // Initialize hooks
  const formHook = useCancellationForm();
  const { logPopupOpened, logPopupClosed } = useCancellationLogging();
  const validation = useFormValidation();
  // const secureValidation = useSecureFormValidation();
  // const csrfProtection = useCSRFProtection();
  
  const flowHook = useCancellationFlow({
    formData: formHook.formData,
    setCurrentStep: formHook.setCurrentStep,
    setInitialFlow: formHook.setInitialFlow,
    setCompletedState: formHook.setCompletedState,
    setOfferAcceptedState: formHook.setOfferAcceptedState,
    updateFormData: formHook.updateFormData,
    updateDownsellVariant: formHook.updateDownsellVariant,
    userId: userId
  });

  // Handle popup close with state reset
  const handleClose = () => {
    logPopupClosed();
    formHook.resetForm();
    onClose();
  };

  // Reset form when popup opens
  useEffect(() => {
    if (isOpen) {
      formHook.resetForm();
      logPopupOpened();
    }
  }, [isOpen, formHook.resetForm, logPopupOpened]);

  // Get action buttons for mobile bottom navigation
  const getActionButtons = () => {
    const { formData } = formHook;
    
    if (formData.flowType === 'jobFound') {
      if (formData.currentStep === 1) {
        return (
          <button
            onClick={flowHook.handleJobFoundNext}
            disabled={!validation.canJobFoundStep1Continue(formData)}
            {...getButtonProps(validation.canJobFoundStep1Continue(formData), 'w-full py-3 px-6')}
            className={`${getButtonProps(validation.canJobFoundStep1Continue(formData), 'w-full py-3 px-6').className} ${
              !validation.canJobFoundStep1Continue(formData) ? 'cursor-not-allowed opacity-50' : ''
            }`}
          >
            Continue
          </button>
        );
      } else if (formData.currentStep === 2) {
        return (
          <button
            onClick={flowHook.handleJobFoundNext}
            className={`w-full py-3 px-6 rounded-lg transition-colors font-medium ${
              validation.canJobFoundStep2Continue(formData)
                ? 'text-white hover:opacity-90' 
                : 'bg-gray-400 text-white hover:bg-gray-400'
            }`}
            style={validation.canJobFoundStep2Continue(formData) ? { backgroundColor: '#9A6FFF' } : {}}
          >
            Continue
          </button>
        );
      } else if (formData.currentStep === 3) {
        return (
          <button
            onClick={flowHook.handleJobFoundNext}
            disabled={!validation.canJobFoundStep3Continue(formData)}
            {...getButtonProps(validation.canJobFoundStep3Continue(formData), 'w-full py-3 px-6')}
            className={`${getButtonProps(validation.canJobFoundStep3Continue(formData), 'w-full py-3 px-6').className} ${
              !validation.canJobFoundStep3Continue(formData) ? 'cursor-not-allowed opacity-50' : ''
            }`}
          >
            Complete cancellation
          </button>
        );
      }
    } else if (formData.flowType === 'stillLooking') {
      if (formData.currentStep === 1) {
        return (
          <GrayButton onClick={flowHook.handleStillLookingOfferDeclined}>
            No thanks
          </GrayButton>
        );
      } else if (formData.currentStep === 2) {
        return (
          <div className="space-y-3">
            <OfferButton 
              onAccept={flowHook.handleStillLookingOfferAccepted}
              showPrice={true}
              discountDescription={flowHook.downsellOffer?.discountDescription || "50% off"}
              discountedPrice={flowHook.downsellOffer?.discountedPrice || 12.50}
              originalPrice={flowHook.downsellOffer?.originalPrice || 25}
            />
            <button
              onClick={flowHook.handleStillLookingNext}
              disabled={!validation.canStillLookingStep2Continue(formData)}
              className={`w-full py-3 px-6 rounded-lg transition-colors font-medium ${
                validation.canStillLookingStep2Continue(formData)
                  ? 'bg-red-500 text-white hover:bg-red-600' 
                  : 'bg-gray-300 text-gray-500 cursor-not-allowed'
              }`}
            >
              Continue
            </button>
          </div>
        );
      } else if (formData.currentStep === 3) {
        return (
          <div className="space-y-3">
            <OfferButton 
              onAccept={flowHook.handleStillLookingOfferAccepted}
              showPrice={true}
              discountDescription={flowHook.downsellOffer?.discountDescription || "50% off"}
              discountedPrice={flowHook.downsellOffer?.discountedPrice || 12.50}
              originalPrice={flowHook.downsellOffer?.originalPrice || 25}
            />
            <button
              onClick={() => {
                if (!validation.validateStillLookingStep3(formData)) {
                  return;
                }
                flowHook.handleStillLookingNext();
              }}
              className={`w-full py-3 px-6 rounded-lg transition-colors font-medium font-[family-name:var(--font-dm-sans)] ${
                validation.canStillLookingStep3Continue(formData)
                  ? 'text-white hover:opacity-90' 
                  : 'bg-gray-400 text-white hover:bg-gray-400'
              }`}
              style={validation.canStillLookingStep3Continue(formData) ? { backgroundColor: '#9A6FFF' } : {}}
            >
              Complete cancellation
            </button>
          </div>
        );
      }
    }
    return null;
  };

  // Render content based on current flow and step
  const renderContent = (isMobile = false) => {
    const { formData } = formHook;
    
    if (formData.flowType === 'initial') {
      return (
        <CancellationContent 
          onJobFound={formHook.setJobFoundFlow}
          onStillLooking={formHook.setStillLookingFlow}
          isMobile={isMobile}
        />
      );
    } else if (formData.flowType === 'jobFound') {
      if (formData.currentStep === 1) {
        return (
          <StepOneContent 
            formData={formData}
            updateViaMigrateMate={formHook.updateViaMigrateMate}
            updateRolesApplied={formHook.updateRolesApplied}
            updateCompaniesEmailed={formHook.updateCompaniesEmailed}
            updateCompaniesInterviewed={formHook.updateCompaniesInterviewed}
            onNext={flowHook.handleJobFoundNext}
            canContinue={validation.canJobFoundStep1Continue(formData)}
          />
        );
      } else if (formData.currentStep === 2) {
        return (
          <StepTwoContent 
            formData={formData}
            updateFeedback={formHook.updateFeedback}
            onNext={flowHook.handleJobFoundNext}
            canContinue={validation.canJobFoundStep2Continue(formData)}
            hasError={validation.hasFieldError('feedback')}
            clearError={() => validation.clearError('feedback')}
          />
        );
      } else if (formData.currentStep === 3) {
        return (
          <StepThreeContent 
            formData={formData}
            updateCompanyProvidesLawyer={formHook.updateCompanyProvidesLawyer}
            updateVisaType={formHook.updateVisaType}
            onNext={flowHook.handleJobFoundNext}
            canContinue={validation.canJobFoundStep3Continue(formData)}
          />
        );
      } else if (formData.currentStep === 'final') {
        return (
          <FinalContent 
            formData={formData}
            onFinish={handleClose}
          />
        );
      }
    } else if (formData.flowType === 'stillLooking') {
      if (formData.currentStep === 1) {
        return (
          <StillLookingStepOneContent 
            formData={formData}
            onOfferAccepted={flowHook.handleStillLookingOfferAccepted}
            onOfferDeclined={flowHook.handleStillLookingOfferDeclined}
            downsellOffer={flowHook.downsellOffer || undefined}
          />
        );
      } else if (formData.currentStep === 2) {
        return (
          <StillLookingStepTwoContent 
            formData={formData}
            updateStillLookingRolesApplied={formHook.updateStillLookingRolesApplied}
            updateStillLookingCompaniesEmailed={formHook.updateStillLookingCompaniesEmailed}
            updateStillLookingCompaniesInterviewed={formHook.updateStillLookingCompaniesInterviewed}
            onNext={flowHook.handleStillLookingNext}
            onOfferAccepted={flowHook.handleStillLookingOfferAccepted}
            canContinue={validation.canStillLookingStep2Continue(formData)}
            downsellOffer={flowHook.downsellOffer || undefined}
          />
        );
      } else if (formData.currentStep === 3) {
        return (
          <StillLookingStepThreeContent 
            formData={formData}
            updateCancellationReason={formHook.updateCancellationReason}
            updateCancellationDescription={formHook.updateCancellationDescription}
            onNext={flowHook.handleStillLookingNext}
            onOfferAccepted={flowHook.handleStillLookingOfferAccepted}
            canContinue={validation.canStillLookingStep3Continue(formData)}
            hasReasonError={validation.hasFieldError('cancellationReason')}
            hasDescriptionError={validation.hasFieldError('cancellationDescription')}
            validateStep={() => validation.validateStillLookingStep3(formData)}
            downsellOffer={flowHook.downsellOffer || undefined}
          />
        );
      } else if (formData.currentStep === 'offerAccepted') {
        return (
          <StillLookingOfferAcceptedContent 
            onFinish={handleClose}
            downsellOffer={flowHook.downsellOffer || undefined}
            billingInfo={flowHook.billingInfo || undefined}
          />
        );
      } else if (formData.currentStep === 'final') {
        return (
          <StillLookingFinalContent 
            onFinish={handleClose}
            billingInfo={flowHook.billingInfo || undefined}
          />
        );
      }
    }
    return null;
  };

  if (!isOpen) return null;

  return (
    <>
      {/* Overlay Background */}
      <div 
        className="fixed inset-0 z-50 cursor-pointer bg-[#1E1E1E] opacity-90"
        onClick={handleClose}
      ></div>
      
      {/* Mobile Modal (slides up from bottom) */}
      <div className="md:hidden fixed inset-x-0 bottom-0 z-50 pointer-events-none">
        <div 
          className="bg-white w-full h-[80vh] rounded-t-3xl overflow-hidden shadow-2xl relative z-10 pointer-events-auto flex flex-col animate-slide-up"
          onClick={(e) => e.stopPropagation()}
        >
        {/* Mobile Header */}
        <div className="p-4 border-b border-gray-200 flex-shrink-0">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-lg font-semibold text-gray-800 font-[family-name:var(--font-dm-sans)]">Subscription Cancellation</h2>
            <button
              onClick={handleClose}
              className="text-gray-400 hover:text-gray-600 active:text-gray-800 transition-colors p-2 -m-2"
              aria-label="Close"
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
          {flowHook.shouldShowProgressBar() && (
            <div className="flex justify-start">
              <ProgressBar currentStep={formHook.formData.currentStep as number} />
            </div>
          )}
        </div>

        <div className="flex flex-col flex-1 min-h-0">
          {/* Mobile Scrollable Content */}
          <div className="flex-1 overflow-y-auto">
            {/* Mobile Image - show for initial and final states only */}
            {(formHook.formData.flowType === 'initial' || formHook.formData.currentStep === 'final') && (
              <div className="p-6 pb-0 flex flex-col justify-center min-h-0">
                <CancellationImage isMobile={true} />
              </div>
            )}

            {/* Mobile Content */}
            <div className="p-6 flex flex-col justify-start min-h-0">
              {/* Mobile Back Button - Above Step Header */}
              {flowHook.shouldShowBackButton() && (
                <button
                  onClick={flowHook.handleBack}
                  className="flex items-center gap-1 text-gray-400 hover:text-gray-600 active:text-gray-800 transition-colors mb-4 self-start"
                  aria-label="Back"
                >
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                  </svg>
                  <span className="text-sm font-medium font-[family-name:var(--font-dm-sans)]">Back</span>
                </button>
              )}
              
              <div className="mx-auto">
                {renderContent(true)}
              </div>
            </div>
          </div>
          
          {/* Mobile Bottom Navigation */}
          <BottomNavigation 
            currentStep={formHook.formData.currentStep}
            flowType={formHook.formData.flowType}
            actionButtons={getActionButtons()}
          />
        </div>
        </div>
      </div>

      {/* Desktop Popup (centered) */}
      <div className="hidden md:flex fixed inset-0 items-center justify-center z-50 pointer-events-none">
        <div 
          className="bg-white rounded-2xl w-[80%] h-auto m-4 overflow-hidden shadow-2xl relative z-10 pointer-events-auto flex flex-col"
          onClick={(e) => e.stopPropagation()}
        >
        {/* Desktop Header */}
        <div className="flex items-center justify-between p-4 md:p-6 border-b border-gray-200 flex-shrink-0">
          <div className="w-8">
            {flowHook.shouldShowBackButton() && (
              <button
                onClick={flowHook.handleBack}
                className="flex items-center gap-1 text-gray-400 hover:text-gray-600 active:text-gray-800 transition-colors p-2 -m-2"
                aria-label="Back"
              >
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                </svg>
                <span className="text-sm font-medium font-[family-name:var(--font-dm-sans)]">Back</span>
              </button>
            )}
          </div>
          <div className="flex items-center gap-4">
            <h2 className="text-lg font-semibold text-gray-800 font-[family-name:var(--font-dm-sans)]">Subscription Cancellation</h2>
            {flowHook.shouldShowProgressBar() && (
              <ProgressBar currentStep={formHook.formData.currentStep as number} />
            )}
          </div>
          <button
            onClick={handleClose}
            className="text-gray-400 hover:text-gray-600 active:text-gray-800 transition-colors p-2 -m-2"
            aria-label="Close"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div className="flex flex-col lg:flex-row lg:items-stretch min-h-0">
          {/* Desktop Left Content */}
          <div className="lg:flex-[55] p-[2%] lg:p-[2%] lg:pl-[2%] lg:pr-0 flex flex-col justify-start lg:justify-center min-h-0">
            {renderContent(false)}
          </div>

          {/* Desktop Right Image - always show */}
          <div className="lg:flex-[45] p-[2%] lg:pl-[2%] lg:pr-[2%] lg:py-[2%] flex flex-col justify-center min-h-0">
            <CancellationImage isMobile={false} />
          </div>
        </div>
        </div>
      </div>
    </>
  );
}
