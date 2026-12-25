# UI Microcopy

Start from the object names and action verbs the product already uses. Do not call the same action three different things across buttons, dialogs, and result screens. Express amounts, units, time zones, billing terms, and permissions accurately according to the contract—never trim words in a way that hides consequences.

| Situation | Guideline | Example |
|---|---|---|
| Action | Verb + necessary object or scope; never use generic "OK" for irreversible actions | Delete 3 drafts permanently / Export current page only |
| Empty collection | State what the user can do next without blaming them | No shipping addresses yet · Add address |
| Zero filtered matches | Preserve input and offer a one-click reset | No orders match these filters · Clear filters |
| Input validation | Put an actionable fix near the field instead of turning it red alone | End date cannot be earlier than May 12 |
| Confirmed write failure | State what happened, what was preserved, and the next step | Save failed; your input is still here. Check your connection and retry |
| Unknown write outcome | Do not imply it is safe to resubmit | Payment status not received. Check transaction history before retrying |
| Partial success | Give exact counts and the next step | Imported 18 rows; 2 had formatting errors · View 2 errors |

Announce screen-reader updates once through a live status region rather than announcing every keystroke. Associate errors with their fields, and never put critical consequences exclusively inside hover tooltips or transient toasts. Never fabricate causes, completion times, progress, or success without evidence. Never expose stack traces, sensitive data, or raw server errors; show only product-approved correlation IDs when troubleshooting requires them.

For localized and CJK interfaces, preserve natural word order and script-boundary spacing (avoid hardcoded string concatenation that glues localized fragments together), and leave room for text expansion across languages.
