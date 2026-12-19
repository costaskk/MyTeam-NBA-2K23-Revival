-- Settlement may alter MT and card ownership; require a signed-in caller.
revoke all on function public.settle_due_market_auctions() from public, anon;
grant execute on function public.settle_due_market_auctions() to authenticated;
