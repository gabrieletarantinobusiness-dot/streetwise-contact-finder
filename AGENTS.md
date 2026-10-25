<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->

- Real business discovery uses authenticated TanStack server functions and the Google Maps connector gateway; never expose connector secrets or fall back to fictional results.
- Shared business DTOs retain Google Place IDs and listing URLs so finder, map, and CRM resolve the same business.
- A root auth provider owns session transitions; public search pages invoke protected searches only from signed-in actions.
- CRM storage remains browser-local; do not silently migrate saved contacts as part of search integration.
- Contact discovery uses an authenticated Firecrawl server function and a shared finder/CRM control; contact results and public sources are saved only in the existing browser-local CRM.
