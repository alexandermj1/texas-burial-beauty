// The price sheet's records as the signed-in staff member sees them, shared by the price sheet screen and the
// email attachment, so a sheet attached to an email is built from exactly what the screen shows.
import { supabase } from "@/integrations/supabase/client";
import { loadPriceSheetWith } from "@/lib/priceSheetLoader";

export const loadPriceSheet = () => loadPriceSheetWith(supabase);
