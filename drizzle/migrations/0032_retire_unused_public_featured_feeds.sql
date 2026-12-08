REVOKE ALL ON FUNCTION public.get_public_featured_plots() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.get_public_featured_plot_ranges() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.get_public_featured_plots() TO service_role;
GRANT EXECUTE ON FUNCTION public.get_public_featured_plot_ranges() TO service_role;