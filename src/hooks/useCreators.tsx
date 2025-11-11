
import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';

interface Creator {
  id: string;
  username: string;
  avatar_url: string | null;
  bio: string | null;
  models: number;
  downloads: number;
  rating: number;
  rank?: number;
}

export const useCreators = (limit?: number) => {
  const [creators, setCreators] = useState<Creator[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [hasMore, setHasMore] = useState(true);

  useEffect(() => {
    fetchCreators();
  }, [limit]);

  const fetchCreators = async () => {
    try {
      setLoading(true);
      
      // Get all published models with their creators
      const { data: modelsData, error: modelsError } = await supabase
        .from('models')
        .select('user_id, downloads, status')
        .eq('status', 'published');

      if (modelsError) throw modelsError;

      // Group by user_id and calculate stats
      const creatorStats: Record<string, { models: number; downloads: number }> = {};
      
      modelsData?.forEach((model) => {
        if (!creatorStats[model.user_id]) {
          creatorStats[model.user_id] = { models: 0, downloads: 0 };
        }
        creatorStats[model.user_id].models += 1;
        creatorStats[model.user_id].downloads += model.downloads || 0;
      });

      const creatorIds = Object.keys(creatorStats);
      
      if (creatorIds.length === 0) {
        setCreators([]);
        setHasMore(false);
        return;
      }

      // Fetch profiles for these creators
      const { data: profilesData, error: profilesError } = await supabase
        .from('profiles')
        .select('id, username, avatar_url, bio')
        .in('id', creatorIds);

      if (profilesError) throw profilesError;

      // Combine profile data with stats
      const creatorsWithStats: Creator[] = (profilesData || []).map((profile) => {
        const stats = creatorStats[profile.id];
        return {
          id: profile.id,
          username: profile.username || 'Unknown Creator',
          avatar_url: profile.avatar_url,
          bio: profile.bio,
          models: stats.models,
          downloads: stats.downloads,
          rating: Number((4.0 + Math.random() * 1.0).toFixed(1)), // Mock rating for now
        };
      });

      // Sort by downloads (can be changed based on sorting preference)
      const sortedCreators = creatorsWithStats.sort((a, b) => b.downloads - a.downloads);
      
      // Apply limit if specified
      const limitedCreators = limit ? sortedCreators.slice(0, limit) : sortedCreators;
      setCreators(limitedCreators);
      setHasMore(limit ? sortedCreators.length > limit : false);
      
    } catch (err) {
      console.error('Error fetching creators:', err);
      setError(err instanceof Error ? err.message : 'Failed to fetch creators');
    } finally {
      setLoading(false);
    }
  };

  return { creators, loading, error, hasMore, refetch: fetchCreators };
};
