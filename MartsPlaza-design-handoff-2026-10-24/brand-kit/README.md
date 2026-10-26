# MartsPlaza brand kit — Direction A

Warm and approachable. Selected by the product owner on 21 October 2026. This package documents the selected direction and proposed execution guidelines. The approved logo is preserved.

## Files

- `approved-logo.svg`: existing frontend header lockup; white wordmark requires a dark field.
- `approved-mark.svg`: existing standalone logo mark.
- `tokens.json` and `tokens.css`: source colors and proposed semantic roles, spacing, radii and typography.
- `component-specification.md`: component inventory and interaction requirements, awaiting construction in Figma.

## Positioning

MartsPlaza remains a general-purpose marketplace. Merchants can sell goods across categories. Fashion and food are examples, not category limits. First-release scope limits capabilities.

Brand idea: commerce with a human connection. For merchants, the shop can keep selling while they are away, within their instructions. For buyers, discover goods, know whose shop you are in, agree clear terms and understand what happens next.

Suggested brand line: “Your market. Your people. Your kind of deal.” This is proposed copy, not a replacement for the approved logo.

## Logo

Preserve the original proportions, paths and colors. Keep clear space of at least half the mark height around the lockup. Proposed minimum lockup width: 132 px on screen; inspect each final export at its actual size. Use the existing mark for small square avatars. Place the white wordmark on a solid dark field.

Do not stretch, rotate, recolor, redraw, shadow or crop the lockup. Do not place it directly over busy photography. The source SVG contains an embedded raster mark; it is not a fully vector logo. Large print production needs the original vector master. This kit does not invent a replacement.

## Color and typography

White and warm paper carry most of the interface. Orange guides action; yellow-green adds a recognizable accent. Original brand orange is #D96C06; the proposed deeper action orange is #AD5000. Use white on action orange and ink on the pale accent. Reserve red for errors/destructive actions, green for success and blue for information. Always accompany color with text or an appropriate icon.

Use Plus Jakarta Sans consistently for new UI, following the six styles in tokens.json. It already exists in the frontend. Poppins and Inter remain legacy assets; avoid arbitrary mixing. Preserve the logo wordmark paths rather than retyping them.

## Voice

Warm, brief, helpful and specific. Say “Price agreed. Payment secures stock.” before payment, rather than “All yours!” Identify “Marts · automated store assistant.” Explain dates, amounts, next actions and recovery. Never invent seller presence, scarcity, delivery promises or approvals.

## Imagery, icons and motion

Use real goods with clear covers, honest colors and useful detail views. Use consistent card ratios without cropping away important product details. Product photos are public; evidence and verification documents are private. Use a consistent 24 px line-icon family with 2 px strokes and accessible labels. Motion should clarify change, respect reduced motion and avoid downloading/autoplaying multiple videos.

## Layout and accessibility

Proposed grids: 4 columns mobile, 8 tablet, 12 desktop; content maximum 1280 px. Mobile page padding 16–24 px, desktop 32–64 px. Use 44 px or larger touch targets. Target WCAG 2.2 AA: keyboard access, visible focus, sufficient contrast, explicit labels/errors, image alternatives, zoom/reflow and restrained live announcements.

## Delivery status

[Figma brand guidelines](https://www.figma.com/design/aesvtPTjwIJ19bMNAvOaN3?node-id=9-4).

The guideline board, 68 variables, six text styles and original direction study are built. The component library, complete product screens and prototypes are outstanding. Figma's Starter MCP call allowance blocked further editing. The final image-transfer correction could not receive its post-fix visual check after that block.

The file uses the Starter plan's three-page allowance: Brand, Design system and Product flows. Local specifications keep remaining work concrete; they are not claims that the corresponding Figma assets exist.

## Light and dark themes

The prototype now uses one shared semantic palette for every screen, including the merchant Overview. `theme-tokens.css` and `tokens.json` → `themes` define explicit light/dark values. The existing primitive brand palette is retained. Primary actions use action-bg/action-text; links use orange; cards and page backgrounds use surface/paper; secondary text uses muted; interactive boundaries use line-strong. The design-kit screen at #system shows both sets, component examples and contrast pairs. No per-route blue/grey palette is permitted. Edit prototype design-tokens.json and regenerate CSS/JS/artifact copies together.
