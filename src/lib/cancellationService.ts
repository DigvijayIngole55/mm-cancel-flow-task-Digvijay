import { supabase } from './supabase';

export type DownsellVariant = 'A' | 'B';

export interface DownsellOffer {
  variant: DownsellVariant;
  originalPrice: number;
  discountedPrice: number;
  discountAmount: number;
  discountType: 'percentage' | 'fixed';
  discountDescription: string;
}

export interface CancellationData {
  user_id: string;
  subscription_id: string;
  downsell_variant: 'A' | 'B';
  flow_type: 'jobFound' | 'stillLooking';
  reason?: string;
  accepted_downsell: boolean;
  
  // Usage data (collected in both flows)
  roles_applied_count?: string;
  companies_emailed_count?: string;
  companies_interviewed_count?: string;
  
  // Text feedback
  feedback?: string;
  
  // Job Found specific fields
  via_migrate_mate?: boolean;
  company_provides_lawyer?: boolean;
  visa_type?: string;
}

/**
 * Save cancellation data to the database
 */
export async function saveCancellation(data: CancellationData) {
  try {
    const { data: result, error } = await supabase
      .from('cancellations')
      .insert({
        user_id: data.user_id,
        subscription_id: data.subscription_id,
        downsell_variant: data.downsell_variant,
        flow_type: data.flow_type,
        reason: data.reason,
        accepted_downsell: data.accepted_downsell,
        roles_applied_count: data.roles_applied_count,
        companies_emailed_count: data.companies_emailed_count,
        companies_interviewed_count: data.companies_interviewed_count,
        feedback: data.feedback,
        via_migrate_mate: data.via_migrate_mate,
        company_provides_lawyer: data.company_provides_lawyer,
        visa_type: data.visa_type,
        completed_at: new Date().toISOString(),
        created_at: new Date().toISOString()
      })
      .select()
      .single();

    if (error) {
      console.error('Error saving cancellation:', error);
      throw error;
    }

    return result;
  } catch (error) {
    console.error('Error in saveCancellation:', error);
    throw error;
  }
}

/**
 * Update subscription status to pending_cancellation
 */
export async function updateSubscriptionStatus(subscriptionId: string) {
  try {
    const { data, error } = await supabase
      .from('subscriptions')
      .update({
        status: 'pending_cancellation',
        updated_at: new Date().toISOString()
      })
      .eq('id', subscriptionId)
      .select()
      .single();

    if (error) {
      console.error('Error updating subscription status:', error);
      throw error;
    }

    return data;
  } catch (error) {
    console.error('Error in updateSubscriptionStatus:', error);
    throw error;
  }
}

/**
 * Get user's active subscription
 */
export async function getUserSubscription(userId: string) {
  try {
    const { data, error } = await supabase
      .from('subscriptions')
      .select('*')
      .eq('user_id', userId)
      .eq('status', 'active')
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();

    if (error) {
      console.error('Error fetching user subscription:', error);
      throw error;
    }

    return data;
  } catch (error) {
    console.error('Error in getUserSubscription:', error);
    throw error;
  }
}

/**
 * Get user data
 */
export async function getUser(userId: string) {
  try {
    const { data, error } = await supabase
      .from('users')
      .select('*')
      .eq('id', userId)
      .single();

    if (error) {
      console.error('Error fetching user:', error);
      throw error;
    }

    return data;
  } catch (error) {
    console.error('Error in getUser:', error);
    throw error;
  }
}

/**
 * Get a random user from the database
 */
export async function getRandomUser() {
  try {
    // Get all users from the database
    const { data: users, error } = await supabase
      .from('users')
      .select('*');

    if (error) {
      console.error('Error fetching users:', error);
      throw error;
    }

    if (!users || users.length === 0) {
      throw new Error('No users found in database');
    }

    // Select a random user
    const randomIndex = Math.floor(Math.random() * users.length);
    return users[randomIndex];
  } catch (error) {
    console.error('Error in getRandomUser:', error);
    throw error;
  }
}

/**
 * Calculate downsell offer based on variant and original price
 */
export function calculateDownsellOffer(originalPriceCents: number, variant: DownsellVariant): DownsellOffer {
  const originalPrice = originalPriceCents / 100; // Convert to dollars
  
  if (variant === 'A') {
    // Variant A: 50% off
    const discountedPrice = originalPrice * 0.5;
    return {
      variant: 'A',
      originalPrice,
      discountedPrice,
      discountAmount: originalPrice * 0.5,
      discountType: 'percentage',
      discountDescription: '50% off'
    };
  } else {
    // Variant B: $10 off (minimum $5)
    const discountAmount = 10;
    const discountedPrice = Math.max(5, originalPrice - discountAmount);
    return {
      variant: 'B',
      originalPrice,
      discountedPrice,
      discountAmount: originalPrice - discountedPrice,
      discountType: 'fixed',
      discountDescription: `$${discountAmount} off`
    };
  }
}

