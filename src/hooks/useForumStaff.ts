import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { DEFAULT_STAFF_TITLE, staffForumName } from "../../supabase/functions/community-forum/rules";

/** Whether the signed-in person may reply on the forum as staff, and the name and title shown on their replies. */
export const useForumStaff = () => {
  const { user, loading } = useAuth();
  const [state, setState] = useState({ isStaff: false, name: "", title: DEFAULT_STAFF_TITLE });

  useEffect(() => {
    if (loading) return;
    if (!user) { setState({ isStaff: false, name: "", title: DEFAULT_STAFF_TITLE }); return; }
    let cancelled = false;
    (async () => {
      const [{ data: roles }, { data: profile }] = await Promise.all([
        supabase.from("user_roles").select("role").eq("user_id", user.id).in("role", ["admin", "staff"]),
        supabase.from("profiles").select("full_name, forum_name, forum_title").eq("id", user.id).maybeSingle(),
      ]);
      if (cancelled) return;
      setState({
        isStaff: !!roles?.length,
        name: staffForumName(profile?.forum_name, profile?.full_name)!,
        title: profile?.forum_title || DEFAULT_STAFF_TITLE,
      });
    })();
    return () => { cancelled = true; };
  }, [user?.id, loading]);

  return state;
};
