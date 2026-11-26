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

<!-- Project architecture: Store visitor-editable catalogues, FAQs, contact settings, and section presentation settings as validated JSON values in `public.site_config`, with public readers and authenticated admin editors, so content stays manageable without replacing the existing page structure. -->

<!-- Project architecture: Keep destination detail views in slug-based TanStack routes backed by the shared catalogue so cards, detail pages, and trip add-ons use one source of truth. -->