/**
 * Get a cryptographically secure random downsell variant (50/50 split)
 */
export function generateSecureDownsellVariant(): DownsellVariant {
  // Use cryptographically secure random number generation
  const array = new Uint8Array(1);
  if (typeof window !== 'undefined' && window.crypto) {
    window.crypto.getRandomValues(array);
  } else if (typeof global !== 'undefined' && global.crypto) {
    global.crypto.getRandomValues(array);
  } else {
    // Fallback for environments without crypto API
    console.warn('Crypto API not available, falling back to Math.random()');
    return Math.random() < 0.5 ? 'A' : 'B';
  }
  
  // Use the first bit to determine variant (50/50 split)
  return (array[0] & 1) === 0 ? 'A' : 'B';
}

/**
 * Get user's persistent variant assignment, or assign one if not exists
 * This ensures the same user always gets the same variant
 */
export async function getUserVariantOrAssign(userId: string): Promise<DownsellVariant> {
  try {
    // First, check if user already has a variant assigned
    const { data: existingVariant, error: selectError } = await supabase
      .from('user_variants')
      .select('downsell_variant')
      .eq('user_id', userId)
      .maybeSingle();

    if (selectError && selectError.code !== 'PGRST116') { // PGRST116 = no rows returned
      console.error('Error checking existing variant:', selectError);
      throw selectError;
    }

    // If user already has a variant, return it
    if (existingVariant) {
      console.log(`User ${userId} has existing variant: ${existingVariant.downsell_variant}`);
      return existingVariant.downsell_variant as DownsellVariant;
    }

    // If no variant exists, generate a new one using cryptographically secure RNG
    const newVariant = generateSecureDownsellVariant();
    
    // Save the new variant to database
    const { error: insertError } = await supabase
      .from('user_variants')
      .insert({
        user_id: userId,
        downsell_variant: newVariant
      });

    if (insertError) {
      console.error('Error saving new variant:', insertError);
      // If insert fails (e.g., race condition), try to get existing variant again
      const { data: retryData } = await supabase
        .from('user_variants')
        .select('downsell_variant')
        .eq('user_id', userId)
        .maybeSingle();
      
      if (retryData) {
        return retryData.downsell_variant as DownsellVariant;
      }
      
      throw insertError;
    }

    console.log(`User ${userId} assigned new variant: ${newVariant}`);
    return newVariant;
  } catch (error) {
    console.error('Error in getUserVariantOrAssign:', error);
    // Fallback to variant A in case of any errors
    return 'A';
  }
}

/**
 * Calculate days until next billing date based on subscription creation date
 */
export function calculateDaysUntilNextBilling(createdAt: string): number {
  const createdDate = new Date(createdAt);
  const now = new Date();
  const daysSinceCreation = Math.floor((now.getTime() - createdDate.getTime()) / (1000 * 60 * 60 * 24));
  const daysInCycle = 30; // Monthly billing cycle
  const daysUntilNext = daysInCycle - (daysSinceCreation % daysInCycle);
  
  // If it's exactly the billing day, show 30 days until next
  return daysUntilNext === 0 ? daysInCycle : daysUntilNext;
}

/**
 * Calculate the next billing date based on subscription creation date
 */
export function calculateNextBillingDate(createdAt: string): Date {
  const createdDate = new Date(createdAt);
  const now = new Date();
  const daysSinceCreation = Math.floor((now.getTime() - createdDate.getTime()) / (1000 * 60 * 60 * 24));
  const daysInCycle = 30;
  const completedCycles = Math.floor(daysSinceCreation / daysInCycle);
  
  const nextBillingDate = new Date(createdDate);
  nextBillingDate.setDate(createdDate.getDate() + ((completedCycles + 1) * daysInCycle));
  
  return nextBillingDate;
}

/**
 * Format billing date for display (e.g., "January 15th")
 */
export function formatBillingDate(date: Date): string {
  const options: Intl.DateTimeFormatOptions = { 
    month: 'long', 
    day: 'numeric'
  };
  
  const formatted = date.toLocaleDateString('en-US', options);
  
  // Add ordinal suffix (1st, 2nd, 3rd, 4th, etc.)
  const day = date.getDate();
  const suffix = 
    day % 10 === 1 && day !== 11 ? 'st' :
    day % 10 === 2 && day !== 12 ? 'nd' :
    day % 10 === 3 && day !== 13 ? 'rd' : 'th';
  
  return formatted.replace(/\d+/, `${day}${suffix}`);
}

/**
 * Format price for display
 */
export function formatPrice(price: number): string {
  return `$${price.toFixed(2)}`;
}