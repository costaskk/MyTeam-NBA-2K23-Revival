// The web companion lives on a static host: Supabase serves pages of its functions as plain text. This only sends visitors there,
// with the sign-in details that a confirmation mail puts behind the # (browsers keep that part of an address across a redirect).
Deno.serve(() => new Response(null, { status: 302, headers: { location: "https://myteam-nba-2k23-revival.vercel.app/" } }));
