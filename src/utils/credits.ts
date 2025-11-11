import { supabase } from "@/integrations/supabase/client";
import { FEATURE_CREDIT_COSTS, type FeatureKey } from "@/config/credits";

export async function getUserCredits(userId: string): Promise<number> {
  const { data, error } = await supabase
    .from("profiles")
    .select("credits_balance")
    .eq("id", userId)
    .single();
  
  if (error) throw error;
  return data?.credits_balance || 0;
}

export async function addCredits(userId: string, amount: number): Promise<void> {
  const { error } = await supabase.rpc("add_user_credits", { 
    user_id: userId, 
    amount 
  });
  
  if (error) throw error;
}

export async function deductCredits(userId: string, featureKey: FeatureKey): Promise<void> {
  const cost = FEATURE_CREDIT_COSTS[featureKey];
  
  const { error } = await supabase.rpc("deduct_user_credits", { 
    user_id: userId, 
    cost, 
    feature: featureKey 
  });
  
  if (error) {
    if (error.message.includes("Insufficient credits")) {
      throw new Error("INSUFFICIENT_CREDITS");
    }
    throw error;
  }
}

export function getFeatureCost(featureKey: FeatureKey): number {
  return FEATURE_CREDIT_COSTS[featureKey];
}
