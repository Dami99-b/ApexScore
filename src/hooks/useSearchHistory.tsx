import { useState, useEffect, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "./useAuth";
import { Applicant } from "@/lib/api";
import { guestStore, HistoryItem } from "@/lib/guest";
import { toast } from "sonner";

export type SearchHistoryItem = HistoryItem;

export const useSearchHistory = () => {
  const { user, isGuest } = useAuth();
  const userId = user?.id;
  const [searchHistory, setSearchHistory] = useState<SearchHistoryItem[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  const fetchSearchHistory = useCallback(async () => {
    if (!userId) {
      setSearchHistory([]);
      return;
    }

    if (isGuest) {
      setSearchHistory(guestStore.getHistory());
      return;
    }

    setIsLoading(true);
    try {
      const { data, error } = await supabase
        .from("search_history")
        .select("*")
        .eq("user_id", userId)
        .order("searched_at", { ascending: false });

      if (error) {
        console.error("Error fetching search history:", error);
        toast.error("Failed to load search history");
        return;
      }

      // Transform the data to match our interface
      const transformedData = (data || []).map(item => ({
        ...item,
        applicant_data: item.applicant_data as unknown as Applicant
      }));

      setSearchHistory(transformedData);
    } catch (error) {
      console.error("Error fetching search history:", error);
    } finally {
      setIsLoading(false);
    }
  }, [userId, isGuest]);

  const addToHistory = async (applicant: Applicant) => {
    if (!userId) {
      console.warn("User not authenticated, cannot save to history");
      return;
    }

    if (isGuest) {
      guestStore.addToHistory(applicant);
      await fetchSearchHistory();
      return;
    }

    try {
      const { error } = await supabase
        .from("search_history")
        .insert([{
          user_id: userId,
          applicant_email: applicant.email,
          applicant_name: applicant.name.full,
          apex_score: applicant.apex_score,
          risk_level: applicant.risk_level as string,
          applicant_data: JSON.parse(JSON.stringify(applicant))
        }]);

      if (error) {
        console.error("Error saving to history:", error);
        return;
      }

      // Refresh history after adding
      await fetchSearchHistory();
    } catch (error) {
      console.error("Error adding to history:", error);
    }
  };

  const deleteFromHistory = async (id: string) => {
    if (!userId) return;

    if (isGuest) {
      guestStore.removeFromHistory(id);
      await fetchSearchHistory();
      toast.success("Item deleted");
      return;
    }

    try {
      const { error } = await supabase
        .from("search_history")
        .delete()
        .eq("id", id)
        .eq("user_id", userId);

      if (error) {
        console.error("Error deleting from history:", error);
        toast.error("Failed to delete item");
        return;
      }

      setSearchHistory(prev => prev.filter(item => item.id !== id));
      toast.success("Item deleted");
    } catch (error) {
      console.error("Error deleting from history:", error);
    }
  };

  const clearHistory = async () => {
    if (!userId) return;

    if (isGuest) {
      guestStore.clearHistory();
      setSearchHistory([]);
      toast.success("History cleared");
      return;
    }

    try {
      const { error } = await supabase
        .from("search_history")
        .delete()
        .eq("user_id", userId);

      if (error) {
        console.error("Error clearing history:", error);
        toast.error("Failed to clear history");
        return;
      }

      setSearchHistory([]);
      toast.success("History cleared");
    } catch (error) {
      console.error("Error clearing history:", error);
    }
  };

  useEffect(() => {
    fetchSearchHistory();
  }, [fetchSearchHistory]);

  return {
    searchHistory,
    isLoading,
    addToHistory,
    deleteFromHistory,
    clearHistory,
    refreshHistory: fetchSearchHistory
  };
};
