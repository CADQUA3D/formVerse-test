import { useState, useEffect, useRef } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/context/AuthContext";
import { getUserCredits } from "@/utils/credits";

export function useCredits() {
  const { user } = useAuth();
  const [credits, setCredits] = useState<number>(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) {
      setCredits(0);
      setLoading(false);
      return;
    }

    let mounted = true;
    let subscribed = false;

    // Initial fetch
    getUserCredits(user.id)
      .then((balance) => {
        if (mounted) setCredits(balance);
      })
      .catch((error) => {
        console.error('Error fetching credits:', error);
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });

    // Create a new channel with unique timestamp + random to avoid collisions
    const channelName = `credits-${user.id}-${Date.now()}-${Math.random().toString(36).substring(7)}`;
    const channel = supabase.channel(channelName);
    
    channel.on(
      "postgres_changes",
      {
        event: "UPDATE",
        schema: "public",
        table: "profiles",
        filter: `id=eq.${user.id}`,
      },
      (payload) => {
        if (mounted) {
          const newBalance = payload.new.credits_balance;
          if (typeof newBalance === "number") {
            setCredits(newBalance);
          }
        }
      }
    );

    // Only subscribe if we haven't already in this effect run
    if (!subscribed) {
      channel.subscribe((status) => {
        if (status === 'SUBSCRIBED') {
          console.log(`Credits subscription active for channel: ${channelName}`);
        } else if (status === 'CHANNEL_ERROR') {
          console.error(`Credits subscription error for channel: ${channelName}`);
        }
      });
      subscribed = true;
    }

    return () => {
      mounted = false;
      if (subscribed) {
        try {
          channel.unsubscribe();
          supabase.removeChannel(channel);
          console.log(`Credits subscription cleaned up for channel: ${channelName}`);
        } catch (error) {
          console.error('Error cleaning up channel:', error);
        }
      }
    };
  }, [user?.id]);

  return { credits, loading };
}
