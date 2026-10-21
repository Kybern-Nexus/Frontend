# Human-readable references

MartsPlaza displays store, customer, product and variant names throughout customer
and merchant workflows. Internal identifiers are implementation details and must
never be rendered as entity labels, message references, fallback names or inputs
requiring users to copy an identifier. Name search and labeled choices select the
internal identifier automatically. Public location and variant attributes provide
useful context when names repeat. Missing records use an unavailable state.

Identifiers remain valid inside API payloads, routes, option values and React
keys. This policy does not change authorization: every server operation must still
check the selected resource and the current user. Names are display data, never
an authorization boundary. Merchant SKUs and intentionally designed customer order
numbers are separate product concepts; raw UUIDs are not customer references.

Applied first to conversations, negotiation selections, product-specific selling
preferences and Explore store filters. Store selection searches live public store
names with bounded results and excludes deleted/inactive stores. Conversation
summaries expose participant first names only within authorized relationships;
no account email, phone or customer directory is introduced.
